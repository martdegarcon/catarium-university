import { registryLabel } from "../registry-label";
import { firstImportId } from "../news-import";
import copy from "./registry-copy.json";
import { pressFor } from "./press";
import { resolver, type Datasets } from "./mixed";
import type { Row } from "./builder-data";

const originals: Record<string, readonly string[]> = copy;
function label(s: string, lang: string) {
  return Object.hasOwn(originals, s)
    ? originals[s][lang === "en" ? 0 : 1]
    : registryLabel(s, lang);
}

// Only render the bundled course text, with the same edition, variant and day.
// Do not replace lecturer edits by newer articles or rescore translated text.
export function displayResolver(
  ...[country, people, data, history, variant, lang = "ru"]: Parameters<
    typeof resolver
  >
) {
  const source = resolver(country, people, data, history, variant);
  if ((lang !== "en" && lang !== "zh") || !data.coverage) return source;
  const sourcePress = new Map(
    pressFor("ru", data.crises).map((p) => [p.id, p]),
  );
  const translated = new Map(pressFor(lang, data.crises).map((p) => [p.id, p]));
  const view: Datasets = {
    ...data,
    coverage: data.coverage.map((r) => {
      const id = Number(r["ID новости"]);
      const ru = sourcePress.get(id),
        other = translated.get(id);
      return {
        ...r,
        Заголовок:
          ru && other && ru.title === r.Заголовок
            ? other.title
            : label(String(r.Заголовок), lang),
        Текст:
          ru && other && ru.content === r.Текст
            ? other.content
            : label(String(r.Текст), lang),
      };
    }),
  };
  if (data.research)
    view.research = {
      ...data.research,
      publications: data.research.publications.map((p) => ({
        ...p,
        statement: label(p.statement, lang),
      })),
    };
  if (data.storiesV1)
    view.storiesV1 = {
      ...data.storiesV1,
      jobs: data.storiesV1.jobs.map((j) => ({
        ...j,
        title: label(j.title, lang),
      })),
    };
  const render = resolver(country, people, view, history, variant, lang);
  return (name: Parameters<typeof source>[0]) => {
    const original = source(name);
    if (name !== "coverage") return original;
    const rendered = render(name);
    return original.map((row, i) => ({
      ...row,
      Заголовок: rendered[i].Заголовок,
      Текст: rendered[i].Текст,
    }));
  };
}

export function exportRows(rows: Row[], lang: string) {
  if (lang !== "en" && lang !== "zh") return rows;
  const text = (value: string) => label(value, lang);
  const authored = new Set(["Автор", "Категория", "Текст", "Заголовок"]);
  const headers = new Map<string, string>();
  const used = new Set<string>();
  return rows.map((row) => {
    const result: Row = {};
    const imported = Number(row["ID новости"]) >= firstImportId;
    for (const [key, value] of Object.entries(row)) {
      let title = headers.get(key);
      if (!title) {
        const base = text(key);
        title = base;
        let count = 1;
        while (used.has(title)) title = base + " (" + ++count + ")";
        headers.set(key, title);
        used.add(title);
      }
      result[title] =
        imported && authored.has(key)
          ? value
          : typeof value === "string"
            ? text(value)
            : Array.isArray(value)
              ? value.map(text)
              : value;
    }
    return result;
  });
}
