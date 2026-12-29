import JSZip from "jszip";
import { SaxesParser } from "saxes";
import { MaterialError } from "./course-revision";

export const fileBytes = 10 * 1024 * 1024,
  expandedBytes = 50 * 1024 * 1024,
  rowLimit = 10000,
  cellLimit = 32000;
function tooLarge(): never {
  throw new MaterialError(413, "file", "INVALID");
}
function bad(): never {
  throw new MaterialError(422, "file", "FILE");
}
export async function boundedForm(req: Request) {
  const max = fileBytes + 65536;
  if (Number(req.headers.get("content-length")) > max) tooLarge();
  const reader = req.body?.getReader();
  if (!reader) bad();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      tooLarge();
    }
    chunks.push(Uint8Array.from(value));
  }
  const body = await new Response(new Blob(chunks), {
    headers: { "content-type": req.headers.get("content-type") ?? "" },
  })
    .formData()
    .catch(() => bad());
  for (const f of body.values())
    if (f instanceof File && f.size > fileBytes) tooLarge();
  return body;
}
// Scan actual decompressed input before ExcelJS creates worksheet and cell objects.
export async function inspectArchive(bytes: ArrayBuffer) {
  if (bytes.byteLength > fileBytes) tooLarge();
  let total = 0,
    rows = 0;
  try {
    const zip = await JSZip.loadAsync(bytes);
    const entries = Object.values(zip.files);
    if (entries.length > 100 || !zip.file("xl/workbook.xml")) bad();
    const rels = new Map<string, string>(),
      titles = new Map<string, string>();
    const priority = (name: string) =>
      name === "xl/_rels/workbook.xml.rels"
        ? 0
        : name === "xl/workbook.xml"
          ? 1
          : 2;
    entries.sort((a, b) => priority(a.name) - priority(b.name));
    for (const entry of entries) {
      if (entry.dir) continue;
      const name = entry.name;
      if (
        !/^(?:\[Content_Types\]\.xml|_rels\/\.rels|(?:xl|docProps)\/[\w./-]+\.(?:xml|rels))$/.test(
          name,
        ) ||
        /externalLinks|macrosheets|vbaProject/i.test(name)
      )
        bad();
      const decoder = new TextDecoder("utf-8", { fatal: true });
      const xml = new SaxesParser();
      const worksheet = /^xl\/worksheets\/[^/]+\.xml$/.test(name);
      let content = false,
        cell = false,
        length = 0,
        nonempty = false,
        n = 0;
      xml.on("doctype", bad);
      xml.on("opentag", (node) => {
        const tag = node.name.split(":").pop()!,
          attrs = node.attributes;
        if (
          /^(f|formula\d*|sheetProtection|workbookProtection|externalReference|externalBook|oleObject|definedName)$/i.test(
            tag,
          )
        )
          bad();
        if (/macroenabled|vbaproject|macrosheet/i.test(attrs.ContentType ?? ""))
          bad();
        if (tag === "Relationship") {
          if (
            /external/i.test(attrs.TargetMode ?? "") ||
            /^(?:\w+:|\/\/)/.test(attrs.Target) ||
            /externalLink|vbaProject|macroSheet/i.test(attrs.Type)
          )
            bad();
          if (name === "xl/_rels/workbook.xml.rels")
            rels.set(
              attrs.Id,
              attrs.Target.startsWith("/")
                ? attrs.Target.slice(1)
                : "xl/" + attrs.Target,
            );
        }
        if (tag === "sheet")
          titles.set(rels.get(attrs["r:id"]) ?? "", attrs.name);
        if (tag === "row") {
          nonempty = false;
          if (Number(attrs.r) > 1048576) bad();
        }
        if (tag === "c" || tag === "si") {
          length = 0;
          cell = true;
        }
        if (tag === "t" || tag === "v") content = true;
      });
      const chars = (s: string) => {
        if (content && cell) {
          length += s.length;
          if (length > cellLimit) tooLarge();
          if (s) nonempty = true;
        }
      };
      xml.on("text", chars);
      xml.on("cdata", chars);
      xml.on("closetag", (node) => {
        const tag = node.name.split(":").pop();
        if (tag === "c" || tag === "si") cell = false;
        if (tag === "t" || tag === "v") content = false;
        if (worksheet && tag === "row" && nonempty) {
          n++;
          const title = titles.get(name);
          if (n > rowLimit + 1) tooLarge();
          if (
            n > 1 &&
            title !== "References" &&
            title !== "Meta" &&
            ++rows > rowLimit
          )
            tooLarge();
        }
      });
      await new Promise<void>((resolve, reject) => {
        const stream = entry.nodeStream();
        stream
          .on("data", (b: Buffer) => {
            try {
              total += b.length;
              if (total > expandedBytes) tooLarge();
              xml.write(decoder.decode(b, { stream: true }));
            } catch (e) {
              stream.pause();
              reject(e);
            }
          })
          .on("end", resolve)
          .on("error", reject)
          .resume();
      });
      xml.write(decoder.decode()).close();
    }
  } catch (e) {
    if (e instanceof MaterialError) throw e;
    bad();
  }
}
