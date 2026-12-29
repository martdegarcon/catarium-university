import assert from "node:assert/strict";
import { cashLimit, quoteV1, papers } from "../lib/server/aventa";
import { aventaSpec } from "../lib/server/aventa-task";
import { db } from "../lib/server/db";

async function check() {
  const base = quoteV1(0);
  const seen = new Set<string>();
  const prices = (v: number) => {
    const q = quoteV1(v);
    return [q.vessel, ...q.work.map((w) => w.fee)];
  };
  for (let v = 1; v <= 100; v++) {
    const q = quoteV1(v);
    const original = prices(0);
    prices(v).forEach((price, i) =>
      assert(Math.abs(price - original[i]) * 20 <= original[i]),
    );
    assert.deepEqual(q, quoteV1(v));
    assert.equal(
      q.services,
      q.work.reduce((sum, w) => sum + w.fee + 100 * w.hours, 0),
    );
    assert.equal(q.requested + cashLimit, q.services + 2 * q.vessel);
    seen.add(JSON.stringify(prices(v)));
  }
  assert.equal(seen.size, 100);
  assert.equal(base.vessel + base.services, cashLimit);
  const start = "2026-12-18";
  for (const [v, expected] of [
    [44, -600],
    [45, 300],
  ]) {
    const q = quoteV1(v);
    assert.equal(cashLimit - q.services - q.vessel, expected);
    let reference: unknown;
    for (const lang of ["ru", "en", "zh"] as const) {
      const spec = aventaSpec(lang, start);
      assert.equal(spec.worldDay, 6);
      assert.equal(spec.fields.length, 12);
      const docs = await papers(lang, start, 10, v);
      const raw = docs.map((p) => [
        p.number,
        p.day,
        p.entries.map(([, x]) => x),
      ]);
      if (reference) assert.deepEqual(raw, reference);
      reference = raw;
      for (const d of [1, 2, 3, 4, 5, 6, 11]) {
        assert.deepEqual(
          await papers(lang, start, d, v),
          docs.filter((p) => p.day <= d),
        );
      }
      const value = (id: string, i: number) =>
        docs.find((p) => p.number === id)!.entries[i][1];
      assert.equal(value("S-17", 0), q.vessel);
      assert.equal(value("E-07", 3), q.vessel);
      assert.equal(value("E-08", 3), q.vessel);
      assert.equal(value("B-05", 3), cashLimit);
      assert.equal(value("G-05", 1), q.requested);
      assert.equal(value("G-05", 2), 0);
      for (const i of [2, 3])
        assert.equal(
          Number(value("F-04", i)) - Number(value("F-01", i)),
          -48000,
        );
    }
  }
  console.log(
    "OK Aventa · 100 price sets, 044/045 reports, 3 languages and 7 release dates",
  );
}
check().finally(() => db().end());
