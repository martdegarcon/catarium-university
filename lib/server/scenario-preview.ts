import type { PoolClient } from "pg";
import { z } from "zod";
import { checksum } from "./release-data";
import {
  listing,
  newsSlot,
  projectionInput,
  type Listing,
} from "./crisis-preview";
import {
  currentVersion,
  recorded,
  resources,
  scenarioGroup,
} from "./scenario-templates";
import {
  applyMarkets,
  original,
  builtinId,
  scenarioMarket,
  ScenarioError,
  locales,
  token,
  parse,
  validateDefinition,
  type Copy,
  type Announcement,
} from "./scenario-rules";
import { marketSnapshot } from "./labor";
import { courseAt } from "./course-data";
import { pressFor } from "./press";
import { courseDate, calendarLabel } from "../course-calendar";
import { variables } from "./exchange-content";
import { personalCourse } from "./course-delivery";
import { semesterVariant } from "./semester-variant";
import { localizedCase } from "./homework-catalog";

import {
  checkPeriod,
  periods,
  builtinVersion,
  targets,
  type Period,
} from "./scenario-periods";
import { MaterialError } from "./course-revision";
export const previewSchema = projectionInput.extend({
  versionId: z.union([z.uuid(), z.literal(builtinId)]),
  replaceRunId: z.uuid().optional(),
});
const confirm = previewSchema.extend({
  previewId: z.string().length(64),
  inputRevision: z.string().min(1).max(512),
  requestId: z.uuid(),
});
type Input = z.infer<typeof previewSchema>;
type Group = Awaited<ReturnType<typeof scenarioGroup>>;
type Reference = Awaited<ReturnType<typeof resources>>;
type Resolver = Awaited<ReturnType<typeof variables>>["value"];
function render(
  post: Copy,
  index: number,
  day: number,
  refs: Reference["selectable"],
  jobs: Reference["rows"]["Jobs"],
  resolve: Resolver,
  offers: Listing[],
  origin: string,
) {
  const output = structuredClone(post);
  for (const lang of locales)
    for (const field of ["title", "body"] as const) {
      const text = post[lang][field].replace(token, (_, kind, id) => {
        const ref = refs.find((f) => f.id === id && f.type === kind);
        const [jobId, key] = id.split(".");
        const job = kind === "fact" && key && jobs.find((j) => j.id === jobId);
        const available = job && offers.find((j) => j.id === jobId);
        let value: string | number | undefined;
        if (!job) value = resolve(kind, id, day, lang);
        else if (available) {
          if (key === "salary_min" || key === "salary_max")
            value = available[key];
          if (key === "title") value = job["title_" + lang];
          if (key === "closing")
            value = calendarLabel(courseDate(origin, available.closes), lang);
        }
        if (
          !ref ||
          day < +ref.valid_from ||
          day > +ref.valid_to ||
          value === undefined
        )
          throw new ScenarioError(
            "REF",
            "translations." + index + "." + lang + "." + field,
            422,
            index + 1,
          );
        return String(value);
      });
      output[lang][field] = text;
    }
  return output;
}

async function calculate(
  c: PoolClient,
  user: string,
  state: Group,
  request: Input,
  lock = false,
  replay?: { run: Period; member?: string; from?: number },
) {
  const {
    groupId,
    versionId,
    assignmentId,
    startDay: starts,
    locale,
  } = request;
  const builtin = versionId === builtinId || !!replay?.run.builtin;
  const version =
    replay?.run ??
    (builtin ? original : await currentVersion(c, user, versionId, lock));
  const { rules, translations } = version;
  validateDefinition(version, true);
  const { g } = state;
  const endsExclusive = replay?.run.ends ?? starts + rules.duration;
  const termEnd = courseDate(g.origin, Math.min(180, g.last));
  if (!replay && starts < g.day)
    throw new ScenarioError("STALE", "startDay", 409);
  const inTerm = endsExclusive <= 181 && endsExclusive - 1 <= g.last;
  if (!inTerm && (!builtin || lock || starts > g.last))
    throw new ScenarioError("TERM", "rules.duration", 422, undefined, termEnd);
  const members = (
    await c.query(
      "select id,variant_no,signature,changes from study_assignments where group_id=$1 and ($2::uuid is null or id=$2) order by id",
      [groupId, replay?.member ?? null],
    )
  ).rows;
  // The detailed example is deterministic. Group totals include every variant.
  const wholeGroup = assignmentId === "group";
  const selected = wholeGroup
    ? members[0]
    : members.find((a) => a.id === assignmentId);
  if (!selected) throw new ScenarioError("MISSING", "assignmentId", 404);
  const existing = await periods(c, groupId, starts, endsExclusive + 1);
  if (!replay)
    checkPeriod(
      existing,
      version,
      g.day,
      starts,
      endsExclusive,
      request.replaceRunId,
      lock,
    );
  const concurrent = existing.filter(
    (r) => r.id !== request.replaceRunId && r.id !== replay?.run.id,
  );
  const dependencies: string[] = [];
  const references = new Map<
    string,
    { source: Reference; resolvers: Map<number, Resolver> }
  >();
  const proposed = [{ starts, ends: endsExclusive }];
  const changed = builtin ? pressFor(locale, proposed) : null;
  const calendar = pressFor(locale);
  const at = semesterVariant(
    g.snapshot,
    selected,
    g.personnel_version,
    g.course_version,
  ).at;
  const days = [],
    fingerprints: string[] = [];
  const news: Record<number, Announcement> = {};
  let effective = false;
  for (
    let day = Math.max(starts, replay?.from ?? 1);
    day <= Math.min(180, g.last, endsExclusive - (builtin && !replay ? 0 : 1));
    day++
  ) {
    const active = day < endsExclusive;
    const index = day - starts,
      post = translations[index];
    const course = await courseAt(c, groupId, day);
    const key = checksum(course);
    if (post && !builtin && !references.has(key)) {
      const source = await resources(c, state, course);
      const resolvers = new Map<number, Resolver>();
      for (const m of members)
        resolvers.set(
          m.variant_no,
          (
            await variables(
              c,
              { ...state, material: course },
              source.rows,
              m.id,
            )
          ).value,
        );
      references.set(key, { source, resolvers });
    }
    const projected = { client: c, course, cache: new Map() };
    const slot = post
      ? calendar.find((n) => n.day_number === day && !n.company)
      : null;
    if (
      post &&
      (!slot ||
        course.deliveries?.[0]?.changes.some(
          (ch) => ch.sheet === "News" && ch.fields.id === String(slot.id),
        ))
    )
      throw new ScenarioError("SLOT", "translations." + index, 422, index + 1);
    if (slot) news[day] = { id: slot.id, byVariant: {} };
    const ranges = {
      before: [Infinity, 0],
      after: [Infinity, 0],
      hidden: [Infinity, 0],
      payChanged: [Infinity, 0],
    };
    for (const member of members) {
      const variant = member.variant_no;
      const snapshot = await marketSnapshot(
        day,
        variant,
        groupId,
        locale,
        true,
        g.course_version,
        projected,
      );
      const companyIds =
        rules.companyIds === "all"
          ? ([...snapshot.companies.keys()] as string[])
          : rules.companyIds;
      if (
        !companyIds.length ||
        companyIds.some((id) => !snapshot.companies.has(id))
      )
        throw new ScenarioError("FIELD", "rules.companyIds", 422, index + 1);
      const jobs = applyMarkets(
        (await snapshot.vacancies()) as Listing[],
        concurrent,
        day,
      ).sort((a, b) => Buffer.compare(Buffer.from(a.id), Buffer.from(b.id)));
      const result = active
        ? scenarioMarket(jobs, { ...rules, companyIds }, day)
        : { jobs, requested: 0, hidden: 0, payChanged: 0 };
      const before = jobs.map(listing),
        after = result.jobs.map(listing);
      let replacement = null;
      if (post && slot) {
        const reader =
          variant === selected.variant_no
            ? at
            : semesterVariant(
                g.snapshot,
                member,
                g.personnel_version,
                g.course_version,
              ).at;
        const article = newsSlot(
          day,
          locale,
          g.origin,
          variant,
          personalCourse(
            course,
            { variant, countryAt: (n) => reader(n).country },
            day,
          ),
          calendar,
          [],
        );
        if (builtin && changed) {
          replacement = {
            before: article,
            after: newsSlot(
              day,
              locale,
              g.origin,
              variant,
              personalCourse(
                course,
                { variant, countryAt: (n) => reader(n).country },
                day,
              ),
              changed,
              proposed,
            ),
          };
          effective = true;
        } else {
          const {
            source: { selectable, rows },
            resolvers,
          } = references.get(key)!;
          const value = render(
            post,
            index,
            day,
            selectable,
            rows.Jobs,
            resolvers.get(variant)!,
            result.jobs,
            g.origin,
          );
          news[day].byVariant[variant] = value;
          if (!effective) {
            effective = locales.some((language) => {
              const existing =
                language === locale
                  ? article
                  : newsSlot(
                      day,
                      language,
                      g.origin,
                      variant,
                      personalCourse(
                        course,
                        { variant, countryAt: (n) => reader(n).country },
                        day,
                      ),
                      pressFor(language),
                      [],
                    );
              return (
                existing.title !== value[language].title ||
                existing.content !== value[language].body
              );
            });
          }
          replacement = {
            before: article,
            after: {
              ...article,
              title: value[locale].title,
              content: value[locale].body,
            },
          };
        }
      }
      if (result.hidden || result.payChanged) effective = true;
      if (active)
        dependencies.push(
          checksum([
            day,
            member.id,
            jobs.filter((j) => targets(rules, j)).map(listing),
            replacement?.after,
          ]),
        );
      fingerprints.push(
        checksum([
          day,
          member.id,
          variant,
          key,
          active ? jobs.filter((j) => targets(rules, j)).map(listing) : [],
          replacement,
        ]),
      );
      const counts = {
        before: before.length,
        after: after.length,
        hidden: result.hidden,
        payChanged: result.payChanged,
      };
      for (const key of Object.keys(counts) as (keyof typeof counts)[]) {
        ranges[key][0] = Math.min(ranges[key][0], counts[key]);
        ranges[key][1] = Math.max(ranges[key][1], counts[key]);
      }
      if (member.id === selected.id)
        days.push({
          date: courseDate(g.origin, day),
          day,
          active,
          ranges,
          before,
          after,
          requested: result.requested,
          hidden: result.hidden,
          payChanged: result.payChanged,
          news: replacement,
        });
    }
  }
  const affectedWorks = (
    await c.query(
      `select distinct h.id,h.template,h.spec->>'title' as title,r.day from homework h join homework_release r on h.id=r.homework_id join release_variant v on v.homework_id=h.id where v.assignment_id=any($1::uuid[]) and exists(select from release_input i where i.homework_id=h.id) order by h.id`,
      [wholeGroup ? members.map((m) => m.id) : [assignmentId]],
    )
  ).rows.map((w) => ({
    id: w.id,
    title: localizedCase(w.template, locale).title ?? w.title,
    date: courseDate(g.origin, w.day),
  }));
  const paused = !!(
    await c.query(
      "select 1 from campus.controls where group_id=$1 and day=$2 and hold",
      [groupId, g.day],
    )
  ).rowCount;
  const digest = checksum([
    groupId,
    assignmentId,
    locale,
    state.parent.id,
    g.day,
    g.last,
    g.course_version,
    g.personnel_version,
    request.replaceRunId,
    members.map((m) => [m.id, m.signature, m.variant_no]),
    versionId,
    starts,
    endsExclusive,
    fingerprints,
    news,
    paused,
    affectedWorks,
  ]);
  // The compact confirmation contains just the revision and preview ID. Both are recomputed.
  const inputRevision = Buffer.from(
    JSON.stringify({
      assignmentId,
      locale,
      startDay: starts,
      replaceRunId: request.replaceRunId,
      digest,
    }),
  ).toString("base64url");
  const data = {
    groupId,
    versionId,
    assignmentId,
    locale,
    starts,
    endsExclusive,
    paused,
    firstDate: courseDate(g.origin, starts),
    lastDate: courseDate(g.origin, endsExclusive - 1),
    days,
    affectedWorks,
    memberCount: members.length,
    variant: Number(selected.variant_no),
    startDay: starts,
    replaceRunId: request.replaceRunId,
    termEnd,
    warnings: [
      ...(!inTerm ? ["TERM"] : []),
      ...(paused ? ["PAUSED"] : []),
      ...(!effective ? ["EMPTY"] : []),
    ],
    before: days[0]?.before,
    after: days[0]?.after,
    canStart: effective && inTerm,
    inputRevision,
  };
  return {
    preview: {
      ...data,
      previewId: checksum([inputRevision, dependencies, effective, inTerm]),
    },
    news: builtin ? {} : news,
    dependencies: checksum(dependencies),
  };
}

export async function previewScenario(
  c: PoolClient,
  user: string,
  body: unknown,
) {
  const cmd = parse(previewSchema, body);
  const state = await scenarioGroup(c, user, cmd.groupId);
  return (await calculate(c, user, state, cmd)).preview;
}
export type ScenarioPreview = Awaited<ReturnType<typeof previewScenario>>;

const compact = confirm.omit({
  assignmentId: true,
  startDay: true,
  locale: true,
  replaceRunId: true,
});
function confirmation(body: unknown) {
  const short = compact.safeParse(body);
  if (!short.success) return parse(confirm, body);
  let values;
  try {
    values = JSON.parse(
      Buffer.from(short.data.inputRevision, "base64url").toString(),
    );
  } catch {
    throw new ScenarioError("FIELD", "inputRevision");
  }
  const { assignmentId, locale, startDay, replaceRunId } = values ?? {};
  return parse(confirm, {
    ...short.data,
    assignmentId,
    locale,
    startDay,
    replaceRunId,
  });
}
export async function startScenario(
  c: PoolClient,
  user: string,
  body: unknown,
  legacy = false,
) {
  const cmd = confirmation(body);
  const state = await scenarioGroup(c, user, cmd.groupId, true);
  return recorded(c, user, "start", cmd, async () => {
    let versionId = cmd.versionId;
    if (versionId !== builtinId) {
      const latest = (
        await c.query(
          "select now.id from scenario_version old join scenario_template t on old.template_id=t.id join scenario_version now on now.template_id=t.id and now.revision=t.current_revision where old.id=$1 and t.owner_id=$2 and not t.builtin for update of t",
          [versionId, user],
        )
      ).rows[0];
      if (!latest) throw new ScenarioError("MISSING", "versionId", 404);
      versionId = latest.id;
    }
    if (versionId !== cmd.versionId || cmd.startDay < state.g.day) {
      const fresh = await calculate(c, user, state, {
        ...cmd,
        versionId,
        startDay: Math.max(cmd.startDay, state.g.day),
      }).catch((e) => {
        if (!(e instanceof ScenarioError)) throw e;
      });
      throw new ScenarioError(
        "STALE",
        "previewId",
        409,
        undefined,
        undefined,
        fresh?.preview,
      );
    }
    const { preview, news } = await calculate(c, user, state, cmd, true);
    if (
      preview.previewId !== cmd.previewId ||
      (!legacy && preview.inputRevision !== cmd.inputRevision)
    )
      throw new ScenarioError(
        "STALE",
        "previewId",
        409,
        undefined,
        undefined,
        preview,
      );
    if (!preview.canStart) throw new ScenarioError("EMPTY", "rules");
    const stored =
      versionId === builtinId ? await builtinVersion(c, user) : versionId;
    const {
      rows: [{ id }],
    } = await c.query(
      `insert into scenario_run(version_id,group_id,starts,ends_exclusive,input_revision,actor_id,request_id,news)
        values($1,$2,$3,$4,$5,$6,$7,$8) returning id`,
      [
        stored,
        cmd.groupId,
        preview.starts,
        preview.endsExclusive,
        preview.inputRevision,
        user,
        cmd.requestId,
        JSON.stringify(news),
      ],
    );
    if (cmd.replaceRunId)
      await c.query(
        "insert into scenario_replacement(previous_id,next_id,effective_day) values($1,$2,$3)",
        [cmd.replaceRunId, id, cmd.startDay],
      );
    return {
      id,
      versionId,
      starts: preview.starts,
      endsExclusive: preview.endsExclusive,
    };
  });
}

// Run against the immutable version even if the owner has since edited the template.
async function replayRun(
  c: PoolClient,
  user: string,
  state: Group,
  run: Period,
  from: number,
  member?: string,
) {
  const assignmentId =
    member ??
    (
      await c.query(
        "select id from study_assignments where group_id=$1 order by id limit 1",
        [state.g.id],
      )
    ).rows[0]?.id;
  if (!assignmentId) return;
  return calculate(
    c,
    user,
    state,
    {
      groupId: state.g.id,
      versionId: run.versionId,
      assignmentId,
      startDay: run.starts,
      locale: "ru",
    },
    false,
    { run, from, member },
  );
}
export async function enrollScenarios(
  c: PoolClient,
  groupId: string,
  member: string,
) {
  const list = (await periods(c, groupId, 1)).filter(
    (r) => !r.builtin && r.translations.length,
  );
  if (!list.length) return;
  const user = (
    await c.query("select teacher_id from study_groups where id=$1", [groupId])
  ).rows[0].teacher_id;
  const state = await scenarioGroup(c, user, groupId);
  for (const r of list) {
    const result = await replayRun(c, user, state, r, r.starts, member);
    if (!result) continue;
    const variant = result.preview.variant;
    const articles = Object.fromEntries(
      Object.entries(result.news).map(([day, n]) => [
        day,
        n.byVariant[variant],
      ]),
    );
    await c.query(
      "insert into scenario_member_news(run_id,assignment_id,variant,articles) values($1,$2,$3,$4)",
      [r.id, member, variant, JSON.stringify(articles)],
    );
  }
}

// Compare only resources actually used by the run, inside the publication transaction.
export async function guardPublication(
  c: PoolClient,
  user: string,
  id: string,
  from: number,
) {
  const list = await periods(c, id, from);
  if (!list.length) return;
  const compute = async () => {
    const state = await scenarioGroup(c, user, id);
    const values = [];
    for (const r of list)
      values.push((await replayRun(c, user, state, r, from))?.dependencies);
    return checksum(values);
  };
  const prior = await compute();
  return async () => {
    try {
      if (prior === (await compute())) return;
    } catch (e) {
      if (!(e instanceof ScenarioError)) throw e;
    }
    throw new MaterialError(409, "scenario", "CONFLICT");
  };
}
