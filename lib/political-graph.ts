import type { Proceeding } from "./server/proceedings";

export type PersonNode = {
  uuid: string;
  name: string;
  avatar?: string | null;
  groups: {
    kind: "party" | "ministry" | "university";
    id?: string;
    name?: string;
  }[];
};
export type GraphData = {
  day: number;
  people: PersonNode[];
  records: Proceeding[];
};
export const kinds = [
  "all",
  "meeting",
  "written",
  "university",
  "ministry",
  "party",
] as const;
export type Kind = (typeof kinds)[number];

export function connections(
  data: GraphData,
  subject: PersonNode,
  filter: Kind,
  from: number,
  to: number,
) {
  const matches = data.records
    .flatMap((r) => {
      const a = r.motion.person,
        b = r.closing?.reply.person;
      if (!a || !b || !r.closing) return [];
      const day = r.closing.reply.day;
      const kind = r.closing.meeting
        ? ("meeting" as const)
        : ("written" as const);
      if (
        day < from ||
        day > Math.min(to, data.day) ||
        (filter !== "all" && filter !== kind)
      )
        return [];
      if (a.uuid !== subject.uuid && b.uuid !== subject.uuid) return [];
      const other = a.uuid === subject.uuid ? b : a;
      return [{ other, kind, day, record: r }];
    })
    .sort((a, b) => a.day - b.day);
  return data.people
    .flatMap((person) => {
      if (person.uuid === subject.uuid) return [];
      const shared = person.groups.filter(
        (g) =>
          g.id &&
          (filter === "all" || filter === g.kind) &&
          subject.groups.some((m) => m.kind === g.kind && m.id === g.id),
      );
      const events = matches.filter((e) => e.other.uuid === person.uuid);
      if (!shared.length && !events.length) return [];
      return [{ person, shared, events }];
    })
    .sort(
      (a, b) =>
        b.events.length - a.events.length ||
        b.shared.length - a.shared.length ||
        a.person.name.localeCompare(b.person.name, "ru"),
    );
}
