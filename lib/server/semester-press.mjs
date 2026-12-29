import { allowance } from "./variant-limits.mjs";
import { catalog } from "./company-catalog.mjs";
import { createHash } from "node:crypto";

import {
  local,
  coast,
  notes,
  scene,
  shore,
  logs,
  milestones,
} from "./dispatches.mjs";
const series = `Технологии|ИТ
Общество|Спорт
Культура|Фотография
Общество|Экология
Культура|Музыка
Технологии|Наука
Экономика|Малый бизнес
Общество|Образование
Культура|Кино
Общество|Туризм
Технологии|Мастерские
Культура|Книги
Общество|Здоровье
Экономика|Торговля
Общество|Транспорт
Культура|Наследие
Технологии|Связь`
  .split("\n")
  .map((x) => x.split("|"));
const topics =
  "Экология|Транспорт|Экономика|Транспорт|Общество|Технологии|Туризм|Экология|Технологии|Экономика|Экология|Экология|Образование|Здравоохранение|Транспорт|Экология|Экономика|Культура|Технологии|Культура|Здравоохранение|Культура|Транспорт|Экология|Технологии|Экономика|Транспорт|Экономика|Здравоохранение|Здравоохранение|Технологии|Культура|Экология|Общество|Экономика|Технологии|Экология|Культура|Здравоохранение|Транспорт|Общество|Экология|Культура".split(
    "|",
  );
const topicCategory = (t) =>
  ["Культура", "Технологии", "Экономика"].includes(t) ? t : "Общество";
const figures = new Map();
function quantity(n, noun) {
  const forms =
    noun === "записей"
      ? ["запись", "записи", "записей"]
      : ["человек", "человека", "человек"];
  return (
    n +
    " " +
    forms[
      n % 100 >= 11 && n % 100 <= 14
        ? 2
        : n % 10 === 1
          ? 0
          : n % 10 >= 2 && n % 10 <= 4
            ? 1
            : 2
    ]
  );
}

// Inflect the complete sentence when a personal count crosses e.g. 20 → 21.
function countedLine(pattern, base, noun) {
  const singular = base % 10 === 1 && base % 100 !== 11;
  const phrase = quantity(base, noun);
  if (!singular || noun === "записей") return pattern.replace("#", phrase);
  const verbs = {
    участвуют: "участвует",
    зарегистрированы: "зарегистрирован",
    ведут: "ведёт",
    следят: "следит",
    читают: "читает",
    пришли: "пришёл",
    вошли: "вошёл",
    вышли: "вышел",
  };
  return pattern.replace(/([а-яё]+)( внимание)? #$/u, (_, word, rest = "") => {
    const verb = Object.hasOwn(verbs, word)
      ? verbs[word]
      : word.replace(/лись$/u, "лся").replace(/ли$/u, "л");
    return verb + rest + " " + phrase;
  });
}

export function varyCount(id, text, variant, k = 0) {
  const fact = figures.get(id);
  if (!variant || !fact) return text;
  const { base, noun, pattern } = fact;
  const room = allowance(base);
  if (!room) return text;
  const draw = createHash("sha256")
    .update("press-count-v1/" + id + "/" + variant)
    .digest()
    .readUInt32BE(0);
  const value =
    base + (draw % 2 ? 1 : -1) * (1 + (Math.floor(draw / 2) % room));
  if (k) return text.replace(String(base), String(value));
  const line = countedLine(pattern, base, noun);
  // Old frozen assignments retain their original wording.
  return text.includes(line)
    ? text.replace(line, countedLine(pattern, value, noun))
    : text.replace(quantity(base, noun), quantity(value, noun));
}
function dispatch(id, day, k, index) {
  const regional = index === undefined;
  const phase = regional ? (day - 1) % 4 : Math.floor(index / 85);
  const beat = regional ? Math.ceil(day / 4) - 3 : index % 17;
  const arc = regional ? beat : beat * 5 + Math.floor((index % 85) / 17);
  const [subject, ...items] = (regional ? coast : local)[arc * 3 + k];
  const [category, topic] = regional
    ? [topicCategory(topics[beat]), topics[beat]]
    : series[beat];
  const base = regional
    ? 43 + (((beat + 3) * 17 + phase * 37) % 183)
    : 46 + ((index * 73) % 271);
  const noun = regional ? "записей" : "чел.";
  const pattern = regional ? logs[beat][0] : notes[beat * 3][phase];
  if (!regional || phase !== 2) figures.set(id, { base, noun, pattern });
  const sentence = !k
    ? countedLine(pattern, base, noun)
    : (regional ? logs[beat][k] : notes[beat * 3 + k][phase]).replace(
        "#",
        String(base),
      );
  const stop = k === 2 ? "。" : ". ";
  const current = items[phase];
  const previous = phase ? items[phase - 1] : null;
  const detail = (regional ? shore : scene)[arc][k];
  // Keep every dispatch readable out of order. Only earlier facts may give context.
  const lines =
    regional && phase === 2
      ? [items[0], previous, detail]
      : phase === 0
        ? [detail, sentence]
        : phase === 1
          ? [previous, sentence]
          : phase === 2
            ? [detail, previous, sentence]
            : phase === 3
              ? [items[0], previous, sentence]
              : [previous, detail, sentence];
  const title =
    phase === 0 && current.length > 32 ? current : subject + " — " + current;
  return [
    category,
    topic,
    k === 2 ? subject + "｜" + current : title,
    lines.join(stop).trim() + stop.trim(),
  ];
}
function project(day, k) {
  const story = Math.ceil(day / 4),
    row = catalog[(story - 1) % 25];
  const company = row[k ? 1 : 0],
    name = row[story > 25 ? 10 : 9].split("/")[k];
  const open = day % 4 === 2;
  const facts = milestones[story - 3];
  const headline = facts[open ? 0 : 2][k].replace(/[.。]$/, "");
  const description = facts[open ? 1 : 3][k];
  const deadline = [
    "Заявки принимают до конца " + (day + 1) + "-го учебного дня.",
    "Applications close at the end of study day " + (day + 1) + ".",
    "申请截至第" + (day + 1) + "个教学日。",
  ][k];
  return [
    open ? "Экономика" : "Политика",
    open ? "Работа" : "Инициативы",
    name + (k === 2 ? "｜" : " · ") + headline,
    company +
      " · " +
      name +
      "\n\n" +
      description +
      (open ? (k === 2 ? "" : " ") + deadline : ""),
    company,
  ];
}

export function semesterCopy(k = 0) {
  const result = [];
  let index = 0;
  for (let day = 11; day <= 180; day++) {
    const offset = (day * 7 + Math.floor(day / 4)) % 4;
    for (let slot = 0; slot < 4; slot++) {
      const id = 1001 + (day - 1) * 4 + slot;
      const kind = (slot + offset) % 4;
      const value =
        kind === 0
          ? dispatch(id, day, k)
          : kind === 1 && day % 2 === 0
            ? project(day, k)
            : dispatch(id, day, k, index++);
      result.push([id, day, (day + slot) % 3, ...value]);
    }
  }
  return result;
}
