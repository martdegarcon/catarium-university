import type { Person } from "./politics-snapshot";

// Version 1 is immutable. Future cohorts may use another schedule without
// changing earlier homework or the history visible to existing students.
const rotations = [
  [8, "Министерство цифрового развития, связи и массовых коммуникаций"],
  [28, "Министерство здравоохранения"],
  [48, "Министерство финансов"],
  [68, "Министерство иностранных дел и международного сотрудничества"],
  [84, "Министерство энергетики"],
  [116, "Министерство по делам гражданской обороны"],
  [140, "Министерство природных ресурсов и экологии"],
  [160, "Министерство науки, образования и культуры"],
] as const;
export type Transfer = {
  day: number;
  ministryId: string;
  ministry: string;
  outgoing: { uuid: string; name: string };
  incoming: { uuid: string; name: string };
};
export type PersonnelStamp = { personnelVersion?: number; worldDay?: number };
export function cabinet(people: Person[], stamp: PersonnelStamp = {}) {
  const history: Transfer[] = [];
  if (stamp.personnelVersion !== 1) return { people, history };
  const current = people.slice();
  for (const [day, ministry] of rotations) {
    if (day > (stamp.worldDay ?? 1)) break;
    const heads = current.filter((p) =>
      p.ministries.some(
        (m) =>
          m.is_active &&
          m.ministry?.name === ministry &&
          m.position?.name === "Министр",
      ),
    );
    const head = heads[0];
    const seat = head?.government.find(
      (g) => g.is_active && g.position?.name === "Министр",
    );
    const role = head?.ministries.find(
      (m) => m.is_active && m.ministry?.name === ministry,
    );
    if (heads.length !== 1 || !seat || !role?.ministry_uuid)
      throw Error("Inconsistent cabinet");
    const pool = current
      .filter(
        (p) =>
          p.ministries.length === 1 &&
          p.ministries[0].is_active &&
          p.ministries[0].ministry_uuid === role.ministry_uuid &&
          p.ministries[0].position?.name === "Сотрудник" &&
          !p.government.some((g) => g.is_active) &&
          p.birthday &&
          Number(p.birthday.slice(0, 4)) <= 1990,
      )
      .sort((a, b) => a.uuid.localeCompare(b.uuid));
    const next = pool[day % pool.length];
    if (!next) throw Error("No eligible successor");
    const staff = next.ministries[0];
    // Retain each membership's identity and swap only the two position fields.
    current[current.indexOf(head)] = {
      ...head,
      government: head.government.filter((g) => g !== seat),
      ministries: head.ministries.map((m) =>
        m === role
          ? {
              ...m,
              position: staff.position,
              position_uuid: staff.position_uuid,
            }
          : m,
      ),
    };
    current[current.indexOf(next)] = {
      ...next,
      government: [...next.government, { ...seat, politician_uuid: next.uuid }],
      ministries: [
        {
          ...staff,
          position: role.position,
          position_uuid: role.position_uuid,
        },
      ],
    };
    history.push({
      day,
      ministryId: role.ministry_uuid,
      ministry,
      outgoing: { uuid: head.uuid, name: head.name },
      incoming: { uuid: next.uuid, name: next.name },
    });
  }
  return { people: current, history };
}
