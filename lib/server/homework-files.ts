import { createHash } from "node:crypto";
import { z } from "zod";
import type { PoolClient } from "pg";
import { formats, maxBytes, type HomeworkFile } from "../homework-files";
import { StudyError } from "./study";

function invalid(message: string): never {
  throw new StudyError(400, message);
}

export async function readUpload(req: Request) {
  if (req.headers.get("X-Homework-Upload") !== "1")
    throw new StudyError(403, "Недопустимый запрос");
  const length = req.headers.get("content-length") ?? "";
  const size = Number(length);
  const limit = maxBytes + 1024 * 1024;
  function tooLarge(): never {
    throw new StudyError(413, "Проверьте размер запроса. Допустимо до 21 МиБ.");
  }
  if (!/^\d+$/.test(length) || size < 1 || size > limit) tooLarge();
  if (!req.body) invalid("Не удалось прочитать файлы");
  // Count the stream before multipart parsing, including all headers and padding.
  const bytes = new Uint8Array(size);
  const reader = req.body.getReader();
  let received = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (received + value.length > size) {
        void reader.cancel().catch(() => {});
        tooLarge();
      }
      bytes.set(value, received);
      received += value.length;
    }
  } catch (e) {
    if (e instanceof StudyError) throw e;
    invalid("Загрузка прервана. Повторите попытку.");
  } finally {
    reader.releaseLock();
  }
  if (received !== size) invalid("Загрузка прервана. Повторите попытку.");
  const form = await new Response(bytes, {
    headers: { "content-type": req.headers.get("content-type") ?? "" },
  })
    .formData()
    .catch(() => invalid("Не удалось прочитать файлы"));
  if (
    form.getAll("payload").length !== 1 ||
    typeof form.get("payload") !== "string" ||
    [...form.keys()].some((k) => k !== "file" && k !== "payload")
  )
    invalid("Проверьте поля формы");
  const files = form.getAll("file");
  if (!files.every((f) => f instanceof File)) invalid("Некорректное вложение");
  let payload: unknown;
  try {
    payload = JSON.parse(String(form.get("payload")));
  } catch {
    invalid("Не удалось прочитать работу");
  }
  return { files, payload };
}

export function validName(name: string) {
  return (
    name.length > 0 && name.length <= 220 && !/[\\/\p{Cc}\p{Cf}]/u.test(name)
  );
}
function validFormat(ext: string, b: Buffer) {
  switch (ext) {
    case ".pdf":
      return b.subarray(0, 5).toString() === "%PDF-";
    case ".png":
      return b.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
    case ".jpg":
    case ".jpeg":
      return b.subarray(0, 3).toString("hex") === "ffd8ff";
    case ".csv":
      return !b.includes(0);
    default:
      return b.subarray(0, 4).toString("hex") === "504b0304";
  }
}

export async function saveFiles(
  c: PoolClient,
  pair: string[],
  previous: number | undefined,
  attempt: number,
  keep: string[] | undefined,
  files: File[],
  pdfOnly = false,
) {
  const old = previous
    ? (
        await c.query<HomeworkFile & { pdf: boolean }>(
          "select id,name,octet_length(content) as size,substring(content from 1 for 5)=decode('255044462d','hex') as pdf from homework_files where homework_id=$1 and assignment_id=$2 and attempt=$3",
          [...pair, previous],
        )
      ).rows
    : [];
  const ids = keep ?? old.map((f) => f.id);
  const retained = old.filter((f) => ids.includes(f.id));
  if (retained.length !== ids.length) invalid("Обновите список вложений");
  if (
    pdfOnly &&
    (retained.length + files.length !== 1 ||
      (retained.length > 0 && (previous !== attempt || !retained[0].pdf)) ||
      !validName((retained[0] ?? files[0]).name) ||
      !/\.pdf$/i.test((retained[0] ?? files[0]).name))
  )
    invalid("Прикрепите один отчёт в формате PDF.");
  if (
    retained.reduce((s, f) => s + f.size, 0) +
      files.reduce((s, f) => s + f.size, 0) >
    maxBytes
  )
    invalid("Общий размер файлов не должен превышать 20 МБ");
  if (previous === attempt) {
    await c.query(
      "delete from homework_files where homework_id=$1 and assignment_id=$2 and attempt=$3 and not (id=any($4::uuid[]))",
      [...pair, attempt, ids],
    );
  } else if (ids.length) {
    await c.query(
      `insert into homework_files(homework_id,assignment_id,attempt,name,content)
    select homework_id,assignment_id,$3,name,content from homework_files where homework_id=$1 and assignment_id=$2 and attempt=$4 and id=any($5::uuid[])`,
      [...pair, attempt, previous, ids],
    );
  }
  for (const file of files) {
    const name = file.name.trim();
    const ext = name.slice(name.lastIndexOf(".")).toLowerCase();
    if (
      !file.size ||
      !validName(file.name) ||
      !formats.split(",").includes(ext)
    )
      invalid("Проверьте имя, формат и содержимое файла");
    const content = Buffer.from(await file.arrayBuffer());
    if (!validFormat(ext, content))
      invalid("Содержимое файла не соответствует формату");
    await c.query(
      "insert into homework_files(homework_id,assignment_id,attempt,name,content) values($1,$2,$3,$4,$5)",
      [...pair, attempt, name, content],
    );
  }
}

const reportSchema = z.strictObject({
  action: z.enum(["save", "submit"]),
  work: z.uuid(),
  assignment: z.uuid(),
  attempt: z.int().nonnegative(),
  revision: z.int().nonnegative(),
  requestId: z.uuid(),
  keepFiles: z.array(z.uuid()).max(1),
  answers: z.tuple([]),
  method: z.literal(""),
  analysis: z.literal(""),
  evidence: z.tuple([]),
});
export async function reportCommand(
  c: PoolClient,
  user: string,
  upload: Awaited<ReturnType<typeof readUpload>> | null,
) {
  const parsed = reportSchema.safeParse(upload?.payload);
  if (!upload || !parsed.success)
    invalid("Прикрепите один PDF и проверьте поля формы.");
  const cmd = parsed.data;
  const file = upload.files[0];
  if (
    cmd.keepFiles.length + upload.files.length !== 1 ||
    (file && (!file.size || file.size > maxBytes))
  )
    invalid("Выберите один непустой PDF до 20 МиБ.");
  const hash = createHash("sha256").update(JSON.stringify([cmd, file?.name]));
  if (file) hash.update(new Uint8Array(await file.arrayBuffer()));
  const digest = hash.digest("hex");
  const key = [user, cmd.action, cmd.requestId];
  await c.query("select pg_advisory_xact_lock(hashtext($1))", [key.join("/")]);
  const resultFields = 'attempt,revision,file_id as "fileId"';
  const {
    rows: [prior],
  } = await c.query(
    `select command_hash,${resultFields} from homework_uploads where actor=$1 and operation=$2 and request_id=$3`,
    key,
  );
  if (prior && prior.command_hash !== digest)
    throw new StudyError(
      409,
      "Этот запрос уже выполнен с другими параметрами.",
    );
  return {
    previous: prior
      ? {
          ok: true,
          attempt: prior.attempt,
          revision: prior.revision,
          fileId: prior.fileId,
        }
      : null,
    async record(attempt: number) {
      const {
        rows: [receipt],
      } = await c.query(
        `insert into homework_uploads(actor,operation,request_id,command_hash,homework_id,assignment_id,attempt,revision,file_id)
 select $1,$2,$3,$4,a.homework_id,a.assignment_id,a.attempt,a.revision,f.id from homework_attempts a join homework_files f using(homework_id,assignment_id,attempt)
 where a.homework_id=$5 and a.assignment_id=$6 and a.attempt=$7 returning ${resultFields}`,
        [...key, digest, cmd.work, cmd.assignment, attempt],
      );
      if (!receipt) throw new StudyError(409, "Обновите список вложений");
      return { ok: true, ...receipt };
    },
  };
}
