import { leaderProfiles } from "../opinion-leaders";
import {readSettings} from "./catalog-runtime";
import {frozenSources} from "./release-data";
import { readingEdition } from "./release-data";
import { semesterVariant } from "./semester-variant";
import { careerV1 } from "./career";
import { profileLinks } from "./profile-links";

import { db } from "./db";
import { studyContext } from "./study";
import { snapshot, type Country, type Person } from "./politics-snapshot";
import { endpoint } from "./api";
export async function politicalState(id: string, requested?: number, view: "course" | "media" = "course") {
  const { role, active } = await studyContext(id, true, view);
  if (
    requested !== undefined &&
    (!Number.isInteger(requested) ||
      requested < 1 ||
      requested > (active?.news_day ?? 1))
  )
    return null;
  if (!active)
    return role === "teacher"
      ? {
          role,
          country: await snapshot(db()),
          day: 1,
          limit: 1,
          version: 0,
          groupId: undefined,
          variant: 0,
          history: [],
        }
      : null;
  const saved = await readingEdition();
  const {
    rows: [record],
  } = saved
    ? {
        rows: [
          {
            snapshot: saved.sources.country,
            changes: saved.changes,
            signature: saved.signature,
            variant_no: saved.variant_no,
          },
        ],
      }
    : await db().query<{
        snapshot: Country;
        changes: Person[];
        signature: string;
        variant_no: number;
      }>(
        "select t.snapshot,a.changes,a.signature,a.variant_no from study_assignments a join study_terms t on t.id=a.term where a.id=$1",
        [active.id],
      );
  const day = requested ?? active.news_day;
  const version = Number(active.personnel_version);
  const semester = semesterVariant(
    record.snapshot,
    record,
    version,
    active.course_version,
  );
  const { country, history } = semester.at(day);
  return {
    role,
    country,
    day,
    countryAt: (sourceDay: number) => {
      if (sourceDay > day) throw Error("Source date not open");
      return semester.at(sourceDay).country;
    },
    limit: active.news_day,
    groupDay: active.groupDay as number | undefined,
    version,
    groupId: active.group_id,
    aventaStart: active.aventaStart as string | undefined,
    calendarStart: active.calendarStart as string | undefined,
    variant: active.variant_no,
    history,
  };
}
export function displayCountry(country: Country) {
  const ed = country.labels;
  if (!ed) return country;
  function display<T extends { name: string; uuid?: string }>(
    item: T,
    kind: string,
  ) {
    const patch = item.uuid && ed?.[kind]?.[item.uuid];
    return patch
      ? {
          ...item,
          name: patch.label ?? item.name,
          ...(patch.image ? { image: patch.image } : {}),
        }
      : item;
  }
  return {
    ...country,
    parties: country.parties.map((p) => display(p, "Parties")),
    ministries: country.ministries.map((m) => display(m, "Ministries")),
    genders: country.genders.map((g) => display(g, "Genders")),
    people: country.people.map((p) => ({
      ...p,
      parties: p.parties.map((m) => ({
        ...m,
        political_party:
          m.political_party && display(m.political_party, "Parties"),
      })),
      ministries: p.ministries.map((m) => ({
        ...m,
        ministry: m.ministry && display(m.ministry, "Ministries"),
        position: m.position && display(m.position, "MinistryOffices"),
      })),
      government: p.government.map((m) => ({
        ...m,
        position: m.position && display(m.position, "GovernmentOffices"),
      })),
    })),
  } as Country;
}
export async function countryFor(id: string): Promise<Country | null> {
  return (await politicalState(id))?.country ?? null;
}
export function politics(
  kind: "politicians" | "parties" | "ministries" | "government" | "statistics",
  detail = false,
) {
  return endpoint(
    async ({ userId, id, params }) => {
      const state = await politicalState(
        userId,
        kind === "government" && params.has("day")
          ? Number(params.get("day"))
          : undefined,
      );
      if (!state) return null;
      const { day, limit, version, history } = state;
      const country = displayCountry(state.country);
      const { people, parties, ministries, genders, regions } = country;
      const person = (p: Person) => {
        const data = { ...p } as Partial<Person>;
        for (const key of [
          "parties",
          "ministries",
          "government",
          "education",
          "cohort",
          "source_row",
          "source_name",
        ] as const)
          delete data[key];
        return {
          ...data,
          // The academic roster is dated 17 December 2026. Keep its age bands stable.
          age: p.birthday
            ? 2026 -
              Number(p.birthday.slice(0, 4)) -
              Number(p.birthday.slice(5, 10) > "12-17")
            : null,
          gender: genders.find((g) => g.uuid === p.gender_uuid),
          province: regions.find((r) => r.uuid === p.province_uuid),
        };
      };
      const related = (
        p: Person,
        key: "parties" | "ministries" | "government" | "education",
      ) => p[key].map((m) => ({ ...m, politician_uuid: p.uuid }));
      const members = (key: "parties" | "ministries" | "government") =>
        people.flatMap((p) =>
          related(p, key)
            .filter((m) =>
              key === "government"
                ? m.is_active
                : key === "parties"
                  ? m.political_party_uuid === id
                  : m.ministry_uuid === id,
            )
            .map((m) => ({
              ...m,
              politician: person(p),
              portfolio:
                key === "government"
                  ? p.ministries.find(
                      (link) =>
                        link.is_active &&
                        state.country.people
                          .find((x) => x.uuid === p.uuid)
                          ?.ministries.find((m) => m.uuid === link.uuid)
                          ?.position?.name === "Министр",
                    )?.ministry?.name
                  : undefined,
            })),
        );
      if (kind === "government")
        return { government: members(kind), day, limit, version, history };
      if (kind === "parties" || kind === "ministries") {
        if (!detail) return { [kind]: country[kind] };
        const group = country[kind].find((a) => a.uuid === id);
        return group
          ? {
              [kind === "parties" ? "party" : "ministry"]: group,
              members: members(kind),
            }
          : null;
      }
      if (kind === "statistics")
        return {
          statistics: {
            totalPoliticians: people.length,
            activeParties: parties.filter((a) => a.is_active).length,
            totalMinistries: ministries.filter((a) => a.is_active).length,
            governmentMembers: members("government").length,
            partyCounts:
              state.role === "student"
                ? []
                : parties
                    .map(({ uuid, name }) => ({
                      uuid,
                      name,
                      count: people.filter((p) =>
                        p.parties.some(
                          (m) => m.is_active && m.political_party_uuid === uuid,
                        ),
                      ).length,
                    }))
                    .sort((a, b) => Number(b.count) - Number(a.count)),
            genderCounts:
              state.role === "student"
                ? []
                : genders.map((g) => ({
                    name: g.name,
                    count: people.filter((p) => p.gender_uuid === g.uuid)
                      .length,
                  })),
            topPoliticians: people
              .slice(0, 5)
              .map(({ uuid, name, avatar_path, gender }) => ({
                uuid,
                name,
                avatar_path,
                gender,
              })),
          },
        };
      const summary = (p: Person) => ({
        ...person(p),
        parties: related(p, "parties"),
      });
      if (!detail){
        const frozen=await frozenSources();
        const editorial=frozen?frozen.pilot?.editorial:(await readSettings(db())).editorial;
        return {
          leaders:leaderProfiles(editorial).map(({id,name})=>({id,name})),
          politicians: people
            .slice()
            .sort((a, b) => a.name.localeCompare(b.name, "ru"))
            .map(summary),
        };}
      const p = people.find((p) => p.uuid === id);
      return p
        ? {
            politician: {
              ...summary(p),
              transfers: history.filter(
                (t) => t.incoming.uuid === id || t.outgoing.uuid === id,
              ),
              career: careerV1(p),
              connections:
                state.role === "teacher" ? profileLinks(country, p) : undefined,
              education: related(p, "education"),
              ministries: related(p, "ministries"),
              government: related(p, "government"),
            },
          }
        : null;
    },
    detail ? "uuid" : undefined,
  );
}
