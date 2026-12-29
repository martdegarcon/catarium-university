import { createHash } from "node:crypto";
import type { Country, Person } from "./politics-snapshot";

export function affiliations(person: Person) {
  const items = [
    ...person.education
      .filter(
        (e) =>
          !["Зарубежный вуз", "Вуз не указан"].includes(
            e.university?.name ?? "",
          ),
      )
      .map((e) => ({
        kind: "university" as const,
        id: e.university_uuid,
        name: e.university?.name,
      })),
    ...person.parties
      .filter((e) => e.is_active)
      .map((e) => ({
        kind: "party" as const,
        id: e.political_party_uuid,
        name: e.political_party?.name,
      })),
    ...person.ministries
      .filter((e) => e.is_active)
      .map((e) => ({
        kind: "ministry" as const,
        id: e.ministry_uuid,
        name: e.ministry?.name,
      })),
  ];
  return new Map(
    items.filter((e) => e.id && e.name).map((e) => [e.kind + ":" + e.id, e]),
  );
}

export function profileLinks(country: Country, subject: Person) {
  const keys = affiliations(subject);
  return country.people
    .flatMap((p) => {
      if (p.uuid === subject.uuid) return [];
      const shared = Array.from(affiliations(p))
        .filter(([key]) => keys.has(key))
        .map(([, entry]) => entry);
      return shared.length ? [{ uuid: p.uuid, name: p.name, shared }] : [];
    })
    .sort(
      (a, b) =>
        b.shared.length - a.shared.length || a.name.localeCompare(b.name, "ru"),
    );
}

// Use only publications visible by the cutoff. Adding later days must never
// reassign an earlier statement. Membership is taken from the active variant.
type Statement = {
  day: number;
  story: number;
  party: string;
  ministry_name: string;
};
export function speakers<T extends Statement>(
  country: Country,
  published: T[],
  variant = 0,
) {
  const rosters = new Map(
    country.parties.map((p) => [
      p.name,
      {
        id: p.uuid,
        people: country.people
          .filter((person) =>
            person.parties.some(
              (m) => m.is_active && m.political_party_uuid === p.uuid,
            ),
          )
          .sort((a, b) => a.uuid.localeCompare(b.uuid)),
        // Rotate the eligible roster once per party. Never depend on the
        // number of days already released or on the order of database rows.
        next: variant
          ? createHash("sha256")
              .update("speaker-v2/" + variant + "/" + p.uuid)
              .digest()
              .readUInt32BE(0)
          : 0,
      },
    ]),
  );
  const assigned = [...published]
    .sort((a, b) => a.day - b.day)
    .map((row) => {
      const roster = rosters.get(row.party);
      const speaker = roster?.people.length
        ? roster.people[roster.next++ % roster.people.length]
        : undefined;
      return {
        ...row,
        partyId: roster?.id,
        ministryId: country.ministries.find((m) => m.name === row.ministry_name)
          ?.uuid,
        speaker: speaker && { uuid: speaker.uuid, name: speaker.name },
      };
    });
  return assigned.reverse().map((row) => {
    const peer = assigned.find(
      (other) => other.story === row.story && other.day !== row.day,
    );
    return {
      ...row,
      peer: peer?.speaker && { ...peer.speaker, day: peer.day },
    };
  });
}
