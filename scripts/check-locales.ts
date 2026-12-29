import { registryLabel, localizedRegistry } from "../lib/registry-label";
import people from "../lib/registry-people.json";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bank, legacyProperty, type Spec } from "../lib/server/tasks";
import { introCases } from "../lib/server/intro";
import { exerciseText } from "../lib/server/exercise-text";
import { cases, localizedCase } from "../lib/server/homework-catalog";
import { aventaSpec } from "../lib/server/aventa-task";
import {
  researchHints,
  researchHint,
  activeOps,
  tables,
  comparisons,
  arithmetic,
} from "../lib/homework-builder";
import { courseLabel } from "../lib/course-labels";

function dictionary(locale: string) {
  const entries = new Map<string, string>();
  function visit(value: unknown, path: string) {
    if (typeof value === "string") {
      assert(value.trim(), path);
      entries.set(path, value);
    } else if (typeof value === "number") {
      entries.set(path, String(value));
    } else {
      assert(value && typeof value === "object", path);
      for (const [key, item] of Object.entries(value))
        visit(item, path + "." + key);
    }
  }
  visit(
    JSON.parse(
      readFileSync("app/[lang]/dictionaries/" + locale + ".json", "utf8"),
    ),
    "",
  );
  return entries;
}

const main = dictionary("ru");
const exercises = [...bank, ...introCases, legacyProperty];
for (const locale of ["en", "zh"]) {
  const labels = Object.keys(people).map((name) => registryLabel(name, locale));
  assert.equal(new Set(labels).size, 361);
  const universities = JSON.parse(
    readFileSync("db/catarium/source.json", "utf8"),
  ).universities.map(([name]: [string]) => registryLabel(name, locale));
  assert.equal(new Set(universities).size, 38);
  assert(!/[А-Яа-яЁё]/.test(JSON.stringify([labels, universities])));
  const custom = {
    login: "Иван",
    comment: "Мой текст",
    name: "Имя пользователя",
  };
  assert.deepEqual(localizedRegistry(custom, locale), custom);
  const translations = dictionary(locale);
  assert.deepEqual([...translations.keys()].sort(), [...main.keys()].sort());
  for (const [key, text] of translations)
    assert(!/[А-Яа-яЁё]/.test(text), locale + key);
  for (const { spec } of exercises) {
    const snapshot = structuredClone(spec);
    const translated = exerciseText(spec, locale);
    assert(
      !/[А-Яа-яЁё]/.test(
        [
          translated.title,
          translated.prompt,
          ...translated.fields.map((f) => f.label),
        ].join(" "),
      ),
      spec.id,
    );
    assert.notEqual(translated.title, spec.title, spec.id);
    assert.notEqual(translated.prompt, spec.prompt, spec.id);
    assert.deepEqual(
      {
        ...translated,
        title: spec.title,
        prompt: spec.prompt,
        fields: translated.fields.map((field, i) => ({
          ...field,
          label: spec.fields[i].label,
        })),
      },
      snapshot,
    );
    for (const [i, f] of translated.fields.entries())
      assert.notEqual(f.label, spec.fields[i].label, spec.id + " " + f.label);
    assert.deepEqual(spec, snapshot);
    assert.strictEqual(exerciseText(spec, "ru"), spec);
  }
  for (const key of Object.keys(
    researchHints,
  ) as (keyof typeof researchHints)[]) {
    assert.equal(researchHint(key, "ru"), researchHints[key]);
    assert(!/[А-Яа-яЁё]/.test(researchHint(key, locale)));
  }
  for (const message of [
    "Войдите снова",
    "Установлена остановка после дня 35. Снимите её в управлении событиями.",
    "Проверьте заполнение полей",
    "Такая группа уже есть в этом семестре",
  ]) {
    assert(!/[А-Яа-яЁё]/.test(courseLabel(message, locale)));
    assert.equal(courseLabel(message, "ru"), message);
  }
  const own: Spec = { ...bank[0].spec, id: "teacher-example" };
  assert.strictEqual(exerciseText(own, locale), own);
  for (const item of cases)
    assert.equal(
      localizedCase(item.id, locale).title,
      item.title[locale === "en" ? 1 : 2],
    );
  assert.notEqual(aventaSpec(locale).title, aventaSpec("ru").title);
  for (const label of Object.values({
    ...tables,
    ...activeOps,
    ...comparisons,
    ...arithmetic,
  })) {
    if (/[А-Яа-яЁё]/.test(label))
      assert.notEqual(courseLabel(label, locale), label, label);
  }
}
console.log(
  "Locales OK",
  main.size,
  "dictionary entries,",
  exercises.length,
  "calculation templates incl. legacy,",
  cases.length + 1,
  "reports, ru/en/zh",
);
