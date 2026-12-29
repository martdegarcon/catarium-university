import { extended, extensions } from "./catalog-extensions";
import { canAdd } from "./catalog-add";
import type { PoolClient } from "pg";
import type { Dataset, Fields, Sheet } from "../course-exchange";
import { languages } from "../course-exchange";
import { leaders } from "../opinion-leaders";
import { getDictionary } from "@/app/[lang]/dictionaries";
import { experts, stories } from "./story-comments";
import { pressFor } from "./press";
import { laws } from "./legislation";
import { overlay } from "./exchange-check";
import { baseCourse } from "./course-data";
import { baseline } from "./exchange-content";
import { snapshot } from "./politics-snapshot";
import {
  extras,
  countryImages,
  readSettings,
  socialPictures,
  type Settings,
} from "./catalog-runtime";
import {
  archive,
  archiveSize,
  headers,
  isArchive,
  publications,
  sources,
  code,
  fail,
  type Source,
  type Table,
} from "./catalog-sections";

export const origin = "2026-01-01";
export async function publishedRows(c: PoolClient, settings: Settings) {
  const rows = await baseline(c, {
    material: { ...baseCourse, editorial: settings.editorial },
    g: { origin, snapshot: await snapshot(c) },
  });
  return overlay(rows, settings.delivery?.changes ?? []);
}
function flatten(value: object, prefix = ""): Fields {
  const result: Fields = {};
  for (const [k, v] of Object.entries(value)) {
    const key = prefix + k;
    if (typeof v === "object") Object.assign(result, flatten(v, key + "."));
    else result[key] = String(v);
  }
  return result;
}
const tr = (id: string, v: string[]): Fields => ({
  id,
  ru: v[0],
  en: v[1],
  zh: v[2],
});
async function authored() {
  const dicts = await Promise.all(
    languages.map(async (l) =>
      flatten((await getDictionary(l)).pages.catarium),
    ),
  );
  const docs: Fields[] = [];
  for (const [id, d] of Object.entries(baseCourse.Documents)) {
    const values = languages.map((l) => flatten(d[l]));
    for (const key of Object.keys(values[0]))
      docs.push({
        ...tr(
          id + "." + key,
          values.map((v) => v[key]),
        ),
        day: String(d.day),
      });
  }
  const comments: Fields[] = [];
  for (const [story, s] of Object.entries(stories))
    for (const kind of ["comments", "opinions"] as const)
      s[kind].forEach((v, i) =>
        comments.push({
          ...tr(story + "." + kind + "." + i, v),
          story,
          kind,
          choice: String(i + 1),
        }),
      );
  const extra = languages.map(
    (l) => new Map(pressFor(l).map((p) => [p.id, p])),
  );
  const rows: Record<string, Fields[]> = {
    Press: [...extra[0].values()].map((p) => ({
      id: String(p.id),
      day: String(p.day_number),
      ...Object.fromEntries(
        languages.flatMap((l, i) => {
          const entry = extra[i].get(p.id)!;
          return [
            ["author_" + l, entry.author],
            ["category_" + l, entry.category],
            ["tags_" + l, entry.tags.join("\n")],
            ["reading_time_" + l, entry.reading_time],
          ];
        }),
      ),
    })),
    Country: Object.keys(dicts[0]).map((k) =>
      tr(
        k,
        dicts.map((d) => d[k]),
      ),
    ),
    CountryImages: Object.entries(countryImages).map(([id, image]) => ({
      id,
      image,
    })),
    Documents: docs,
    DocumentValues: [
      ...baseCourse.Documents["H-01"].values.map((v, i) => ({
        id: "H-01.values." + i,
        value: String(v),
      })),
      {
        id: "S-17.values.1",
        value: String(baseCourse.Documents["S-17"].values[1]),
      },
    ],
    Rates: Object.entries(flatten(baseCourse.Facts.quote)).map(
      ([id, amount]) => ({ id, amount }),
    ),
    Comments: comments,
    Experts: Object.entries(experts).map(([id, v]) => tr(id, v)),
    Leaders: leaders.map((l) => ({
      ...Object.fromEntries(
        languages.flatMap((lang) =>
          (["name", "role", "bio"] as const).map((k) => [
            k + "_" + lang,
            l[k][lang],
          ]),
        ),
      ),
      id: l.id,
      image: "/social/" + l.id + ".webp",
    })),
    Covers: ["rig", "port", "bay"].map((id) => ({
      id,
      image: "/social/" + id + ".webp",
    })),
    Bills: Object.entries(laws).map(([k, v]) => tr(k, [v[2], v[3], v[4]])),
  };
  return rows;
}
export async function inventory(c: PoolClient) {
  const {
    rows: [count],
  } = await c.query("select count(*)::int n from public.news");
  return [
    ...sources,
    ...Array.from({ length: Math.ceil(count.n / archiveSize) }, (_, i) =>
      archive(i + 1),
    ),
  ];
}
async function databaseRows(c: PoolClient, s: Source) {
  // All identifiers, keys and projections originate in the static source definitions.
  const order = s.keys.join(",");
  const data = (
    await c.query(
      "select to_jsonb(t) item from " +
        s.table +
        " t order by " +
        order +
        (s.page
          ? " limit " + archiveSize + " offset " + (s.page - 1) * archiveSize
          : ""),
    )
  ).rows;
  const cols = headers(s);
  return data.map(({ item }) =>
    Object.fromEntries(
      cols.map((k) => {
        const v = k === "label" ? item.name : item[k];
        return [k, Array.isArray(v) ? v.join("\n") : String(v ?? "")];
      }),
    ),
  ) as Fields[];
}
export async function ensureAdd(c: PoolClient, s: Source) {
  if (!canAdd(s))
    fail("Раздел содержит фиксированные поля. Выберите обновление.");
  if (
    ["Genders", "Effects"].includes(s.name) &&
    !(await c.query("select to_regclass('campus.effect_entries') ready"))
      .rows[0].ready
  )
    fail("Для этого раздела нужна миграция 033_catalog_extensions.", 409);
  if (s.page && (await inventory(c)).at(-1)?.name !== s.name)
    fail("Добавьте архивные статьи через последнюю часть архива.");
  if (
    !(
      await c.query(
        "select has_column_privilege('public.politician','uuid','INSERT') ready",
      )
    ).rows[0].ready
  )
    fail("Для добавления требуется миграция 032_catalog_add.", 409);
}
export async function collection(c: PoolClient, scope: string) {
  const list = await inventory(c);
  const selected =
    scope === "all"
      ? list.filter((s) => !isArchive(s))
      : list.filter((s) => s.name === scope);
  if (!selected.length) fail("Выберите раздел из списка.", 400);
  const settings = await readSettings(c);
  const tables: Table[] = [];
  let texts: Awaited<ReturnType<typeof authored>> | undefined;
  let rows: Dataset | undefined;
  for (const source of selected) {
    const name = source.name;
    let data: Fields[];
    if (source.table) data = await databaseRows(c, source);
    else if (publications.has(name)) {
      rows ??= await publishedRows(c, settings);
      data = rows[name as Sheet].map((f) => {
        const photo =
          name === "Posts" ? socialPictures[f.id.split("#")[0]] : undefined;
        return { ...f, image: photo ? "/social/" + photo + ".webp" : "" };
      });
    } else data = (texts ??= await authored())[name];
    const overrides = settings.editorial?.[name];
    if (overrides)
      for (const row of data) Object.assign(row, overrides[code(source, row)]);
    const extra = extensions[name] ? extras(settings.editorial, name) : [];
    if (
      name === "Effects" &&
      (await c.query("select to_regclass('campus.effect_entries') installed"))
        .rows[0].installed
    )
      extra.push(
        ...(
          await c.query(
            "select * from campus.effect_entries order by story,record_id",
          )
        ).rows,
      );
    if (extra.length) {
      const shape = extended(source);
      const cols = headers(shape);
      const rows = [...data, ...extra].map((r) =>
        Object.fromEntries(cols.map((k) => [k, String(r[k] ?? "")])),
      );
      tables.push({ source: shape, rows });
    } else tables.push({ source, rows: data });
  }
  return { tables, settings, rows };
}
export async function summary(c: PoolClient) {
  const { tables } = await collection(c, "all");
  const current = new Map(tables.map((t) => [t.source.name, t]));
  const {
    rows: [{ total, installed, additions, expanded }],
  } = await c.query(
    "select count(*)::int total,to_regclass('campus.catalog_config') is not null installed,has_column_privilege('public.politician','uuid','INSERT') additions,to_regclass('campus.effect_entries') is not null expanded from public.news",
  );
  const list = await inventory(c);
  const items = [];
  for (const entry of list) {
    const table = current.get(entry.name);
    const s = table?.source ?? entry;
    const count = s.page
      ? Math.min(archiveSize, total - archiveSize * (s.page - 1))
      : (table?.rows.length ??
        (await c.query("select count(*)::int n from " + s.table)).rows[0].n);
    items.push({
      name: s.name,
      title: s.title,
      group: s.group,
      picture: s.picture,
      count,
      archived: isArchive(s),
      help: extensions[s.name]?.help,
      needsMigration: !expanded && ["Genders", "Effects"].includes(s.name),
      canAdd: canAdd(s) && (!s.page || s === list.at(-1)),
      locked: [...s.keys, ...s.locked],
      fields: s.fields,
    });
  }
  return { items, installed, additions };
}
