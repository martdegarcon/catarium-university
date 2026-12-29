import assert from "node:assert/strict";
import { Client } from "pg";
import { snapshot } from "../lib/server/politics-snapshot.ts";
import {
  speakers,
  affiliations,
  profileLinks,
} from "../lib/server/profile-links.ts";
import { proceedings } from "../lib/server/proceedings.ts";
import { connections } from "../lib/political-graph.ts";
assert(process.env.DATABASE_URL);
const c = new Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
try {
  await c.query("begin read only");
  const country = await snapshot(c);
  const { rows } = await c.query(
    "select * from campus.responses where language='ru' order by day desc",
  );
  const records = proceedings(speakers(country, rows), "ru");
  const people = country.people.map((p) => ({
    uuid: p.uuid,
    name: p.name,
    groups: [...affiliations(p).values()],
  }));
  const data = { records, people, day: 180 };
  let total = 0;
  for (const [i, p] of people.entries()) {
    const edges = connections(data, p, "all", 1, 180);
    const groups = edges
      .filter((e) => e.shared.length)
      .map((e) => e.person.uuid)
      .sort();
    assert.deepEqual(
      groups,
      profileLinks(country, country.people[i])
        .map((e) => e.uuid)
        .sort(),
    );
    assert(!edges.some((e) => e.person.uuid === p.uuid));
    assert.equal(new Set(edges.map((e) => e.person.uuid)).size, edges.length);
    total += edges.flatMap((e) => e.events).length;
  }
  assert.equal(total, 90);
  for (const r of records) {
    const day = r.closing.reply.day,
      kind = r.closing.meeting ? "meeting" : "written";
    const [a, b] = [r.motion.person, r.closing.reply.person];
    for (const [source, target] of [
      [a, b],
      [b, a],
    ]) {
      const person = people.find((p) => p.uuid === source.uuid);
      const edges = connections(data, person, kind, day, day);
      assert.equal(edges.length, 1);
      assert.equal(edges[0].person.uuid, target.uuid);
      assert.equal(edges[0].events[0].record.story, r.story);
      assert.equal(
        connections(
          data,
          person,
          kind === "meeting" ? "written" : "meeting",
          day,
          day,
        ).length,
        0,
      );
      assert.equal(
        connections({ ...data, day: day - 1 }, person, kind, day, day).length,
        0,
      );
    }
  }
  console.log("OK", people.length, "profiles", total / 2, "events");
} finally {
  await c.end();
}
