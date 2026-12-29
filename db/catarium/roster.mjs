import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url)));
export const { people, parties, ministries, universities } =
  read("source.json");
export const subjects = [
  "Технические",
  "Экономические",
  "Социологические",
  "Юридические",
  "Физико-математические",
  "Психологические",
];
export const property = [
  "Квартира",
  "Земельный участок",
  "Жилой дом",
  "Легковой автомобиль",
  "Иные транспортные средства",
];
const digest = (s) => createHash("sha256").update(s).digest("hex");
const id = (s) =>
  digest("catarium-361/" + s)
    .slice(0, 32)
    .replace(/(.{8})(....).(...).(...)(............)/, "$1-$2-5$3-a$4-$5");
const order = (a, key) =>
  [...a].sort((x, y) =>
    digest(key + x.index).localeCompare(digest(key + y.index)),
  );
export function build() {
  const db = {};
  const add = (table, row) => {
    const list = (db[table] ??= []);
    const record = { uuid: id(table + ":" + list.length), ...row };
    list.push(record);
    return record.uuid;
  };
  const dict = (table, names) => names.map((name) => add(table, { name }));
  const gender = dict("dataset_gender", ["Женский", "Мужской"]),
    region = dict("dataset_province", ["Риум", "Катарий"]);
  const unis = [
    ...universities.map(([name]) =>
      add("dataset_university", {
        name: name === "Зарубежный" ? "Зарубежный вуз" : name,
        is_foreign: name === "Зарубежный",
      }),
    ),
    add("dataset_university", { name: "Вуз не указан", is_foreign: null }),
  ];
  const party = parties.map(([name, numbers]) =>
    add("political_party", { name, numbers, reveal_day: 1 }),
  );
  const ministry = ministries.map(([name, numbers], i) =>
    add("ministry", {
      name,
      numbers,
      reveal_day: 1,
      description:
        i === 5
          ? "В ведении министерства также промышленность, торговля и транспорт."
          : null,
    }),
  );
  const [member] = dict("political_party_position", ["Член партии"]);
  const [minister, staff] = dict("ministry_position", ["Министр", "Сотрудник"]);
  const [regent, govMinister] = dict("government_position", [
    "Капитан-регент",
    "Министр",
  ]);
  const list = read("allocation.json").map(({ flags, ...p }, index) => {
    const has = (n) => flags.includes(n);
    const band = [10, 11, 12, 13].findIndex(has);
    const age =
      [25, 31, 40, 50][band] +
      (parseInt(digest("age" + index).slice(0, 6), 16) % [6, 9, 10, 16][band]);
    return { ...p, index, has, age, male: +has(2) };
  });
  // Named characters first. The rest use edited names mapped to workbook row numbers.
  const named = [
    [11, 35, 0],
    [10, 41, 3],
    [3, 58],
    [13, 55],
    [30, 43],
    [34, 40],
    [21, 43],
    [2, 32],
  ];
  const bind = (p, [line, original, name]) =>
    Object.assign(p, { line, original, name });
  for (const [line, age, partyIndex] of named) {
    const entry = people.find((x) => x[0] === line);
    const p = list
      .filter(
        (q) =>
          !q.line &&
          q.male === entry[3] &&
          (partyIndex == null || q.party === partyIndex),
      )
      .sort((a, b) => Math.abs(a.age - age) - Math.abs(b.age - age))[0];
    bind(p, entry);
    p.photo = (p.male ? "m" : "f") + "-" + line + ".jpg";
  }
  for (const male of [0, 1]) {
    const names = people.filter(
      (x) => x[3] === male && !named.some(([line]) => line === x[0]),
    );
    const pending = order(
      list.filter((p) => p.male === male && !p.line),
      "name",
    );
    pending.forEach((p, i) => bind(p, names[i]));
    const prefix = male ? "m" : "f";
    const photos = Array.from({ length: pending.length }, (_, i) => ({
      name: prefix + (i < 100 ? "2-" + i : "1-" + (i - 100)) + ".webp",
      age: i < 100 ? 30 + (i % 15) : 25 + (i - 100) * 0.46,
    }));
    photos.sort((a, b) => a.age - b.age);
    pending
      .sort((a, b) => a.age - b.age)
      .forEach((p, i) => (p.photo = photos[i].name));
  }
  for (const p of list) {
    const { index, has, male } = p;
    const month = 1 + (index % 11),
      day = 1 + ((index * 13) % 28);
    const birthday = [
      2026 - p.age,
      String(month).padStart(2, "0"),
      String(day).padStart(2, "0"),
    ].join("-");
    const fields = subjects.filter((_, i) => has(16 + i));
    p.uuid = add("politician", {
      uuid: id("person/" + p.line),
      name: p.name,
      source_name: p.original,
      source_row: p.line,
      avatar_path: "/portraits/" + p.photo,
      birthday,
      gender_uuid: gender[male],
      province_uuid: region[+has(8)],
      military_service: has(9),
      is_married: has(3),
      children: [7, 4, 5, 6].findIndex(has),
      degree_field: fields[0] ?? null,
      property_types: property.filter((_, i) => has(22 + i)),
    });
    add("political_party_member", {
      politician_uuid: p.uuid,
      political_party_uuid: party[p.party],
      position_uuid: member,
      reveal_day: 1,
    });
    if ([10, 11].includes(p.line))
      add("government", {
        politician_uuid: p.uuid,
        position_uuid: regent,
        reveal_day: 1,
      });
  }
  const appointed = new Set();
  for (const [i, m] of ministry.entries()) {
    const group = order(
      list.filter((p) => p.ministries.includes(i)),
      "minister" + i,
    );
    const head = group.find(
      (p) =>
        !appointed.has(p.uuid) &&
        p.ministries.length === 1 &&
        p.age >= 35 &&
        ![10, 11].includes(p.line),
    );
    appointed.add(head.uuid);
    add("government", {
      politician_uuid: head.uuid,
      position_uuid: govMinister,
      reveal_day: 1,
    });
    for (const p of group)
      add("ministry_member", {
        politician_uuid: p.uuid,
        ministry_uuid: m,
        position_uuid: p === head ? minister : staff,
        reveal_day: 1,
      });
  }
  for (let i = 0; i < 5; i++)
    for (const seq of [1, 2]) {
      const group = order(
        list.filter((p) => p.party === i && (seq === 1 || p.has(14))),
        "edu" + seq,
      );
      const degrees = universities.flatMap((r, j) =>
        Array(r[i + 1 + 5 * (seq - 1)]).fill(unis[j]),
      );
      assert(degrees.length <= group.length);
      group.forEach((p, k) =>
        add("politician_education", {
          politician_uuid: p.uuid,
          university_uuid: degrees[k] ?? unis.at(-1),
          sequence_number: seq,
          education_level: seq === 1 ? "Первое высшее" : "Второе высшее",
        }),
      );
    }
  for (const key of ["name", "source_row", "avatar_path", "uuid"])
    assert.equal(new Set(db.politician.map((p) => p[key])).size, 361, key);
  const hashes = db.politician.map((p) =>
    digest(
      readFileSync(new URL("../../public" + p.avatar_path, import.meta.url)),
    ),
  );
  assert.equal(new Set(hashes).size, 361);
  return db;
}
