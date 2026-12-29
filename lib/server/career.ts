import { createHash } from "node:crypto";
import type { Person } from "./politics-snapshot";

const sectors = [
  [/обороны/, "safety"],
  [/здравоохранения|медицин/, "health"],
  [/образования|педагог|культур|психолог/, "education"],
  [/природных|эколог|геодез/, "environment"],
  [/иностранных|международн/, "foreign"],
  [/энергетики|техни|строител|авиацион|архитектур|технолог|физико/, "industry"],
  [/финансов|экономич|банков/, "finance"],
  [/цифрового|связи|информатик/, "digital"],
  [/юридич/, "law"],
] as const;
function sector(name: string) {
  if (/связи|информатик/.test(name)) return "digital";
  return (
    sectors.find(([pattern]) => pattern.test(name.toLowerCase()))?.[1] ??
    "civic"
  );
}
export type Sector = ReturnType<typeof sector>;
type Period = { from: number; to: number } & (
  | { kind: "study"; index: number }
  | { kind: "service" }
  | { kind: "analyst" | "coordinator" | "head" | "policy"; sector: Sector }
);

// All intervals are simulated, inclusive calendar years. The current mandate
// belongs to the roster, so the model never supplies its start or end date.
export function careerV1(p: Person) {
  const periods: Period[] = [];
  const model = { version: 1, through: 2025, periods };
  const year = Number(p.birthday?.slice(0, 4));
  if (!Number.isInteger(year) || year < 1900 || !p.education.length)
    return model;
  const seed = createHash("sha256")
    .update("career-v1/" + p.uuid + "/" + p.birthday)
    .digest();
  let start = year + 18;
  for (const [index] of p.education.entries()) {
    const to = start + (index === 0 ? 4 : 2) - 1;
    if (to > model.through) return { ...model, periods: [] as Period[] };
    periods.push({ kind: "study", index, from: start, to });
    start = to + 1;
  }
  if (p.military_service && start < model.through) {
    periods.push({ kind: "service", from: start, to: start });
    start++;
  }
  const years = model.through - start + 1;
  if (years < 1) return model;
  const ministry = p.ministries.find((m) => m.is_active)?.ministry?.name;
  const first = sector(p.education[0].university?.name ?? "");
  const last = sector(
    ministry ?? p.degree_field ?? p.education.at(-1)?.university?.name ?? "",
  );
  const policyYears =
    years >= 4 ? Math.min(1 + (seed[0] % 5), Math.floor(years / 3)) : 0;
  const work = years - policyYears;
  const junior = work >= 6 ? Math.min(work - 2, 3 + (seed[1] % 5)) : work;
  const lead =
    work >= 13
      ? Math.min(
          work - junior - 3,
          Math.floor((work - junior) / 2) + (seed[2] % 3),
        )
      : 0;
  function add(
    kind: "analyst" | "coordinator" | "head" | "policy",
    sector: Sector,
    duration: number,
  ) {
    if (duration <= 0) return;
    periods.push({ kind, sector, from: start, to: start + duration - 1 });
    start += duration;
  }
  add("analyst", first, junior);
  add("coordinator", last, work - junior - lead);
  add("head", last, lead);
  add("policy", last, policyYears);
  return model;
}
