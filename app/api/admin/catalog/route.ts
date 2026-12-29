import JSZip from "jszip";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/server/auth";
import { transaction } from "@/lib/server/db";
import { sameOrigin } from "@/lib/server/release-http";
import { boundedForm } from "@/lib/server/course-upload";
import { MaterialError } from "@/lib/server/course-revision";
import { CatalogError, fail, isArchive } from "@/lib/server/catalog-sections";
import { lookups } from "@/lib/server/catalog-add";
import {
  collection,
  ensureAdd,
  inventory,
  summary,
} from "@/lib/server/catalog-data";
import { workbook, addWorkbook } from "@/lib/server/catalog-book";
import { archiveImages } from "@/lib/server/catalog-images";
import { updateCatalogue } from "@/lib/server/catalog-update";

async function templates(c: import("pg").PoolClient) {
  const zip = new JSZip();
  const lines = [
    "Катариум · шаблоны для добавления",
    "Выберите раздел и режим «Добавить новые». Загрузите один заполненный XLSX. Для обновления данных скачайте раздел в режиме «Обновить существующие».",
    "После изменений скачайте свежий шаблон. Сначала добавляйте News, затем Press. После Events станет доступен справочник для Coverage.",
    "",
  ];
  const { tables, settings } = await collection(c, "all");
  const sections = await inventory(c);
  for (const section of sections.filter(
    (s) => isArchive(s) && (!s.page || s === sections.at(-1)),
  )) {
    tables.push(...(await collection(c, section.name)).tables);
  }
  for (const table of tables) {
    const s = table.source;
    await ensureAdd(c, s);
    const file = "catarium-add-" + s.name + ".xlsx";
    zip.file(file, await addWorkbook(table, await lookups(c, s, settings)));
    lines.push(s.title + " — " + file);
  }
  zip.file("Разделы.txt", "\ufeff" + lines.join("\r\n"));
  return zip.generateAsync({ type: "uint8array" });
}
async function completeBundle(c: import("pg").PoolClient) {
  const zip = new JSZip();
  const sections = (await inventory(c)).filter(isArchive);
  const main = await collection(c, "all");
  zip.file("catarium-all.xlsx", await workbook("all", main.tables));
  const lines = [
    "Катариум · общие источники",
    "",
    "Для загрузки распакуйте ZIP. В админке выберите тот же раздел и загрузите изменённый XLSX. Если меняете фотографии, приложите новые файлы к книге с их именами в ячейках.",
    "",
    "catarium-all.xlsx · все действующие разделы",
    ...main.tables.map(
      (t) => t.source.name + " · " + t.source.title + " · " + t.rows.length,
    ),
    "",
    "Прежний архив",
  ];
  for (const section of sections) {
    const { tables } = await collection(c, section.name);
    const filename = "archive/catarium-" + section.name + ".xlsx";
    zip.file(filename, await workbook(section.name, tables));
    lines.push(
      filename + " · " + section.title + " · " + tables[0].rows.length,
    );
  }
  lines.push(
    "",
    "Иллюстрации находятся в папках portraits, image, social и catarium/img. Новые файлы идут в uploads. Конец пути /api/catalog/images/ в книге соответствует имени файла в uploads без расширения .webp.",
  );
  zip.file("Содержание.txt", "\ufeff" + lines.join("\r\n"));
  return archiveImages(c, zip);
}
const headers = { "Cache-Control": "private, no-store" };
async function handle(req: Request) {
  try {
    const actor = (await getServerSession(authOptions))?.user;
    if (
      !actor ||
      actor.role !== "admin" ||
      (req.method === "POST" && !sameOrigin(req))
    )
      fail("Нет доступа.", actor ? 403 : 401);
    const params = new URL(req.url).searchParams;
    const scope = params.get("section") ?? "all";
    if (req.method === "POST") {
      const data = await updateCatalogue(
        actor.id,
        scope,
        await boundedForm(req),
      );
      return Response.json(data, { headers });
    }
    return await transaction(async (c) => {
      await c.query(
        "set transaction isolation level repeatable read, read only",
      );
      const format = params.get("format") ?? "json";
      if (format === "json")
        return Response.json(await summary(c), { headers });
      const adding = params.get("mode") === "add";
      if (adding && (format !== "xlsx" || scope === "all"))
        fail("Выберите один раздел для добавления.", 400);
      if (!["xlsx", "zip", "bundle", "templates"].includes(format))
        fail("Выберите XLSX или ZIP.", 400);
      const zip = format !== "xlsx";
      async function excel() {
        const { tables, settings } = await collection(c, scope);
        if (!adding) return workbook(scope, tables);
        const s = tables[0].source;
        await ensureAdd(c, s);
        return addWorkbook(tables[0], await lookups(c, s, settings));
      }
      const bytes =
        format === "templates"
          ? await templates(c)
          : format === "bundle"
            ? await completeBundle(c)
            : zip
              ? await archiveImages(c)
              : await excel();
      return new Response(new Uint8Array(bytes), {
        headers: {
          ...headers,
          "Content-Type": zip
            ? "application/zip"
            : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition":
            'attachment; filename="catarium-' +
            (format === "templates"
              ? "templates.zip"
              : format === "bundle"
                ? "full.zip"
                : zip
                  ? "images.zip"
                  : (adding ? "add-" : "") + scope + ".xlsx") +
            '"',
        },
      });
    });
  } catch (e) {
    let status = 503,
      error = "Каталог временно недоступен.";
    if (e instanceof CatalogError) {
      status = e.status;
      error = e.message;
    } else if (e instanceof MaterialError) {
      status = e.status;
      error =
        status === 413
          ? "Общий размер файлов не должен превышать 10 МиБ."
          : "Проверьте формат загружаемых файлов.";
    } else if ((e as { code?: string }).code === "40001") {
      status = 409;
      error = "Изменения из другого окна. Скачайте свежую книгу.";
    } else
      console.error(
        "Catalog request failed",
        (e as Error).name,
        (e as { code?: string }).code,
      );
    return Response.json({ error }, { status, headers });
  }
}
export { handle as GET, handle as POST };
