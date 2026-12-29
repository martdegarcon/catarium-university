import type { Fields } from "../course-exchange";
import { baseCourse } from "./course-data";
import { extras, type Settings } from "./catalog-runtime";
import { fail, type Source, type Edit } from "./catalog-sections";
import { uuid } from "./world-id.mjs";

type Rule = {
  unique: string;
  link?: string;
  fields?: string;
  skip?: string;
  help: string;
};
export const extensions: Record<string, Rule> = {
  Country: {
    unique: "ru",
    help: "Добавьте абзац о стране на трёх языках. Он появится после основных разделов страницы Катариума.",
  },
  CountryImages: {
    unique: "ru",
    fields: "ru en zh",
    help: "Заполните подпись на трёх языках и приложите фотографию для галереи страны.",
  },
  Debates: {
    unique: "day politician_uuid ru",
    link: "politician_uuid",
    help: "Выберите участника и день протокола (3, 4, 7, 8 и далее). Выступление дополнит протокол без замены основных реплик.",
  },
  Bills: {
    unique: "day party_uuid ru",
    link: "day party_uuid",
    help: "Укажите партию, название и день открытого протокола (3, 4, 7, 8 и далее). Проект появится в журнале как внесённый, без автоматического голосования.",
  },
  Leaders: {
    unique: "name_ru",
    help: "Укажите имя, занятие и биографию на трёх языках и приложите портрет. Для публикации от имени автора выберите его код в author_role на листе Posts.",
  },
  Experts: {
    unique: "ru",
    help: "Укажите имя и специализацию на трёх языках. Затем выберите эксперта в свежем шаблоне Comments.",
  },
  Comments: {
    unique: "story kind author_id ru",
    link: "author_id",
    skip: "choice",
    help: "Укажите сюжет 1–45, comments для эксперта или opinions для лидера и его author_id. Комментарий появится у первой статьи сюжета.",
  },
  Covers: {
    unique: "profile_id",
    link: "profile_id",
    help: "Скопируйте profile_id автора, компании или политика из справочника и приложите обложку. Для каждого профиля доступна одна персональная обложка.",
  },
  Events: {
    unique: "event_code language",
    link: "event_code day",
    skip: "story labor_id",
    help: "Задайте код события event_code, день, компанию и язык ru, en или zh. Для переводов повторите код, день и компанию. В этот день выйдут отдельная статья и выпуск рынка труда.",
  },
  Coverage: {
    unique: "event_id language desk",
    help: "Сначала добавьте событие на листе Events. Скачайте новый шаблон Coverage и скопируйте event_id и язык из справочника. Редакция 0 готовит общую статью, 1 и 2 доступны преподавателю. Основные события уже имеют три редакции.",
  },
  Press: {
    unique: "id",
    skip: "day",
    help: "Сначала добавьте фоновую новость на листе News. Скачайте новый шаблон Press и скопируйте её id из справочника. День подставится автоматически.",
  },
  Effects: {
    unique: "story reason",
    help: "Укажите сюжет 1–45 и дополнительное изменение прибыли и средней зарплаты в KAT. Значения суммируются с исходными в день завершения проекта.",
  },
  Documents: {
    unique: "id",
    help: "Придумайте уникальный номер документа id (например, A-09). Укажите день и название на трёх языках. Для строк документа используйте DocumentValues и Rates.",
  },
  DocumentValues: {
    unique: "document ru",
    link: "document",
    fields: "ru en zh",
    help: "Выберите номер документа АВЕНТЫ, впишите название показателя на трёх языках и значение value. Эта строка дополняет отчётность.",
  },
  Rates: {
    unique: "document ru",
    link: "document",
    fields: "ru en zh",
    help: "Выберите документ и укажите тариф с единицей измерения на трёх языках. amount — целое положительное число. Новые строки справочные, расчёт сметы использует исходные семь параметров.",
  },
};
const split = (keys?: string) => keys?.split(" ") ?? [];
export function extended(s: Source): Source {
  const rule = extensions[s.name];
  return {
    ...s,
    locked: [...s.locked, "record_id", ...split(rule.link)],
    fields: [...s.fields, ...split(rule.fields)],
  };
}
export function extensionColumns(s: Source) {
  const { link, fields, skip } = extensions[s.name];
  const added = split(link);
  const baseKeys = ["Documents", "Press"].includes(s.name)
    ? ["id"]
    : s.keys.filter((k) => k !== "id");
  return [
    ...baseKeys,
    ...added,
    ...s.locked.filter(
      (k) =>
        k !== "record_id" && !added.includes(k) && !split(skip).includes(k),
    ),
    ...new Set([...s.fields, ...split(fields)]),
    ...(s.picture ? [s.picture] : []),
  ];
}
export function documents(ed: Settings["editorial"]) {
  return [
    ...Object.entries(baseCourse.Documents).map(([id, r]) => [id, r.ru.title]),
    ...extras(ed, "Documents").map((r) => [r.id, r.ru]),
  ];
}
export function extensionFactory(s: Source, rows: Fields[], revision: string) {
  const rule = extensions[s.name];
  const keys = split(rule.unique);
  const key = (r: Fields) =>
    JSON.stringify(
      keys.map((k) => (r[k] ?? "").toLowerCase().trim().replace(/\s+/g, " ")),
    );
  const seen = new Set(rows.map(key));
  const groups = new Map(
    rows.filter((r) => r.event_code).map((r) => [r.event_code, r]),
  );
  let next = rows.reduce(
    (max, r) => Math.max(max, Number(r.id) || 0),
    99999999,
  );
  const choices = new Map<string, number>();
  for (const r of rows)
    if (r.choice)
      choices.set(
        r.story + "/" + r.kind,
        Math.max(choices.get(r.story + "/" + r.kind) ?? 0, +r.choice),
      );
  return (r: Fields, number: number): Edit => {
    const bad = (m: string) => fail(s.name + " · строка " + number + " · " + m);
    for (const k of ["story", "day", "desk", "event_id"])
      if (/^0+\d+$/.test(r[k])) r[k] = String(Number(r[k]));
    if (r.language && !["ru", "en", "zh"].includes(r.language))
      bad("Язык — ru, en или zh.");
    if (s.name === "Events") {
      if (!/^[\p{L}\d_-]{1,60}$/u.test(r.event_code))
        bad(
          "Для event_code используйте буквы, цифры, дефис или подчёркивание.",
        );
      const group = groups.get(r.event_code);
      if (
        group &&
        (group.day !== r.day ||
          group.company_id !== r.company_id ||
          group.ministry_name !== r.ministry_name)
      )
        bad(
          "День, компания и министерство у переводов события должны совпадать.",
        );
      r.story = String(Math.ceil(+r.day / 4));
      r.id = group?.id ?? String(++next);
      r.labor_id = group?.labor_id ?? uuid("catalog-labor/" + r.id);
      groups.set(r.event_code, r);
    }
    if (
      s.name === "Documents" &&
      (!/^[A-Za-zА-Яа-яЁё0-9][A-Za-zА-Яа-яЁё0-9_-]{0,39}$/.test(r.id) ||
        Object.keys(baseCourse.Documents).some(
          (k) => k.toLowerCase() === r.id.toLowerCase(),
        ))
    )
      bad(
        "Выберите свободный номер документа из букв, цифр, дефисов или подчёркиваний.",
      );
    if (s.name === "Comments") {
      const topic = r.story + "/" + r.kind;
      r.choice = String((choices.get(topic) ?? 0) + 1);
      choices.set(topic, +r.choice);
    }
    if (
      ["Comments", "Effects"].includes(s.name) &&
      !/^([1-9]|[1-3][0-9]|4[0-5])$/.test(r.story)
    )
      bad("Укажите сюжет от 1 до 45.");
    if (["Debates", "Bills"].includes(s.name) && ![0, 3].includes(+r.day % 4))
      bad(
        "Протокол открывается в третий и четвёртый дни каждого четырёхдневного сюжета.",
      );
    if (s.name === "Coverage" && !/^[012]$/.test(r.desk))
      bad("Номер редакции — 0, 1 или 2.");
    const unique = key(r);
    if (seen.has(unique))
      bad("Такая запись уже есть. Проверьте " + keys.join(", ") + ".");
    seen.add(unique);
    r.record_id = uuid(["catalog-extra", s.name, revision, unique].join("/"));
    if (
      s.keys.includes("id") &&
      !["Documents", "Events", "Press"].includes(s.name)
    )
      r.id = r.record_id;
    return {
      source: s,
      number,
      row: r,
      previous: {},
      changed: Object.keys(r).filter((k) => k !== "record_id"),
      added: true,
    };
  };
}
export function validateLinks(
  changes: Edit[],
  references: string[][],
  settings: Settings,
) {
  const choices = new Map<string, Set<string>>();
  for (const [field, id] of references) {
    if (!choices.has(field)) choices.set(field, new Set());
    choices.get(field)!.add(id);
  }
  const days = new Map(
    settings.delivery?.changes
      .filter((ch) => ch.sheet === "News")
      .map((ch) => [ch.fields.id, ch.fields.day]),
  );
  for (const { source: s, row: r, number, changed } of changes) {
    const check = (key: string, field = key) => {
      if (!references.length && (s.name === "Coverage" || s.name === "Press"))
        fail(s.name + " · " + extensions[s.name].help);
      if (!choices.get(field)?.has(r[key]))
        fail(
          s.name +
            " · строка " +
            number +
            " · " +
            key +
            " · выберите значение из справочника.",
        );
    };
    if (s.name === "Press") {
      check("id");
      r.day = days.get(r.id)!;
      changed.push("day");
    }
    if (s.name === "Events") {
      check("company_id");
      check("ministry_name");
    }
    if (s.name === "Coverage") check("event_id", r.language);
    if (s.name === "Covers") check("profile_id");
    if (s.name === "Comments") {
      if (!["comments", "opinions"].includes(r.kind))
        fail(
          "Comments · строка " +
            number +
            " · укажите comments или opinions в kind.",
        );
      check("author_id", r.kind);
    }
    if (s.name === "Debates") check("politician_uuid");
    if (s.name === "Bills") check("party_uuid");
    if (["DocumentValues", "Rates"].includes(s.name)) check("document");
  }
}
