import { allowance, withinLimit } from "./variant-limits.mjs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
export const familyCounts = (list) => {
  const married = list.filter((p) => p.is_married);
  const parents = list.filter((p) => p.children > 0);
  const men = list.filter((p) => p.gender === "Мужской");
  const total = (group) => group.reduce((n, p) => n + p.children, 0);
  return {
    married: married.length,
    single: list.length - married.length,
    parents: parents.length,
    withoutChildren: list.length - parents.length,
    children: total(list),
    marriedMen: men.filter((p) => p.is_married).length,
    marriedWomen: married.filter((p) => p.gender === "Женский").length,
    childrenOfMen: total(men),
    childrenOfWomen: total(list.filter((p) => p.gender === "Женский")),
    childrenOfMarried: total(married),
  };
};

export function generator(rows) {
  assert(rows.length >= 361);
  assert.equal(new Set(rows.map((p) => p.uuid)).size, rows.length);
  assert(
    rows.every(
      (p) =>
        typeof p.is_married === "boolean" &&
        Number.isInteger(p.children) &&
        p.children >= 0 &&
        p.cohort != null,
    ),
  );

  const base = familyCounts(rows);
  const family = (p) =>
    JSON.stringify([p.gender, p.cohort, p.is_married, p.children]);
  const observed = new Set(rows.map(family));
  const options = rows.map((p) =>
    [
      { ...p, is_married: !p.is_married },
      { ...p, children: p.children + 1 },
      { ...p, children: p.children - 1 },
    ].filter((next) => observed.has(family(next))),
  );
  // The containing profile supplies politician_uuid for all nested records.
  const blocks = [
    [
      "name",
      "source_name",
      "source_row",
      "avatar_path",
      "gender_uuid",
      "gender",
      "birthday",
      "military_service",
    ],
    ["province_uuid"],
    ["education", "degree_field"],
    ["property_types"],
    ["parties", "ministries", "government"],
  ];
  const contents = (p, fields) => JSON.stringify(fields.map((k) => p[k]));
  const inventory = (list, fields) =>
    list.map((p) => contents(p, fields)).sort();
  const originals = blocks.map((fields) => inventory(rows, fields));

  function mixProfiles(variant, changed) {
    const indices = [...changed];
    for (const fields of blocks) {
      const pairs = indices.flatMap((a, i) =>
        indices.slice(i + 1).map((b) => [a, b]),
      );
      for (const [a, b] of pairs) {
        const left = variant[a],
          right = variant[b];
        if (fields[0] !== "province_uuid" && left.cohort !== right.cohort)
          continue;
        if (contents(left, fields) === contents(right, fields)) continue;
        if (fields.includes("gender") && left.gender === right.gender) continue;
        const x = { ...left },
          y = { ...right };
        for (const k of fields) [x[k], y[k]] = [right[k], left[k]];
        if (!observed.has(family(x)) || !observed.has(family(y))) continue;
        variant[a] = x;
        variant[b] = y;
        break;
      }
    }
  }
  // Only transfer ordinary members already in the changed set. The family
  // signature and the total number of edited profiles therefore stay fixed.
  const parties = new Map();
  for (const p of rows)
    for (const link of p.parties) {
      if (!link.is_active || !link.political_party) continue;
      const id = link.political_party_uuid;
      const group = parties.get(id) ?? {
        id,
        org: link.political_party,
        size: 0,
      };
      group.size++;
      parties.set(id, group);
    }
  const origin = new Map(
    rows.map((p) => [
      p.uuid,
      p.parties.find((m) => m.is_active)?.political_party_uuid,
    ]),
  );
  function partySignature(changes) {
    const diff = new Map([...parties.keys()].map((id) => [id, 0]));
    for (const p of changes) {
      const from = origin.get(p.uuid),
        to = p.parties?.find((m) => m.is_active)?.political_party_uuid;
      if (from === to) continue;
      if (diff.has(from)) diff.set(from, diff.get(from) - 1);
      if (diff.has(to)) diff.set(to, diff.get(to) + 1);
    }
    return JSON.stringify([...diff].sort().map(([, delta]) => delta));
  }
  function distribute(list, changed, bytes) {
    const groups = [...parties.values()];
    if (groups.length < 2) return;
    const delta = new Map(groups.map((g) => [g.id, 0]));
    let moved = 0;
    const goal = 1 + (bytes[0] % 5);
    for (const index of changed) {
      const p = list[index],
        member = p.parties[0];
      if (
        p.parties.length !== 1 ||
        !member.is_active ||
        member.position?.name !== "Член партии"
      )
        continue;
      const from = parties.get(member.political_party_uuid);
      const left = delta.get(from.id);
      if (left > 0 || 1 - left > allowance(from.size)) continue;
      const targets = groups.filter(
        (g) =>
          g !== from &&
          delta.get(g.id) >= 0 &&
          delta.get(g.id) + 1 <= allowance(g.size),
      );
      if (!targets.length) continue;
      const to = targets[bytes[moved + 1] % targets.length];
      list[index] = {
        ...p,
        parties: [
          { ...member, political_party_uuid: to.id, political_party: to.org },
        ],
      };
      delta.set(from.id, left - 1);
      delta.set(to.id, delta.get(to.id) + 1);
      if (++moved === goal) break;
    }
    for (const group of groups)
      assert(withinLimit(group.size, group.size + delta.get(group.id)));
  }
  const signature = ({ married, parents, children }) =>
    JSON.stringify([married, parents, children]);
  const maxChanges = allowance(rows.length);
  function next(seed, seen, usedParties = new Set()) {
    for (let i = 0; i < 2000; i++) {
      const bytes = createHash("shake256", { outputLength: 3 * maxChanges })
        .update("semester-v7/" + seed + "/" + i)
        .digest();
      const variant = rows.slice();
      const changed = new Set();
      for (let j = 0; j < maxChanges; j++) {
        const index = bytes.readUInt16BE(j * 3) % rows.length;
        if ([10, 11].includes(rows[index].source_row)) continue;
        const choices = options[index];
        if (!choices.length || changed.has(index)) continue;
        variant[index] = choices[bytes[j * 3 + 2] % choices.length];
        changed.add(index);
      }
      if (changed.size < Math.ceil(rows.length * 0.01)) continue;
      mixProfiles(variant, changed);
      const answer = familyCounts(variant);
      if (
        !Object.keys(base).every((k) => withinLimit(base[k], answer[k])) ||
        signature(base) === signature(answer) ||
        seen.has(signature(answer))
      )
        continue;
      assert(
        variant.every(
          (p, j) => p.uuid === rows[j].uuid && observed.has(family(p)),
        ),
      );
      blocks.forEach((fields, j) =>
        assert.deepEqual(inventory(variant, fields), originals[j]),
      );

      // Prefer a fresh vector without ever expanding the bound or blocking
      // enrollment when a small country runs out of distinct distributions.
      for (let attempt = 0; attempt < 64; attempt++) {
        const candidate = variant.slice();
        const salt = createHash("sha256")
          .update("party-v1/" + seed + "/" + i + "/" + attempt)
          .digest();
        const ordered = [...changed];
        for (let j = ordered.length - 1; j > 0; j--) {
          const k = salt[(j + 6) % salt.length] % (j + 1);
          [ordered[j], ordered[k]] = [ordered[k], ordered[j]];
        }
        distribute(candidate, ordered, salt);
        const delta = partySignature(ordered.map((index) => candidate[index]));
        if (attempt < 63 && usedParties.has(delta)) continue;
        for (const index of changed) variant[index] = candidate[index];
        break;
      }
      return {
        changes: [...changed].map((index) => variant[index]),
        signature: signature(answer),
        answer,
      };
    }
    throw new Error("Variant capacity exhausted");
  }
  return { next, base, partySignature, fields: blocks.flat() };
}
