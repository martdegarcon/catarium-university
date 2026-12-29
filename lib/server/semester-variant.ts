import { partySizes, variantPeople } from "./tasks";
import { cabinet } from "./personnel";
import type { Country, Person } from "./politics-snapshot";
import { familyCounts } from "./variants.mjs";
import { allowance, bounded } from "./variant-limits.mjs";

// Edition 1 covers all 180 dates. Do not substitute today's rules for an unknown revision.
const firstEdition = Object.freeze({
  course: 1,
  generator: 7,
  speakers: 2,
  market: 2,
  press: 1,
  quote: 1,
});
export function courseRules(version: number, day: number) {
  if (
    version !== firstEdition.course ||
    !Number.isInteger(day) ||
    day < 1 ||
    day > 180
  )
    throw Error("Unavailable course edition");
  return firstEdition;
}
type Enrollment = { variant_no: number; signature: string; changes: Person[] };
export function semesterVariant(
  snapshot: Country,
  enrollment: Enrollment,
  personnelVersion: number,
  courseVersion: number,
) {
  const { changes, signature, variant_no: variant } = enrollment;
  const ids = new Set(snapshot.people.map((p) => p.uuid));
  if (
    !Number.isSafeInteger(variant) ||
    variant < 1 ||
    !ids.size ||
    changes.length > allowance(ids.size) ||
    changes.some((p) => !ids.has(p.uuid)) ||
    new Set(changes.map((p) => p.uuid)).size !== changes.length
  )
    throw Error("Invalid enrollment");
  // Never advance a previous day's cabinet or reapply edits to its people.
  const people = variantPeople(snapshot, changes);
  const base = familyCounts(snapshot.people),
    actual = familyCounts(people);
  for (const key of Object.keys(base) as (keyof typeof base)[])
    bounded(base[key], actual[key]);
  if (
    signature !==
    JSON.stringify([actual.married, actual.parents, actual.children])
  )
    throw Error("Invalid variant signature");
  const reference = partySizes(snapshot.people),
    sizes = partySizes(people);
  const parties = snapshot.parties.map((p) => ({
    ...p,
    numbers: bounded(reference.get(p.uuid) ?? 0, sizes.get(p.uuid) ?? 0),
  }));
  const directory = new Map(parties.map((p) => [p.uuid, p.name]));
  for (const person of people) {
    if (
      typeof person.is_married !== "boolean" ||
      !Number.isSafeInteger(person.children) ||
      Number(person.children) < 0
    )
      throw Error("Invalid family data");
    for (const m of person.parties)
      if (
        m.is_active &&
        (!m.political_party_uuid ||
          !directory.has(m.political_party_uuid) ||
          directory.get(m.political_party_uuid) !== m.political_party?.name)
      )
        throw Error("Invalid party membership");
  }
  function at(day: number) {
    const rules = courseRules(courseVersion, day);
    const current = cabinet(people, { personnelVersion, worldDay: day });
    return {
      country: { ...snapshot, people: current.people, parties },
      history: current.history,
      variant,
      day,
      rules,
    };
  }
  return { at, variant };
}
