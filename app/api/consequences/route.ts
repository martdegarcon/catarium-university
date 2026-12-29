import { extras } from "@/lib/server/catalog-runtime";
import { scopedRows, readingCourse } from "@/lib/server/release-data";
import { featuredJob, type Listing } from "@/lib/server/story-links";
import { economySQL, economyV1 } from "@/lib/server/economy";
import { legislation } from "@/lib/server/legislation";
import { proceedings, type Publication } from "@/lib/server/proceedings";
import { affiliations, speakers } from "@/lib/server/profile-links";
import { endpoint, rows } from "@/lib/server/api";
import { politicalState } from "@/lib/server/politics";

export const GET = endpoint(async ({ userId, params, lang }) => {
  const scope = params.get("scope"),
    key = params.get("key");
  if (
    (!key && scope !== "journal" && scope !== "graph") ||
    !scope ||
    ![
      "company",
      "party",
      "ministry",
      "person",
      "article",
      "journal",
      "graph",
    ].includes(scope)
  )
    return null;
  const event = scope === "article" ? Number(key) : null;
  if (event !== null && (!Number.isInteger(event) || event < 1)) return null;
  const state = await politicalState(userId, event ?? undefined);
  if (!state || (state.role === "student" && scope !== "journal")) return null;
  const { country, day, history: transfers } = state;
  const responses: Publication[] = await rows(
    "select r.*,c.outlet,c.evidence from campus.responses r join campus.coverage c on c.event_id=r.day and c.language=r.language and c.desk=0 where r.language=$1 and r.day<=$2 order by r.day desc",
    [lang, event ?? day],
  );
  const published = speakers(country, responses, state.variant);
  const story = event ? Math.ceil(event / 4) : null;
  if (scope === "graph") {
    return {
      day,
      people: country.people
        .map((p) => ({
          uuid: p.uuid,
          name: p.name,
          avatar: p.avatar_path,
          groups: Array.from(affiliations(p).values()),
        }))
        .sort((a, b) => a.name.localeCompare(b.name, "ru")),
      records: proceedings(published, lang).filter((r) => r.closing),
    };
  }
  if (scope === "journal") {
    const course = await readingCourse(state.groupId, day, userId);
    const entries = ["Debates", "Bills"]
      .flatMap((section) =>
        extras(course.editorial, section).flatMap((r) => {
          if (+r.day > day) return [];
          const source = state.countryAt?.(+r.day) ?? country;
          const speaker =
            section === "Bills"
              ? source.parties.find((p) => p.uuid === r.party_uuid)
              : source.people.find((p) => p.uuid === r.politician_uuid);
          if (!speaker) return [];
          const name =
            section === "Bills"
              ? (source.labels?.Parties?.[speaker.uuid]?.label ?? speaker.name)
              : speaker.name;
          return [
            {
              id: r.record_id,
              day: +r.day,
              bill: section === "Bills",
              author: name,
              text: r[lang],
            },
          ];
        }),
      )
      .sort((a, b) => a.day - b.day);
    const extra = (story: number) =>
      entries.filter((e) => Math.ceil(e.day / 4) === story);

    if (state.role === "student")
      return {
        day,
        records: proceedings(published, lang).map((r) => ({
          ...r,
          additions: extra(r.story),
          law: legislation(r, day, state.variant, country, lang),
        })),
      };
    const jobs: Listing[] = await scopedRows(
      state.groupId,
      day,
      lang,
      "select id,company_id,opens,closes,employment_type,salary_min::float8,salary_max::float8,coalesce(to_jsonb(v)->>('title_'||$1::text),title) as title from campus.vacancies v where opens>1 and opens<=$2",
      [lang, day],
    );
    const effects = economyV1(
      await rows(economySQL, [day]),
      day,
      state.variant,
      lang,
    );
    const summary = (job?: Listing) =>
      job && {
        title: job.title,
        min: job.salary_min,
        max: job.salary_max,
        id: job.closes >= day ? job.id : null,
        opens: job.opens,
      };
    return {
      day,
      records: proceedings(published, lang).map((r) => {
        const e = effects.find(
          (e) => e.story === r.story && e.company_id === r.companyId,
        );
        return {
          ...r,
          additions: extra(r.story),
          law: legislation(r, day, state.variant, country, lang),
          projectOffer: summary(
            featuredJob(jobs, r.companyId, r.motion.day, state.variant, []),
          ),
          lawOffer: summary(e?.job),
          hiring: e?.label,
        };
      }),
    };
  }
  const records =
    scope === "article"
      ? proceedings(
          published.filter((r) => r.story === story),
          lang,
        )
      : [];
  const history = await rows(
    `select r.*,case r.language when 'en' then c.name_en when 'zh' then c.name_zh else c.name end as company,
 (c.average_salary+sum(r.pay_delta) over w)::float8 as pay_after,
 (c.net_profit+sum(r.profit_delta) over w)::float8 as profit_after,
 (c.balance+sum(r.profit_delta) over w)::float8 as balance_after
 from campus.results r join campus.companies c on c.id=r.company_id
 where r.language=$1 and r.day<=$2 window w as (partition by r.company_id order by r.day)
 order by r.day desc`,
    [lang, event ?? day],
  );
  const rules = await rows(economySQL, [day]);
  const seen = new Set<string>();
  const results = history
    .map((r) => {
      const ministry = country.ministries.find(
        (m) => m.name === r.ministry_name,
      );
      const people = ministry
        ? country.people
            .filter((p) =>
              p.ministries.some(
                (m) => m.is_active && m.ministry_uuid === ministry.uuid,
              ),
            )
            .sort((a, b) => a.uuid.localeCompare(b.uuid))
        : [];
      const lead = people[(r.rotation - 1) % people.length];
      const active = !seen.has(r.ministry_name);
      seen.add(r.ministry_name);
      return {
        ...r,
        ...(() => {
          const e = economyV1(rules, r.day, state.variant).find(
            (e) => e.company_id === r.company_id,
          );
          return e
            ? {
                profit_after: r.profit_after - e.cost,
                balance_after: r.balance_after - e.cost,
              }
            : {};
        })(),
        active,
        ministryId: ministry?.uuid,
        lead: lead?.name,
        leadId: lead?.uuid,
      };
    })
    .filter((r) =>
      scope === "article"
        ? r.story === story
        : scope === "company"
          ? r.company_id === key
          : scope === "ministry"
            ? r.ministryId === key
            : scope === "person" && r.leadId === key,
    );
  const reactions = published.filter((r) =>
    scope === "article"
      ? r.story === story
      : scope === "company"
        ? r.company_id === key
        : scope === "ministry"
          ? r.ministryId === key
          : scope === "person"
            ? r.speaker?.uuid === key
            : scope === "party" && r.partyId === key,
  );
  return {
    day: event ?? day,
    results,
    reactions,
    records,
    transfers: transfers.filter((t) =>
      scope === "article"
        ? t.day === event
        : scope === "ministry" && t.ministryId === key,
    ),
  };
});
