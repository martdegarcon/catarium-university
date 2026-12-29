import assert from "node:assert/strict";
import { Client } from "pg";
import { snapshot } from "../lib/server/politics-snapshot.ts";
import { speakers } from "../lib/server/profile-links.ts";
import { proceedings } from "../lib/server/proceedings.ts";
assert(process.env.DATABASE_URL);
const c = new Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
try {
  await c.query("begin read only");
  const country = await snapshot(c);
  for (const language of ["ru", "en", "zh"]) {
    const { rows } = await c.query(
      "select r.*,c.outlet,c.evidence from campus.responses r join campus.coverage c on c.event_id=r.day and c.language=r.language and c.desk=0 where r.language=$1 order by r.day desc",
      [language],
    );
    const all = proceedings(speakers(country, rows), language);
    assert.equal(all.length, 45);
    assert.equal(all.filter((r) => r.bill).length, 6);
    assert.equal(all.filter((r) => r.closing.meeting).length, 30);
    assert.equal(new Set(all.map((r) => r.closing.decision)).size, 45);
    for (const r of all) {
      assert(
        r.ministryId && r.project && r.companyId && r.company,
        "Missing reference " + r.story,
      );
      assert(r.closing.decision);
      for (const item of [r.motion, r.closing.reply]) {
        assert(
          item.partyId &&
            item.person.uuid &&
            item.evidence &&
            item.outlet &&
            item.statement,
        );
      }
      assert.notEqual(r.motion.person.uuid, r.closing.reply.person.uuid);
    }
    for (let d = 1; d <= 180; d++) {
      const now = proceedings(
        speakers(
          country,
          rows.filter((r) => r.day <= d),
        ),
        language,
      );
      const expected = all
        .filter((r) => r.motion.day <= d)
        .map((r) => (r.closing.reply.day > d ? { ...r, closing: null } : r));
      assert.deepEqual(now, expected);
    }
    console.log(
      language,
      "180 days, 45 records, 30 meetings, 15 written, 6 bills",
    );
  }
} finally {
  await c.end();
}
