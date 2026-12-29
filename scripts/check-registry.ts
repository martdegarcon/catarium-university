// Read-only acceptance test for a fresh, unedited university installation.
import { firstImportId } from "../lib/news-import";
import assert from "node:assert/strict";
import { db } from "../lib/server/db";
import { snapshot } from "../lib/server/politics-snapshot";
import { cabinet } from "../lib/server/personnel";
import { freeze, resolver } from "../lib/server/mixed";
import { displayResolver, exportRows } from "../lib/server/registry-export";
import { tables, type Table } from "../lib/homework-builder";

async function run() {
  const country = await snapshot(db());
  const names = Object.keys(tables) as Table[];
  const data = await freeze(names, 180, "ru");
  const original = structuredClone(data);
  const { people, history } = cabinet(country.people, {
    personnelVersion: 1,
    worldDay: 180,
  });
  for (const variant of [1, 2]) {
    const reference = resolver(country, people, data, history, variant);
    for (const lang of ["en", "zh"]) {
      const access = displayResolver(
        country,
        people,
        data,
        history,
        variant,
        lang,
      );
      for (const name of names) {
        const src = reference(name);
        const rows = exportRows(access(name), lang);
        assert.equal(rows.length, src.length);
        assert.ok(rows.length > 0, name);
        const strings = JSON.stringify(rows);
        const found = strings.match(/[а-яёА-ЯЁ]+(?:[ -][а-яёА-ЯЁ]+)*/u);
        assert(!found, [name, lang, found?.[0]].join(" "));
        for (const [i, row] of rows.entries()) {
          const values = Object.values(row);
          const inputs = Object.values(src[i]);
          assert.equal(values.length, inputs.length, name + " columns");
          inputs.forEach((v, k) => {
            if (
              typeof v === "number" ||
              v === null ||
              v === undefined ||
              (typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v))
            )
              assert.equal(values[k], v, name + " changed");
            if (Array.isArray(v))
              assert.equal((values[k] as string[]).length, v.length);
          });
        }
      }
      const imported = {
        "ID новости": firstImportId,
        Текст: "Да",
        Автор: "Компания",
        Категория: "Политика",
        Заголовок: "День",
      };
      assert.deepEqual(
        Object.values(exportRows([imported], lang)[0]),
        Object.values(imported),
      );
      const authored = "Автор написал этот текст сам.";
      assert.equal(
        Object.values(exportRows([{ Текст: authored }], lang)[0])[0],
        authored,
      );
    }
  }
  assert.deepEqual(data, original);
  console.log(
    "Registry OK:",
    names.length,
    "tables, 180 days, en/zh, both variants. Numeric facts, identifiers and source snapshots preserved.",
  );
}
run().finally(() => db().end());
