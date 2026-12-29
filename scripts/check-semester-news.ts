import { registryLabel } from "../lib/registry-label";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { snapshot } from "../lib/server/politics-snapshot";
import { generator } from "../lib/server/variants.mjs";
import { variantPeople } from "../lib/server/tasks";
import { freeze, resolver } from "../lib/server/mixed";
import { press, pressFor, localEdition } from "../lib/server/press";
import { pressFacts } from "../lib/server/press-facts";
import { db } from "../lib/server/db";
async function test() {
  const country = await snapshot(db());
  const dataset = await freeze(["coverage", "storyLinks", "news"], 180);
  const translations = await Promise.all(
    ["en", "zh"].map(async (lang) => ({
      lang,
      posts: pressFor(lang).filter((p) => p.company && p.id > 1040),
      source: await freeze(["storyLinks"], 180, lang),
    })),
  );
  const gen = generator(country.people),
    seen = new Set<string>(),
    digests = new Set<string>();
  const before = JSON.stringify(dataset);
  for (let v = 1; v <= 100; v++) {
    const a = gen.next("semester-news/" + v, seen);
    seen.add(a.signature);
    const people = variantPeople(country, a.changes);
    const get = resolver(country, people, dataset, [], v);
    const articles = get("coverage");
    const stories = get("storyLinks");
    assert.equal(stories.length, 45);
    assert.equal(articles.length, 900);
    assert.equal(get("news").length, 900);
    const byId = new Map(articles.map((r) => [Number(r["ID новости"]), r]));
    const details = pressFacts({ ...country, people }, v, dataset);
    const legacy = pressFacts({ ...country, people }, v, dataset, "ru", true);
    const history =
      v === 1
        ? resolver(
            country,
            people,
            { ...dataset, editorialVersion: undefined },
            [],
            v,
          )("coverage")
        : null;
    const hash = createHash("sha256");
    for (const p of press) {
      const live = localEdition(p, v, details);
      const record = byId.get(p.id)!;
      assert.equal(record.Текст, live.content);
      assert.equal(record.Заголовок, live.title);
      assert.equal(record["Длина текста"], Array.from(live.content).length);
      hash.update(live.content);
      if (!p.company || p.id <= 1040) continue;
      const r = stories[Math.ceil(p.day_number / 4) - 1];
      assert.equal(r.Компания, p.company);
      assert(p.title.includes(String(r.Проект)));
      const original = localEdition(p, v, legacy);
      if (history)
        assert.equal(
          history.find((x) => x["ID новости"] === p.id)?.Текст,
          original.content,
        );
      assert(!/\d+–\d+ KAT/.test(live.content));
      if (p.day_number % 4 === 2) {
        assert(
          original.content.includes(
            r["Зарплата от"] + "–" + r["Зарплата до"] + " KAT",
          ),
        );
        assert.equal(r["День открытия"], p.day_number);
        assert(
          live.content.includes(
            String(r["Вакансия из новости"]).split(" · ")[0],
          ),
        );
        assert(!live.content.includes(String(r.Инициатор)));
      } else {
        for (const field of [
          "Инициатор",
          "Ответил",
          "Партия",
          "Заявление",
          "Ответ",
        ])
          assert(original.content.includes(String(r[field])));
        assert(
          live.content.includes(String(r.Ответил)) &&
            live.content.includes(String(r.Ответ)),
        );
        assert(!live.content.includes(String(r.Инициатор)));
      }
    }
    for (const { lang, posts, source } of translations) {
      const translated = pressFacts({ ...country, people }, v, source, lang);
      for (const post of posts) {
        const text = localEdition(post, v, translated).content;
        const record = stories[Math.ceil(post.day_number / 4) - 1];
        assert(!/\d+–\d+ KAT/.test(text));
        if (post.day_number % 4 === 2) {
          const vacancy = source.storiesV1!.jobs.find(
            (j) => j.id === record["ID вакансии"],
          )!;
          assert(text.includes(vacancy.title.split(" · ")[0]));
        } else {
          assert(text.includes(registryLabel(String(record.Ответил), lang)));
          assert(!text.includes(registryLabel(String(record.Инициатор), lang)));
        }
      }
    }
    digests.add(hash.digest("hex"));
  }
  assert.equal(digests.size, 100);
  assert.equal(JSON.stringify(dataset), before);
  console.log(
    "OK · 100 variants × 180 days, 900 stories, press, speeches, offers",
  );
}
test().finally(() => db().end());
