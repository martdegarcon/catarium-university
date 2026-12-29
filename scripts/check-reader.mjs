import assert from "node:assert/strict";
import { publicationSearch } from "../components/features/news/search.ts";
import { localReaction } from "../lib/server/local-reactions.ts";
const item = {
  title: "Архив устной истории",
  content: "Встреча с моряками. Ждём гостей.",
  author: "Мира Соль",
  outlet: "Голос провинций",
  tags: ["кинопроизводство"],
  bulletin: "Назначение министра",
};
for (const q of [
  "устная история",
  "УСТНОЙ ИСТОРИИ",
  "моряк",
  "ждем",
  "Мира Соль",
  "",
])
  assert(publicationSearch(q)(item), q);
for (const q of [
  "Голос провинций",
  "кинопроизводство",
  "история устная",
  "архив истории",
  "министр",
  "матрос",
  "история встреча",
  "кино",
])
  assert(!publicationSearch(q)(item), q);
assert(publicationSearch("vacancies")({ ...item, title: "A new vacancy" }));
assert(publicationSearch("口述历史")({ ...item, title: "口述历史档案" }));
for (let lang = 0; lang < 3; lang++) {
  const reports = new Set();
  for (let day = 1; day <= 180; day++) {
    const text = localReaction(day, lang);
    assert.equal(Boolean(text), day % 4 === 0);
    if (text) reports.add(text);
  }
  assert.equal(reports.size, 45);
}
console.log("OK reader search and 45 local reactions in three languages");
