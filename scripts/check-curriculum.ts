import assert from "node:assert/strict";
import { checkPlan, type Entry } from "../lib/curriculum";
import { report } from "../lib/gradebook";
const group = {
  id: "g",
  term: "2026-2",
  name: "Группа",
  day: 1,
  version: 0,
  start: "2026-07-01",
  today: "2026-09-01",
  end: "2026-12-31",
};
const bank = [
  { id: "intro", title: "Вводная" },
  { id: "report", title: "Отчёт", worldDay: 10, personnelVersion: 1 },
];
const a: Entry = {
  key: "a",
  template: "intro",
  day: 1,
  optional: false,
  note: "",
  due: "2026-10-01",
  after: null,
  min: null,
};
const b = { ...a, key: "b", after: "a", min: 6, due: "2026-10-02" };
const check = (steps: Entry[]) => checkPlan(group, bank, steps, []).flat();
assert.deepEqual(check([a, b]), []);
assert.equal(check([a, { ...b, template: "report" }]).length, 2);
assert(check([{ ...a, after: "b" }, b]).length);
assert(check([{ ...a, skipped: true }, b]).length);
assert(check([{ ...a, due: "2027-01-01" }]).length);
assert(check([{ ...a, due: "2026-08-31" }]).length);
assert(check([a, { ...b, due: a.due }]).length);
assert(checkPlan(group, bank, [a], [a.template + "/" + a.due])[0].length);
const data = report({
  ...group,
  works: ["a", "b", "c"].map((id) => ({
    id,
    title: id,
    due: a.due,
    overdue: true,
    optional: id === "c",
  })),
  students: [{ id: "s", login: "test", variant: 1, latest: {}, locked: ["b"] }],
});
assert.equal(data.debts, 1);
assert.equal(data.students[0].cells[1].state, "locked");
assert.equal(data.students[0].cells[2].debt, false);
console.log("Curriculum validation and debt rules OK");
