import { generator } from "./variants.mjs";
import { lookups } from "./catalog-add";
import { extensions, validateLinks } from "./catalog-extensions";
import type { PoolClient } from "pg";
import type { Fields, Sheet } from "../course-exchange";
import { columns } from "../course-exchange";
import {
  code,
  fail,
  publications,
  isArchive,
  type Edit,
} from "./catalog-sections";
import { collection, ensureAdd, origin, publishedRows } from "./catalog-data";
import { edits, parseBook, signature } from "./catalog-book";
import { linkFiles, uploaded } from "./catalog-images";
import { snapshot } from "./politics-snapshot";
import { cabinet } from "./personnel";
import { lockActiveTerms, refreshCurrentGroups } from "./catalog-refresh";
import { storyJob } from "./story-links";
import { checkRows, overlay } from "./exchange-check";
import { Issues } from "./exchange-files";
import { checksum } from "./release-data";
import { transaction } from "./db";
import type { Settings } from "./catalog-runtime";

const lists = new Set([
  "property_types",
  "tags",
  "requirements",
  "requirements_en",
  "requirements_zh",
]);
const logical = new Set([
  "is_active",
  "is_married",
  "is_foreign",
  "military_service",
  "thesis",
]);
const integers = new Set(
  "employee_count sequence_number children founded_year pay_delta profit_delta day opens closes reveal_day amount".split(
    " ",
  ),
);
const decimals = new Set(
  "salary_min salary_max average_salary authorized_capital net_profit balance funding quantity".split(
    " ",
  ),
);
function check(e: Edit) {
  const { source: s, changed, row: r, previous: p } = e;
  const bad = (k: string, m: string) =>
    fail(s.name + " · строка " + e.number + " · " + k + " · " + m);
  for (const k of changed) {
    const v = r[k];
    if (
      s.name === "Production" &&
      r.id === "3c1adf15-9106-9490-84fa-28e9fe8c6539" &&
      (["company_id", "day"].includes(k) ||
        (!v.trim() && ["quantity", "funding"].includes(k)))
    )
      bad(k, "Сохраните исходные данные отчёта АВЕНТЫ.");
    if (!v.trim()) {
      if (
        k === s.picture ||
        (e.added &&
          [
            "requirements",
            "requirements_en",
            "requirements_zh",
            "tags",
            "author",
            "reading_time",
            "location",
            "location_ru",
            "location_en",
            "location_zh",
            "description_ru",
            "description_en",
            "description_zh",
          ].includes(k)) ||
        [
          "degree_field",
          "description",
          "unit",
          "quantity",
          "resource",
          "funding",
          "relation",
          "partner_id",
          "is_foreign",
          "property_types",
        ].includes(k) ||
        publications.has(s.name)
      )
        continue;
      bad(k, "Заполните значение.");
    }
    if (logical.has(k) && !["true", "false"].includes(v))
      bad(k, "Нужно true или false.");
    if (
      (k.endsWith("_uuid") || ["partner_id", "company_id"].includes(k)) &&
      !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(v)
    )
      bad(k, "Скопируйте UUID из соответствующего листа.");
    if (
      integers.has(k) &&
      (!/^-?\d+$/.test(v) ||
        Math.abs(+v) > 2147483647 ||
        (+v < 0 && !k.endsWith("_delta")))
    )
      bad(k, "Проверьте целое число.");
    if (decimals.has(k)) {
      const val = v.replace(",", ".");
      const precision =
        k === "quantity" ? 3 : ["Jobs", "OldJobs"].includes(s.name) ? 0 : 2;
      if (
        !/^-?\d+(\.\d+)?$/.test(val) ||
        (val.split(".")[1]?.length ?? 0) > precision ||
        (+val < 0 && !["balance", "net_profit"].includes(k)) ||
        !Number.isSafeInteger(Math.round(+val * 10 ** precision))
      )
        bad(
          k,
          "Проверьте число. Допустимо знаков после запятой — " +
            precision +
            ".",
        );
      r[k] = val;
    }
    if (
      ["opens", "closes", "day", "reveal_day"].includes(k) &&
      (+v < 1 || +v > 180)
    )
      bad(k, "Допустимо от 1 до 180.");
    if (k === "sequence_number" && +v < 1)
      bad(k, "Порядковый номер начинается с 1.");
    if (k === "birthday" || k === "published_at") {
      const d = new Date(v);
      if (
        !/^\d{4}-\d\d-\d\d$/.test(v) ||
        !Number.isFinite(+d) ||
        d.toISOString().slice(0, 10) !== v ||
        (k === "birthday" && (v < "1900-01-01" || v > "2008-12-17"))
      )
        bad(k, "Проверьте дату в формате ГГГГ-ММ-ДД.");
    }
    if (
      k === "employment_type" &&
      !isArchive(s) &&
      !["contract", "full-time", "hybrid"].includes(v)
    )
      bad(k, "Укажите contract, full-time или hybrid.");
    if (
      s.name === "Jobs" &&
      storyJob(r.id) &&
      ["opens", "closes", "employment_type", "company_id"].includes(k)
    )
      bad(k, "Поле связано с расписанием сюжета.");
    if (
      s.name === "Documents" &&
      !r.record_id &&
      JSON.stringify(v.match(/\{\w+\}/g)?.sort()) !==
        JSON.stringify(p[k].match(/\{\w+\}/g)?.sort())
    )
      bad(k, "Сохраните переменные документа в фигурных скобках.");
    if (
      s.name === "DocumentValues" &&
      !r.record_id &&
      r.id.startsWith("H-01.") &&
      (!/^\d+$/.test(v) || !Number.isSafeInteger(+v))
    )
      bad(k, "Требуется целое неотрицательное число.");
    if (s.name === "Rates" && k === "amount") {
      const minimum: Record<string, number> = {
        vessel: 16000,
        "fee.0": 12000,
        "fee.1": 10000,
      };
      if (
        +v < (minimum[r.id] ?? 1) ||
        +v > 100000000 ||
        (r.id.startsWith("hours.") && +v > 744)
      )
        bad(
          k,
          "Проверьте диапазон. Минимум для этого поля — " +
            (minimum[r.id] ?? 1) +
            ".",
        );
    }
  }
  if (r.salary_min && (+r.salary_min < 1 || +r.salary_max < +r.salary_min))
    bad("salary_max", "Проверьте границы зарплаты.");
  if (r.opens && +r.opens > +r.closes)
    bad("closes", "Окончание раньше открытия.");
  if (
    s.name === "Production" &&
    (Boolean(r.unit) !== Boolean(r.quantity) ||
      Boolean(r.partner_id) !== Boolean(r.relation) ||
      r.company_id === r.partner_id)
  )
    bad(
      "partner_id",
      "Укажите пары «объём и единица», «другая компания и вид связи».",
    );
}
async function sqlChanges(c: PoolClient, changes: Edit[], settings: Settings) {
  const batches = new Map<
    string,
    { sample: Edit; keys: string[]; rows: object[] }
  >();
  for (const e of changes) {
    const { source: s, row: r, changed } = e;
    if (r.record_id && extensions[s.name]) {
      if (s.name === "Effects") {
        const key = "effect/" + changed.join();
        if (!batches.has(key))
          batches.set(key, {
            sample: {
              ...e,
              source: {
                ...s,
                table: "campus.effect_entries",
                keys: ["record_id"],
              },
            },
            keys: changed,
            rows: [],
          });
        batches.get(key)!.rows.push(r);
      } else {
        const ed = (settings.editorial ??= {});
        const entries = (ed["extra/" + s.name] ??= {});
        const sequence =
          entries[r.record_id]?.sequence ??
          String(Object.keys(entries).length + 1);
        entries[r.record_id] = { ...r, sequence };
      }
      continue;
    }
    const values: Record<string, unknown> = Object.fromEntries(
      s.keys.map((k) => [k, r[k]]),
    );
    const keys: string[] = [];
    for (const k of changed) {
      if (s.keys.includes(k)) continue;
      if (e.added && (k === "label" || (k === s.picture && !r[k]))) continue;
      if (!s.table || k === "label" || k === "image") {
        if (publications.has(s.name) && k !== "image") continue;
        const ed = (settings.editorial ??= {});
        const entry = ((ed[s.name] ??= {})[code(s, r)] ??= {});
        entry[k] = r[k];
        if (
          s.name === "Posts" &&
          r.id.startsWith("company-") &&
          r.object_type === "job" &&
          k === "image"
        )
          ed.Posts["job/" + r.object_id] = { image: r.image };
      } else {
        keys.push(k);
        values[k] = lists.has(k)
          ? r[k]
            ? r[k].split("\n")
            : []
          : r[k] || null;
      }
    }
    if (!keys.length) continue;
    const key = s.name + "/" + keys.join();
    if (!batches.has(key)) batches.set(key, { sample: e, keys, rows: [] });
    batches.get(key)!.rows.push(values);
  }
  for (const { sample, keys, rows } of batches.values()) {
    const s = sample.source;
    // Only names from the server projections can enter SQL. Database types,
    // references and uniqueness are tested during preview, inside a savepoint.
    const fields = [...s.keys, ...keys].join(",");
    const sql = sample.added
      ? "insert into " +
        s.table +
        " (" +
        fields +
        ") select " +
        fields +
        " from jsonb_populate_recordset(null::" +
        s.table +
        ",$1::jsonb)"
      : "update " +
        s.table +
        " t set " +
        keys.map((k) => k + "=v." + k).join(",") +
        " from jsonb_populate_recordset(null::" +
        s.table +
        ",$1::jsonb) v where " +
        s.keys.map((k) => "t." + k + "=v." + k).join(" and ");
    try {
      const result = await c.query(sql, [JSON.stringify(rows)]);
      if (result.rowCount !== rows.length)
        fail("Данные изменились. Скачайте свежую книгу.", 409);
    } catch (err) {
      const state = (err as { code?: string }).code;
      if (state?.startsWith("23") || state?.startsWith("22"))
        fail(
          s.name +
            " · " +
            (rows.length === 1
              ? "строка " + sample.number
              : "группа строк от " + sample.number) +
            " · " +
            keys.join(", ") +
            " · проверьте значения, связи и уникальность.",
        );
      throw err;
    }
  }
}
async function verifyCountry(c: PoolClient, changed: Set<string>) {
  for (const table of ["ministry", "political_party"]) {
    if (changed.has(table + "_member"))
      await c.query(
        `with totals as (
          select t.uuid,count(m.uuid)::int n from ${table} t
          left join ${table}_member m on m.${table}_uuid=t.uuid and m.is_active group by t.uuid
        ) update ${table} t set numbers=v.n from totals v where t.uuid=v.uuid and t.numbers is distinct from v.n`,
      );
  }
  const country = await snapshot(c);
  if (
    (
      await c.query(
        "select 1 from political_party p join campus.responses r on r.party=p.name where p.numbers=0 limit 1",
      )
    ).rowCount
  )
    fail(
      "У каждой партии с выступлениями должен остаться действующий участник.",
    );
  try {
    cabinet(country.people, { worldDay: 180, personnelVersion: 1 });
    const sample = generator(country.people).next("catalog", new Set());
    const people = new Map(sample.changes.map((p) => [p.uuid, p]));
    cabinet(
      country.people.map((p) => people.get(p.uuid) ?? p),
      { worldDay: 180, personnelVersion: 1 },
    );
  } catch {
    fail(
      "Состав страны нарушает правила варианта или смены правительства. Проверьте министров, должности и состав ведомств.",
    );
  }
}
async function checkPublications(
  c: PoolClient,
  settings: Settings,
  changes: Edit[],
  lang: "ru" | "en" | "zh",
) {
  const rows = await publishedRows(c, settings);
  const entries = changes
    .filter((e) => publications.has(e.source.name))
    .map((e) => {
      const sheet = e.source.name as Sheet;
      return {
        sheet,
        row: e.number,
        fields: Object.fromEntries(
          columns(sheet).map((k) => [k, e.row[k]]),
        ) as Fields,
      };
    });
  const { report, changes: updated } = checkRows(
    rows,
    { origin, groups: [], rows, revision: "base" },
    { group: "", from_day: 1, to_day: 180, section: "materials" },
    entries,
    new Issues(lang),
    "catalog",
  );
  const err = report.errors[0];
  if (err)
    fail([err.sheet, "строка " + err.row, err.column, err.message].join(" · "));
  if (!updated.length && !settings.delivery) return;
  const map = new Map(
    (settings.delivery?.changes ?? []).map((ch) => [
      ch.sheet + "/" + ch.fields.id,
      ch,
    ]),
  );
  for (const ch of updated) map.set(ch.sheet + "/" + ch.fields.id, ch);
  const result = overlay(rows, updated);
  settings.delivery = {
    day: 1,
    origin,
    changes: [...map.values()],
    importRevision: 0,
    jobs: result.Jobs,
    refs: result.References,
    responses: (
      await c.query(
        "select * from campus.responses where language='ru' order by day",
      )
    ).rows,
    periods: [],
  };
}
export async function updateCatalogue(
  actor: string,
  scope: string,
  form: FormData,
  lang: "ru" | "en" | "zh" = "ru",
) {
  const file = form.get("file");
  if (!(file instanceof File) || form.getAll("file").length !== 1)
    fail("Выберите одну книгу .xlsx.");
  const mode = form.get("mode") ?? "update";
  if ((mode !== "update" && mode !== "add") || form.getAll("mode").length > 1)
    fail("Выберите действие.", 400);
  const add = mode === "add";
  if (add && scope === "all") fail("Выберите один раздел для добавления.", 400);
  const confirm = form.get("action") === "apply";
  if (!confirm && form.get("action") !== "preview")
    fail("Сначала проверьте изменения.");
  const book = await parseBook(file);
  const assets = await uploaded(form.getAll("images"));
  return transaction(async (c) => {
    if (!confirm)
      await c.query("set transaction isolation level repeatable read");
    await c.query("select pg_advisory_xact_lock(hashtext('campus.catalog'))");
    if (
      !(
        await c.query(
          "select id from users where id=$1 and role='admin' and not blocked",
          [actor],
        )
      ).rowCount
    )
      fail("Нет доступа.", 403);
    const { tables, settings } = await collection(c, scope);
    if (add) await ensureAdd(c, tables[0].source);
    const meta = book.getWorksheet("Meta");
    const legacyRevision =
      !add &&
      scope !== "all" &&
      meta?.getCell("B2").value === "all" &&
      !meta.getCell("D2").value
        ? signature((await collection(c, "all")).tables)
        : undefined;
    const changes = edits(book, scope, tables, add, legacyRevision);
    if (add && extensions[scope])
      validateLinks(
        changes,
        await lookups(c, tables[0].source, settings),
        settings,
      );
    for (const e of changes) check(e);
    if (add && scope === "Platforms") {
      const parties = new Set(
        (await c.query("select name from political_party")).rows.map(
          (r) => r.name,
        ),
      );
      for (const e of changes)
        if (!parties.has(e.row.party))
          fail(
            "Platforms · строка " +
              e.number +
              " · выберите партию из справочника.",
          );
    }
    if (add && tables[0].source.page) {
      const duplicate = await c.query(
        `select v.line from public.news n join jsonb_to_recordset($1::jsonb) v(language text,published_at date,title text,line int)
        on n.language=v.language and n.published_at=v.published_at and lower(trim(n.title))=lower(trim(v.title)) limit 1`,
        [JSON.stringify(changes.map((e) => ({ ...e.row, line: e.number })))],
      );
      if (duplicate.rowCount)
        fail(
          scope +
            " · строка " +
            duplicate.rows[0].line +
            " · новость уже в архиве.",
        );
    }
    await c.query("savepoint preview");
    const uploads = new Map(
      [...assets].map(([name, file]) => [
        "/api/catalog/images/" + file.sha,
        name,
      ]),
    );
    await linkFiles(c, actor, changes, assets);
    const diff = changes.map((e) => ({
      sheet: e.source.name,
      action: mode,
      id: code(e.source, e.row),
      number: e.number,
      fields: e.changed.map((k) => ({
        key: k,
        before: e.previous[k] ?? "",
        after: e.row[k],
        ...(e.source.picture === k && uploads.has(e.row[k])
          ? { upload: uploads.get(e.row[k]) }
          : {}),
      })),
    }));
    const digest = checksum([actor, scope, mode, diff]);
    if (confirm && form.get("digest") !== digest)
      fail("Изменения не совпадают с предпросмотром. Повторите проверку.", 409);
    if (changes.length) {
      const old = new Map(
        Object.entries(settings).map(([name, body]) => [name, checksum(body)]),
      );
      const active =
        confirm && !isArchive(tables[0].source) ? await lockActiveTerms(c) : [];
      await sqlChanges(c, changes, settings);
      const changed = new Set(changes.map((e) => e.source.table ?? ""));
      if (changed.has("campus.effects")) {
        try {
          const invalid = await c.query(`select 1 from (
            select c.average_salary+sum(r.pay_delta) over w salary,c.net_profit+sum(r.profit_delta) over w profit,c.balance+sum(r.profit_delta) over w balance
            from campus.results r join campus.companies c on c.id=r.company_id where language='ru' window w as (partition by c.id order by r.day)
          ) x where salary<0 or salary>=1e10 or abs(profit)>=1e13 or abs(balance)>=1e13 limit 1`);
          if (invalid.rowCount)
            fail(
              "Effects · результат выходит за допустимые границы зарплаты, прибыли или баланса.",
            );
        } catch (err) {
          if ((err as { code?: string }).code === "22003")
            fail("Effects · превышена допустимая сумма изменений.");
          throw err;
        }
      }
      if (
        changes.some(
          (e) =>
            e.source.group === "Страна и образование" ||
            e.source.group === "Политика и управление",
        )
      )
        await verifyCountry(c, changed);
      if (
        changes.some(
          (e) =>
            publications.has(e.source.name) ||
            [
              "Jobs",
              "Production",
              "Companies",
              "Leaders",
              "Platforms",
              "Debates",
              "Politicians",
              "Education",
              "Universities",
              "Parties",
            ].includes(e.source.name),
        )
      )
        await checkPublications(c, settings, changes, lang);
      for (const [name, body] of Object.entries(settings))
        if (old.get(name) !== checksum(body))
          await c.query(
            "insert into campus.catalog_config(name,body) values($1,$2) on conflict(name) do update set body=excluded.body",
            [name, body],
          );
      if (active.length) await refreshCurrentGroups(c, active);
      if (confirm)
        await c.query(
          "insert into campus.catalog_log(actor,scope,changes) values($1,$2,$3)",
          [actor, scope, JSON.stringify(diff)],
        );
    }
    if (!confirm) await c.query("rollback to savepoint preview");
    return {
      digest,
      mode,
      added: add ? changes.length : 0,
      updated: add ? 0 : changes.length,
      applied: confirm,
      count: changes.length,
      images: assets.size,
      diff: confirm ? [] : diff,
      counts: Object.fromEntries(
        [...new Set(diff.map((d) => d.sheet))].map((k) => [
          k,
          diff.filter((d) => d.sheet === k).length,
        ]),
      ),
    };
  });
}
