import assert from "node:assert/strict";
import {
  press,
  pressRows,
  pressFor,
  localEdition,
} from "../lib/server/press.ts";

const firstRun = press.filter((p) => p.day_number <= 10);
for (const key of ["id", "title", "content"])
  assert.equal(new Set(press.map((p) => p[key])).size, press.length);
assert.equal(firstRun.length, 40);
assert.equal(firstRun.filter((p) => p.company).length, 5);
for (let day = 1; day <= 10; day++) {
  assert.equal(firstRun.filter((p) => p.day_number === day).length, 4);
  for (const source of ["news", "coverage"]) {
    const rows = pressRows(day, source);
    assert.equal(rows.length, day * 4);
    assert(rows.every((r) => r["Учебный день"] <= day));
  }
}
for (const p of press) {
  assert(p.id > 180 && p.day_number >= 1 && p.day_number <= 180);
  assert.equal(
    new Date(p.published_at).toISOString().slice(0, 10),
    new Date(Date.UTC(2026, 0, p.day_number)).toISOString().slice(0, 10),
  );
  assert(!("coverage" in p) && !("outlet" in p) && !("desk" in p));
}
assert.equal(press.length, 720);
assert.equal(press.filter((p) => p.company).length, 90);
for (let day = 1; day <= 180; day++) {
  const issue = press.filter((p) => p.day_number === day);
  assert.equal(issue.length, 4);
  assert.equal(issue.filter((p) => p.company).length, day % 2 === 0 ? 1 : 0);
}
for (const lang of ["ru", "en", "zh"]) {
  const posts = pressFor(lang);
  assert.equal(posts.length, 720);
  assert.equal(
    new Set(posts.map((p) => p.content.replace(/\d+/g, "#"))).size,
    720,
  );

  for (const key of ["title", "content"])
    assert.equal(new Set(posts.map((p) => p[key])).size, 720);
  for (const [i, p] of posts.entries()) {
    assert.equal(p.id, press[i].id);
    assert.equal(p.language, lang);
    assert.equal(p.published_at, press[i].published_at);
    assert(!JSON.stringify(p).includes("undefined"));
    if (lang !== "ru") assert(!/[а-яё]/i.test(JSON.stringify(p)), String(p.id));
    assert.deepEqual(
      p.title.match(/\d+/g)?.sort(),
      press[i].title.match(/\d+/g)?.sort(),
      lang + " " + p.id,
    );
    for (const v of [0, 1, 25, 100]) {
      const a = localEdition(p, v),
        b = localEdition(press[i], v);
      assert(a.content.length > 0);
      assert.deepEqual(
        a.content.match(/\d+/g)?.sort(),
        b.content.match(/\d+/g)?.sort(),
        lang + " " + p.id,
      );
    }
  }
  console.log("OK", lang, posts.length);
}
