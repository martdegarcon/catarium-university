import { Client } from "pg";
import { gzipSync } from "node:zlib";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const c = new Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
try {
  await c.query("begin isolation level repeatable read read only");
  const data = {};
  for (const name of ["companies", "vacancies", "news", "labor_market_news"]) {
    const {
      rows: [{ list }],
    } = await c.query(
      "select json_agg(t order by id,created_at) list from public." +
        name +
        " t",
    );
    assert(list?.length);
    for (const row of list)
      for (const key of ["image_url", "logo_url"])
        if (row[key] && !/^\/(?!\/)/.test(row[key])) row[key] = null;
    data[name] = list;
    console.log(name, list.length);
  }
  writeFileSync("deploy/teaching.json.gz", gzipSync(JSON.stringify(data)));
} finally {
  await c.end();
}
