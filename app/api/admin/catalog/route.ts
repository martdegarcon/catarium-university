import { registryLabel } from "@/lib/registry-label";
import { catalogMessage } from "@/lib/server/catalog-message";
import { guideText, tips } from "@/lib/server/catalog-guide";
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

async function templates(c: import("pg").PoolClient, lang: string) {
  const t = guideText(lang);
  const zip = new JSZip();
  const lines = [
    t(
      "Катариум · шаблоны для добавления",
      "Catarium · New records",
      "Catarium · 新增记录",
    ),
    t(
      "Выберите раздел и режим «Добавить новые». Загрузите один заполненный XLSX. Для обновления данных скачайте раздел в режиме «Обновить существующие».",
      "Select the section and Add new. Upload one completed XLSX. For edits download the update workbook.",
      "选择分区和新增模式，上传一份已填写的 XLSX。修改已有记录请下载更新工作簿。",
    ),
    t(
      "После изменений скачайте свежий шаблон. Сначала добавляйте News, затем Press. После Events станет доступен справочник для Coverage.",
      "Download a fresh template after changes. Add News before Press, and Events before Coverage.",
      "更新后请重新下载模板。先添加 News 再添加 Press，先添加 Events 再添加 Coverage。",
    ),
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
    zip.file(
      file,
      await addWorkbook(table, await lookups(c, s, settings, lang), lang),
    );
    lines.push(registryLabel(s.title, lang) + " — " + file);
  }
  zip.file(
    t("Разделы.txt", "Sections.txt", "分区.txt"),
    "\ufeff" + lines.join("\r\n"),
  );
  return zip.generateAsync({ type: "uint8array" });
}
async function completeBundle(c: import("pg").PoolClient, lang: string) {
  const t = guideText(lang);
  const zip = new JSZip();
  const sections = (await inventory(c)).filter(isArchive);
  const main = await collection(c, "all");
  zip.file("catarium-all.xlsx", await workbook("all", main.tables, lang));
  const lines = [
    t(
      "Катариум · общие источники",
      "Catarium · Shared data",
      "Catarium · 共享数据",
    ),
    "",
    t(
      "Для загрузки распакуйте ZIP. В админке выберите тот же раздел и загрузите изменённый XLSX. Если меняете фотографии, приложите новые файлы к книге с их именами в ячейках.",
      "Extract this ZIP and upload the edited XLSX in its original section. Attach new images with the filenames entered in the sheet.",
      "解压 ZIP 后，在原分区上传修改后的 XLSX。新图片文件名应与单元格一致。",
    ),
    "",
    t(
      "catarium-all.xlsx · все действующие разделы",
      "catarium-all.xlsx · All active sections",
      "catarium-all.xlsx · 所有当前分区",
    ),
    ...main.tables.map(
      (t) =>
        t.source.name +
        " · " +
        registryLabel(t.source.title, lang) +
        " · " +
        t.rows.length,
    ),
    "",
    t("Прежний архив", "Legacy archive", "旧版档案"),
  ];
  for (const section of sections) {
    const { tables } = await collection(c, section.name);
    const filename = "archive/catarium-" + section.name + ".xlsx";
    zip.file(filename, await workbook(section.name, tables, lang));
    lines.push(
      filename +
        " · " +
        registryLabel(section.title, lang) +
        " · " +
        tables[0].rows.length,
    );
  }
  lines.push(
    "",
    t(
      "Иллюстрации находятся в папках portraits, image, social и catarium/img. Новые файлы идут в uploads. Конец пути /api/catalog/images/ в книге соответствует имени файла в uploads без расширения .webp.",
      "Images are in portraits, image, social and catarium/img. New files are in uploads. Each /api/catalog/images/ URL ends with the uploaded filename without .webp.",
      "图片放在 portraits、image、social 和 catarium/img 中。新文件在 uploads 中，/api/catalog/images/ 后为不含 .webp 的文件名。",
    ),
  );
  zip.file(
    t("Содержание.txt", "Contents.txt", "目录.txt"),
    "\ufeff" + lines.join("\r\n"),
  );
  return archiveImages(c, zip);
}
const headers = { "Cache-Control": "private, no-store" };
async function handle(req: Request) {
  const params = new URL(req.url).searchParams;
  const input = params.get("locale");
  const lang = input === "en" || input === "zh" ? input : "ru";
  try {
    const actor = (await getServerSession(authOptions))?.user;
    if (
      !actor ||
      actor.role !== "admin" ||
      (req.method === "POST" && !sameOrigin(req))
    )
      fail("Нет доступа.", actor ? 403 : 401);
    const scope = params.get("section") ?? "all";
    if (req.method === "POST") {
      const data = await updateCatalogue(
        actor.id,
        scope,
        await boundedForm(req),
        lang,
      );
      return Response.json(data, { headers });
    }
    return await transaction(async (c) => {
      await c.query(
        "set transaction isolation level repeatable read, read only",
      );
      const format = params.get("format") ?? "json";
      if (format === "json") {
        const data = await summary(c);
        if (lang !== "ru")
          for (const item of data.items)
            if (item.help)
              item.help = tips[item.name]?.[lang === "en" ? 0 : 1] ?? item.help;
        return Response.json(data, { headers });
      }
      const adding = params.get("mode") === "add";
      if (adding && (format !== "xlsx" || scope === "all"))
        fail("Выберите один раздел для добавления.", 400);
      if (!["xlsx", "zip", "bundle", "templates"].includes(format))
        fail("Выберите XLSX или ZIP.", 400);
      const zip = format !== "xlsx";
      async function excel() {
        const { tables, settings } = await collection(c, scope);
        if (!adding) return workbook(scope, tables, lang);
        const s = tables[0].source;
        await ensureAdd(c, s);
        return addWorkbook(
          tables[0],
          await lookups(c, s, settings, lang),
          lang,
        );
      }
      const bytes =
        format === "templates"
          ? await templates(c, lang)
          : format === "bundle"
            ? await completeBundle(c, lang)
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
    return Response.json(
      { error: catalogMessage(error, lang) },
      { status, headers },
    );
  }
}
export { handle as GET, handle as POST };
