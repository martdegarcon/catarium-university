// Node 24. Run against an installed local country with the application role.
import { Client } from "pg";
import assert from "node:assert/strict";
import { snapshot } from "../lib/server/politics-snapshot.ts";
import { profileLinks, speakers } from "../lib/server/profile-links.ts";
assert(process.env.DATABASE_URL);
const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query("begin read only");
  const country = await snapshot(client);
  assert.equal(country.people.length, 361);
  const graph = new Map(
    country.people.map((p) => [p.uuid, profileLinks(country, p)]),
  );
  let edges = 0;
  for (const [id, links] of graph) {
    assert.equal(new Set(links.map((p) => p.uuid)).size, links.length);
    for (const p of links) {
      assert.notEqual(p.uuid, id);
      assert(p.shared.length);
      assert(
        !p.shared.some((e) =>
          ["Зарубежный вуз", "Вуз не указан"].includes(e.name),
        ),
      );
      assert.deepEqual(
        graph
          .get(p.uuid)
          .find((q) => q.uuid === id)
          ?.shared.map((e) => e.id)
          .sort(),
        p.shared.map((e) => e.id).sort(),
      );
      edges++;
    }
  }
  assert(edges > 0);
  const { rows } = await client.query(
    "select * from campus.responses order by day desc",
  );
  let baseline;
  for (const language of ["ru", "en", "zh"]) {
    const data = rows.filter((r) => r.language === language);
    const full = speakers(country, data);
    assert.equal(full.length, 90);
    const ids = full.map((r) => r.speaker.uuid);
    baseline ??= ids;
    assert.deepEqual(ids, baseline);
    for (const r of full) {
      const p = country.people.find((p) => p.uuid === r.speaker.uuid);
      assert(
        p.parties.some(
          (m) => m.is_active && m.political_party_uuid === r.partyId,
        ),
      );
      assert(r.peer && r.peer.uuid !== r.speaker.uuid);
      const [atDay] = speakers(
        country,
        data.filter((e) => e.day <= r.day),
      );
      assert.deepEqual(atDay.speaker, r.speaker);
      assert.equal(atDay.peer?.day, r.day % 4 === 0 ? r.day - 1 : undefined);
    }
  }
  console.log({
    profiles: graph.size,
    pairs: edges / 2,
    statements: baseline.length,
    languages: 3,
  });
} finally {
  await client.end();
}
