import type { PoolClient } from "pg";
import { archiveLegacyWork, refreshReleasedWork } from "./homework-release";
import { today } from "./study";
import { snapshot } from "./politics-snapshot";
import { generator } from "./variants.mjs";
import { checksum } from "./release-data";

export async function lockActiveTerms(c: PoolClient) {
  const terms = await c.query(
    `select id,snapshot from study_terms where ends>=${today} order by id`,
  );
  const active = [];
  for (const term of terms.rows) {
    const groups = await c.query(
      "select id from study_groups where term=$1 order by id for update",
      [term.id],
    );
    for (const group of groups.rows) await archiveLegacyWork(c, group.id);
    active.push({ term, groups });
  }
  return active;
}
export async function refreshCurrentGroups(
  c: PoolClient,
  active: Awaited<ReturnType<typeof lockActiveTerms>>,
) {
  const country = await snapshot(c);
  for (const { term, groups } of active) {
    if (checksum(term.snapshot) !== checksum(country)) {
      const students = await c.query(
        "select id from study_assignments where term=$1 order by variant_no for update",
        [term.id],
      );
      const pool = generator(country.people);
      const signatures = new Set<string>(),
        parties = new Set<string>();
      // Move old unique signatures aside before replacing them within this transaction.
      await c.query(
        "update study_assignments set signature='refresh/'||id::text where term=$1",
        [term.id],
      );
      for (const student of students.rows) {
        const variant = pool.next(student.id, signatures, parties);
        signatures.add(variant.signature);
        parties.add(pool.partySignature(variant.changes));
        await c.query(
          "update study_assignments set signature=$2,changes=$3 where id=$1",
          [student.id, variant.signature, JSON.stringify(variant.changes)],
        );
      }
      await c.query("update study_terms set snapshot=$2 where id=$1", [
        term.id,
        country,
      ]);
    }
    for (const group of groups.rows) await refreshReleasedWork(c, group.id);
  }
}
