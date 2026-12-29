import { createHash } from "node:crypto";
import { allowance, bounded } from "./variant-limits.mjs";
import { uuid } from "./world-id.mjs";
export type Offer = {
  id: string;
  company_id: string;
  opens: number;
  closes: number;
  salary_min: number;
  salary_max: number;
  employment_type: string;
};
// Version 1. Keep the original interval width and both bounds within 5%.
export function offerV1<T extends Offer>(base: T, variant: number): T {
  if (!variant) return base;
  const hash = createHash("sha256")
    .update("market-v1/" + variant + "/" + base.id)
    .digest();
  const delta = Math.trunc(
    (base.salary_min * ((hash.readUInt16BE(0) % 101) - 50)) / 1000,
  );
  const mode = base.employment_type;
  return {
    ...base,
    salary_min: bounded(
      Number(base.salary_min),
      Number(base.salary_min) + delta,
    ),
    salary_max: bounded(
      Number(base.salary_max),
      Number(base.salary_max) + delta,
    ),
    employment_type:
      hash[2] < 12 && (mode === "hybrid" || mode === "full-time")
        ? mode === "hybrid"
          ? "full-time"
          : "hybrid"
        : mode,
  };
}

import { decisionV1 } from "./legislation";
export type Policy = { story: number; company_id: string };
export const policySQL =
  "select story,company_id from campus.results where language='ru' and story in (17,20,22,35,43) and day+3<=$1";
// From the permanent catalogue in db/world.mjs. Exchange two pairs of
// work modes within their employers. No change to vacancy counts or dates.
const permanent = Array.from({ length: 25 }, (_, i) =>
  [1, 2, 3].map((j) => uuid("job" + i + "-" + j + "-1")),
);
function modeChanges(variant: number) {
  const modes = new Map<string, string>();
  if (variant) {
    const hash = createHash("sha256")
      .update("work-mode-v2/" + variant)
      .digest();
    const first = hash[0] % permanent.length;
    const second =
      (first + 1 + (hash[1] % (permanent.length - 1))) % permanent.length;
    for (const [i, n] of [first, second].entries()) {
      const ids = permanent[n];
      modes.set(ids[0], "full-time");
      modes.set(ids[1 + (hash[2 + i] % 2)], "hybrid");
    }
  }
  return modes;
}
export function marketAt(
  day: number,
  variant: number,
  policies: Policy[],
  version = 2,
) {
  const modes = modeChanges(variant);
  const active = new Map(
    policies.flatMap((p) => {
      const rate = decisionV1(p.story, day, variant)?.rate;
      return rate ? [[p.company_id, { story: p.story, rate }] as const] : [];
    }),
  );
  return <T extends Offer>(job: T) => {
    const offer = offerV1(job, variant);
    if (variant && version === 2)
      offer.employment_type = modes.get(job.id) ?? job.employment_type;
    const law = job.opens === 1 ? active.get(job.company_id) : undefined;
    if (!law) return { ...offer, law: null };
    const amount = Math.min(
      Math.floor((job.salary_min * law.rate) / 100),
      Number(job.salary_min) +
        allowance(Number(job.salary_min)) -
        offer.salary_min,
    );
    return {
      ...offer,
      salary_min: bounded(Number(job.salary_min), offer.salary_min + amount),
      salary_max: bounded(Number(job.salary_max), offer.salary_max + amount),
      law: { story: law.story, amount },
    };
  };
}
