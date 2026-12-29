import sharp from "sharp";
import JSZip from "jszip";
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { PoolClient } from "pg";
import { fail, type Edit } from "./catalog-sections";
export const imageBase = "/api/catalog/images/";
const root = join(process.cwd(), "public");
const imageExt = /\.(png|jpe?g|webp)$/i;
async function staticFiles() {
  const files: string[] = [];
  for (const dir of ["portraits", "image", "social", "catarium/img"]) {
    for (const file of await readdir(join(root, dir), { withFileTypes: true }))
      if (file.isFile() && imageExt.test(file.name))
        files.push("/" + dir + "/" + file.name);
  }
  return files;
}
export async function archiveImages(c: PoolClient, zip = new JSZip()) {
  for (const path of await staticFiles())
    zip.file(path.slice(1), await readFile(join(root, path)));
  const { rows } = await c.query(
    "select sha,image from campus.catalog_asset order by sha",
  );
  for (const r of rows) zip.file("uploads/" + r.sha + ".webp", r.image);
  return zip.generateAsync({ type: "uint8array" });
}
export type Asset = { sha: string; image: Buffer };
export async function uploaded(files: FormDataEntryValue[]) {
  const data = new Map<string, Asset>();
  if (files.length > 50) fail("Можно приложить до 50 изображений.");
  for (const f of files) {
    if (
      !(f instanceof File) ||
      !imageExt.test(f.name) ||
      f.name.length > 180 ||
      /[\\/]/.test(f.name) ||
      f.size > 5 * 1024 * 1024
    )
      fail("Используйте JPG, PNG или WebP до 5 МиБ на фото.");
    if (data.has(f.name)) fail("Одинаковые имена изображений — " + f.name);
    try {
      const img = sharp(await f.arrayBuffer(), {
        limitInputPixels: 24000000,
        failOn: "warning",
      });
      const info = await img.metadata();
      if (
        !["webp", "jpeg", "png"].includes(info.format) ||
        (info.pages ?? 1) !== 1
      )
        throw Error();
      const image = await img
        .rotate()
        .resize(2000, 2000, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 88 })
        .toBuffer();
      if (!image.length || image.length > 5242880) throw Error();
      data.set(f.name, {
        sha: createHash("sha256").update(image).digest("hex"),
        image,
      });
    } catch {
      fail(
        "Не удалось прочитать " +
          f.name +
          ". Нужна статичная картинка JPG, PNG или WebP до 24 Мп.",
      );
    }
  }
  return data;
}
export async function linkFiles(
  c: PoolClient,
  actor: string,
  changes: Edit[],
  assets: Map<string, Asset>,
) {
  const used = new Set<string>();
  const allowed = new Set(await staticFiles());
  for (const r of (await c.query("select sha from campus.catalog_asset")).rows)
    allowed.add(imageBase + r.sha);
  for (const { source: s, changed, row, number } of changes) {
    const k = s.picture;
    if (!k || !changed.includes(k)) continue;
    const name = row[k];
    if (!name && !["CountryImages", "Leaders", "Covers"].includes(s.name))
      continue;
    if (allowed.has(name)) continue;
    const file = assets.get(name);
    if (!file)
      fail(
        s.name +
          " · строка " +
          number +
          " · " +
          k +
          " · приложите файл «" +
          name +
          "» или укажите существующий путь из книги.",
      );
    used.add(name);
    row[k] = imageBase + file.sha;
  }
  for (const [name, { sha, image }] of assets) {
    if (!used.has(name))
      fail(
        "В книге нет ссылки на файл «" +
          name +
          "». Впишите имя в колонку изображения.",
      );
    await c.query(
      "insert into campus.catalog_asset(sha,image,author) values($1,$2,$3) on conflict do nothing",
      [sha, image, actor],
    );
  }
}
