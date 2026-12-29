import { courseAt } from "./course-data";
import { crises } from "./crisis";
import { tablesFor } from "../homework-builder";
import { lockAttempt } from "./homework-decisions";
import { laborKey, laborTask, LaborSourceError } from "./labor-task";
import { mediaTask, mediaKey, MediaSourceError } from "./media-task";
import { courseDate } from "../course-calendar";
import {
  capture,
  checksum,
  inEdition,
  languages,
  loadSources,
  MissingEdition,
  saveSources,
  storeSourceRows,
  type Sources,
} from "./release-data";
import { createHash, createHmac, randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { z } from "zod";
import {
  eligibility,
  submissionMode,
  releaseGate,
  type CatalogSpec,
} from "../homework-catalog";
import type { Group, Entry } from "../curriculum";
import { groupDay, groupOrigin, StudyError, today } from "./study";
import { countryKey, countryTask, CountrySourceError } from "./country-task";
import { catalogue, issuedSpec, localizedCase } from "./homework-catalog";
import { aventaKey, aventaSpec, aventaTask } from "./aventa-task";
import { courseRules, semesterVariant } from "./semester-variant";
import { bank, legacyProperty } from "./tasks";
import { introCases } from "./intro";
import { cabinet } from "./personnel";
import { prepare, freezeWithClient, resolver } from "./mixed";
import { columns, project, shared } from "./builder-data";
import { compile } from "./builder";
import type { Country, Person } from "./politics-snapshot";
import { transaction } from "./db";

export const groupSQL = `select g.id,g.name,g.term,${groupDay} as day,g.personnel_version as version,${groupOrigin}::text as origin,t.starts::text as start,t.ends::text as "end",${today}::text as today from study_groups g join study_terms t on t.id=g.term where g.teacher_id=$1 and t.ends>=${today}`;
const fields = {
  group: z.uuid(),
  template: z.string().min(1).max(120),
  templateVersion: z.string().min(1).max(120),
  due: z.iso.date(),
  note: z.string().trim().max(2000).default(""),
};
export const previewSchema = z.strictObject({
  ...fields,
  assignment: z.uuid().optional(),
});
export const publishSchema = z.strictObject({
  ...fields,
  action: z.literal("publish"),
  templateVersion: fields.templateVersion.optional(),
  requestId: z.uuid().optional(),
  previewId: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
});
type Publish = z.infer<typeof publishSchema>;
type Params = Pick<
  Publish,
  "template" | "templateVersion" | "note" | "due" | "group"
>;
type Member = {
  id: string;
  login: string;
  variant_no: number;
  changes: Person[];
  signature: string;
};
const digest = (v: unknown) =>
  createHash("sha256").update(JSON.stringify(v)).digest("hex");
export class ReleaseError extends StudyError {
  constructor(
    public code: string,
    message: string,
    public path: string,
    status = 409,
    public missingSources: string[] = [],
  ) {
    super(status, message);
  }
}
function stale(): never {
  throw new ReleaseError(
    "STALE_PREVIEW",
    "Данные изменились. Обновите предпросмотр и список получателей.",
    "previewId",
  );
}
async function owned(
  c: PoolClient,
  user: string,
  id: string,
  lock: boolean,
): Promise<Group> {
  const g = (
    await c.query(
      groupSQL + " and g.id=$2" + (lock ? " for update of g" : ""),
      [user, id],
    )
  ).rows[0];
  if (!g)
    throw new ReleaseError(
      "GROUP_NOT_FOUND",
      "Группа недоступна",
      "group",
      404,
    );
  return g;
}
async function selectTask(c: PoolClient, user: string, p: Params) {
  const t = (await catalogue(c, user)).find((t) => t.id === p.template);
  if (!t)
    throw new ReleaseError(
      "TEMPLATE_NOT_FOUND",
      "Задание недоступно",
      "template",
      404,
    );
  if (p.templateVersion && p.templateVersion !== t.templateVersion) stale();
  return t;
}
function hasLocalizedKey(t: CatalogSpec) {
  return t.id === countryTask || t.id === mediaTask || t.id === laborTask;
}
function calculationVersion(t: CatalogSpec) {
  return hasLocalizedKey(t) || t.definition?.ruleVersion === 2 ? 2 : 1;
}
function validate(g: Group, t: CatalogSpec, p: Params) {
  const errors = eligibility(t, g.day, g.version, g.origin);
  if (errors.length)
    throw new ReleaseError(
      "MISSING_SOURCES",
      errors.join(". "),
      "template",
      409,
      errors,
    );
  if (p.due < g.today || p.due < g.start || p.due > g.end)
    throw new ReleaseError(
      "INVALID_DUE",
      "Выберите действующий срок в пределах семестра",
      "due",
    );
}
async function checkMember(
  m: Member,
  country: Country,
  t: CatalogSpec,
  g: Pick<Group, "id" | "version" | "origin">,
  dataset: Sources["dataset"],
  lang: string,
  courseVersion: number,
  sources: Sources,
) {
  const id = t.systemCheck ?? t.id;
  const day = t.lastDay ?? t.worldDay ?? 1;
  const semester = semesterVariant(
    country,
    m,
    t.personnelVersion ?? g.version,
    courseVersion,
  );
  const { country: current, history } = semester.at(day);
  const { people } = current;
  if (id === laborTask) {
    if (!g.origin) throw new LaborSourceError("date");
    return laborKey(
      sources,
      g.origin,
      g.id,
      semester.variant,
      courseVersion,
      lang,
    );
  }
  if (id === mediaTask) {
    if (!g.origin) throw new MediaSourceError("date");
    return mediaKey(
      sources,
      g.origin,
      semester.variant,
      (d) => semester.at(d).country,
      lang,
    );
  }
  if (id === countryTask) {
    if (!g.origin) throw new CountrySourceError("date");
    return {
      ...countryKey(current, sources, g.origin, day, lang),
      ratios: undefined,
    };
  }
  if (id === aventaTask)
    return aventaKey(
      lang,
      g.origin!,
      g.id,
      semester.variant,
      current,
      semester.at,
    );
  const ref = cabinet(country.people, t);
  const snapshot = { ...country, people: ref.people };
  const task = [...bank, legacyProperty, ...introCases].find(
    (x) => x.spec.id === id,
  );
  const d = t.definition;
  let expected: (string | number)[] = [];
  if (task) expected = task.compute(people, snapshot);
  else if (d?.version === 2 && d.metrics.length) {
    if (!dataset || Array.isArray(dataset)) throw new MissingEdition();
    const compiled = prepare(d, snapshot, dataset, ref.history);
    if (compiled.measure) {
      const metrics = compiled.measure(people, history, m.variant_no);
      return {
        metrics,
        proof: {
          version: d.ruleVersion,
          date: courseDate(g.origin!, day),
          rules: d.metrics.map((rule, i) => ({
            ...rule,
            unit: metrics[i].unit,
            deduplicate:
              rule.op === "countDistinct"
                ? "value"
                : rule.op === "leaders"
                  ? "row/value"
                  : "row",
          })),
          formulas: d.formulas,
          facts: t.facts ?? [],
        },
        ratios: undefined,
        labels: t.fields.map((f) => f.label),
        expected: metrics.map((m) => m.value),
        facts: [
          ...metrics.flatMap((m) =>
            m.reason ? [m.label + " · " + m.reason] : [],
          ),
          ...(t.facts ?? []).map((f) =>
            [f.statement, f.source, f.explanation].join(" · "),
          ),
        ],
      };
    }
    expected = compiled.compute(people, history, m.variant_no);
  } else if (d?.version === 1) {
    const table = Array.isArray(dataset)
      ? dataset
      : project(snapshot, people, d.source);
    expected = compile(d, columns(table)).compute(table, people);
  }
  if (
    (!expected.length && !t.facts?.length) ||
    expected.some((v) => typeof v === "number" && !Number.isFinite(v))
  )
    throw Error("key");
  return {
    expected,
    ratios: undefined,
    facts:
      t.facts?.map((f) => [f.statement, f.source, f.explanation].join(" · ")) ??
      [],
  };
}
async function calculationDataset(
  c: PoolClient,
  group: string,
  t: CatalogSpec,
  original: Sources["dataset"],
  country: Country,
) {
  const day = t.worldDay ?? t.lastDay ?? 1;
  if (t.definition?.version === 2) {
    const tables = tablesFor(t.definition);
    const fresh = await freezeWithClient(c, tables, day, "ru", group);
    if (original && !Array.isArray(original)) {
      const current = resolver(country, country.people, fresh);
      const prior = resolver(country, country.people, original);
      for (const table of tables) {
        if (!current(table).length) {
          (fresh.emptyColumns ??= {})[table] = columns(prior(table)).map(
            (col) => ({ ...col, values: [] }),
          );
        }
      }
    }
    return fresh;
  }
  if (t.definition?.version === 1)
    return shared(
      t.definition.source,
      c,
      day,
      await crises(group, day, c),
      await courseAt(c, group, day),
    );
  return original;
}
async function inspect(
  c: PoolClient,
  g: Group,
  t: CatalogSpec,
  p: Params,
  lang: string,
  legacyBaseline = false,
) {
  const members: Member[] = (
    await c.query(
      "select a.id,a.variant_no,a.changes,a.signature,u.login from study_assignments a join users u on u.id=a.student_id where a.group_id=$1 order by a.variant_no,a.id",
      [g.id],
    )
  ).rows;
  if (!members.length)
    throw new ReleaseError(
      "EMPTY_GROUP",
      "В группе пока нет студентов",
      "group",
    );
  const {
    snapshot,
    dataset: originalDataset,
    scenarios,
    controls,
    course_version,
  } = (
    await c.query(
      `select snapshot,(select course_version from study_groups where id=$2) course_version,
 (select dataset from homework_templates where id::text=$3) dataset,
 (select jsonb_agg(s order by starts,scenario) from scenario_crises s where group_id=$2) scenarios,
 (select jsonb_agg(s order by day) from campus.controls s where group_id=$2) controls
 from study_terms where id=$1`,
      [g.term, g.id, t.id],
    )
  ).rows[0];
  const first = t.firstDay ?? 1,
    last = t.lastDay ?? 1;
  const dataset = legacyBaseline
    ? originalDataset
    : await calculationDataset(c, g.id, t, originalDataset, snapshot);
  const { sources, hashes } = await capture(c, g.id, last, snapshot, dataset);
  const conditions = Object.fromEntries(
    languages.map((locale) => [
      locale,
      {
        ...issuedSpec(t),
        ...localizedCase(t.id, locale),
        ...(t.id === aventaTask
          ? { ...aventaSpec(locale, g.origin), caseStart: g.origin }
          : {}),
      },
    ]),
  );
  const revision = checksum([t, conditions, g.version]);
  const rules = courseRules(course_version, last);
  const versions = {
    rules,
    calculation: calculationVersion(t),
    first,
    last,
    origin: g.origin,
    hashes,
    revision,
    input: checksum([revision, hashes, rules, g.version, g.origin]),
    dates: Array.from({ length: last - first + 1 }, (_, i) => ({
      day: first + i,
      course: rules.course,
      runs: sources.scenarios.filter(
        (r) => r.starts <= first + i && r.ends > first + i,
      ),
    })),
    template: t.templateVersion,
    day: g.day,
    personnel: g.version,
    roster: digest(members),
    materials: digest([t, hashes, controls]),
    scenarios: digest(scenarios),
  };
  const keys = [];
  for (const m of members) {
    try {
      keys.push(
        await inEdition(sources, c, () =>
          checkMember(
            m,
            snapshot,
            t,
            g,
            dataset,
            lang,
            course_version,
            sources,
          ),
        ),
      );
    } catch (e) {
      if (e instanceof LaborSourceError) {
        const reason = "Нет данных архива за " + e.date;
        throw new ReleaseError("MISSING_SOURCES", reason, "template", 409, [
          reason,
        ]);
      }
      if (e instanceof CountrySourceError || e instanceof MediaSourceError) {
        const reason =
          "Нет обязательных данных за день " + last + " · " + e.message;
        throw new ReleaseError("MISSING_SOURCES", reason, "template", 409, [
          reason,
        ]);
      }
      if (e && typeof e === "object" && "code" in e) throw e;
      const reason = "Недоступны данные варианта " + m.variant_no;
      throw new ReleaseError("INVALID_VARIANT", reason, "assignment", 409, [
        reason,
      ]);
    }
  }
  const previewId = createHmac("sha256", process.env.NEXTAUTH_SECRET!)
    .update(
      JSON.stringify([g.id, g.origin, g.term, g.name, p.due, p.note, versions]),
    )
    .digest("hex");
  return { members, keys, versions, previewId, sources, conditions };
}
export async function previewRelease(
  user: string,
  p: z.infer<typeof previewSchema>,
  lang: string,
) {
  return transaction(async (c) => {
    await c.query("set transaction isolation level repeatable read, read only");
    const g = await owned(c, user, p.group, false);
    const t = await selectTask(c, user, p);
    validate(g, t, p);
    const { members, keys, versions, previewId } = await inspect(
      c,
      g,
      t,
      p,
      lang,
    );
    const i = p.assignment
      ? members.findIndex((m) => m.id === p.assignment)
      : 0;
    if (i < 0)
      throw new ReleaseError(
        "ASSIGNMENT_NOT_FOUND",
        "Зачисление недоступно",
        "assignment",
        404,
      );
    const localized =
      lang === "ru"
        ? t
        : (await catalogue(c, user, lang)).find((x) => x.id === t.id)!;
    const spec = issuedSpec(localized);
    if (t.id === aventaTask) Object.assign(spec, aventaSpec(lang, g.origin));
    const labels = spec.fields.map((f) => f.label);
    if (spec.submissionMode === "single_pdf") spec.fields = [];
    return {
      group: g.name,
      recipients: members.length,
      due: p.due,
      previewId,
      versions,
      missingSources: [],
      assignment: members[i].id,
      members: members.map((m) => ({
        assignment: m.id,
        variant: m.variant_no,
        login: m.login,
      })),
      student: { spec, note: p.note },
      review: { labels, ...keys[i] },
      pendingRelease: !!t.pendingRelease,
    };
  });
}
const receipt = `homework_id as work,homework_id as id,recipients, due_at as "dueAt",template_version as version`;
// Both callers hold the group lock until the receipt and all keys commit.
export async function release(
  c: PoolClient,
  user: string,
  g: Group,
  t: CatalogSpec,
  p: Params,
  request: string,
  hash: string,
  previewId?: string,
  step?: Entry,
  prerequisite?: string,
) {
  validate(g, t, p);
  if (t.pendingRelease)
    throw new ReleaseError("RELEASE_PENDING", releaseGate, "template");
  const data = await inspect(c, g, t, p, "ru");
  if (previewId && previewId !== data.previewId) stale();
  const spec = {
    ...issuedSpec(t),
    ...(t.id === aventaTask ? { caseStart: g.origin } : {}),
  };
  const h = (
    await c.query(
      `insert into homework(group_id,plan_key,template,spec,note,due_at,optional,prerequisite,min_grade)
 values($1,$2,$3,$4,$5,(($6::date+1)::timestamp at time zone 'Europe/Moscow')-interval '1 microsecond',$7,$8,$9) on conflict do nothing returning id`,
      [
        g.id,
        step?.key,
        t.id,
        spec,
        p.note,
        p.due,
        step?.optional ?? false,
        prerequisite,
        step?.min,
      ],
    )
  ).rows[0];
  if (!h)
    throw new ReleaseError(
      "DUPLICATE_WORK",
      "Этот шаблон на эту дату уже назначен",
      "due",
    );
  await storeTemplate(c, t, data, g.version);
  const result = (
    await c.query(
      `insert into homework_release(homework_id,group_id,actor,origin,request_id,command_hash,template_version,day,issued_at,due_at,versions,recipients,template_id,revision)
 select id,group_id,$2,$3,$4,$5,$6,$7,published_at,due_at,$8,$9,template,$10 from homework where id=$1 returning ${receipt}`,
      [
        h.id,
        user,
        step ? "plan" : "manual",
        request,
        hash,
        t.templateVersion,
        g.day,
        data.versions,
        data.members.length,
        data.versions.revision,
      ],
    )
  ).rows[0];
  await saveSources(
    c,
    h.id,
    data.versions.last,
    data.sources,
    data.versions.hashes,
  );
  for (const [i, m] of data.members.entries())
    await saveMember(
      c,
      h.id,
      m,
      g,
      t,
      data.sources,
      data.versions,
      data.keys[i],
    );
  return result;
}

async function storeTemplate(
  c: PoolClient,
  t: CatalogSpec,
  data: Awaited<ReturnType<typeof inspect>>,
  personnel: number,
) {
  await c.query(
    `insert into template_version(template_id,revision,mode,conditions,rules,min_day,personnel_version)
    values($1,$2,$3,$4,$5,$6,$7) on conflict do nothing`,
    [
      t.id,
      data.versions.revision,
      t.submissionMode,
      data.conditions,
      t,
      t.issueDay ?? data.versions.last,
      personnel,
    ],
  );
}
type Version = Awaited<ReturnType<typeof inspect>>["versions"];
async function saveMember(
  c: PoolClient,
  work: string,
  m: Member,
  g: Pick<Group, "id" | "origin" | "version">,
  t: CatalogSpec,
  sources: Sources,
  v: Version,
  initial?: Awaited<ReturnType<typeof checkMember>>,
  keepExistingKey = false,
) {
  if (
    v.calculation !== calculationVersion(t) ||
    v.rules?.course !== 1 ||
    checksum(courseRules(v.rules.course, v.last)) !== checksum(v.rules) ||
    v.input !== checksum([v.revision, v.hashes, v.rules, g.version, g.origin])
  )
    throw new MissingEdition();
  const compute = (lang: string) =>
    inEdition(sources, c, () =>
      checkMember(
        m,
        sources.country,
        t,
        g,
        sources.dataset,
        lang,
        v.rules.course,
        sources,
      ),
    );
  const key = initial ?? (await compute("ru"));
  const pilot = (t.systemCheck ?? t.id) === aventaTask;
  const localized =
    pilot || hasLocalizedKey(t)
      ? { en: await compute("en"), zh: await compute("zh") }
      : {};
  const metrics = key.expected.map((value, i) => {
    const fraction = key.ratios?.[i];
    return {
      label: t.fields[i]?.label,
      value,
      unit: pilot
        ? i < 4
          ? "%"
          : i === 6 || i === 7
            ? "чел."
            : "KAT"
        : t.fields[i]?.label,
      ...(fraction ?? { numerator: value, denominator: 1 }),
    };
  });
  const calculation = {
    version: v.calculation,
    metrics: "metrics" in key ? key.metrics : metrics,
    sources: v.hashes,
    explanations: key.facts,
    proof: "proof" in key ? key.proof : (t.facts ?? []),
  };
  await c.query(
    `insert into release_variant (homework_id,assignment_id,group_id,variant_no,changes,signature,input_version) values ($1,$2,$3,$4,$5,$6,$7) on conflict (homework_id,assignment_id) do update set changes=excluded.changes,signature=excluded.signature,input_version=excluded.input_version`,
    [
      work,
      m.id,
      g.id,
      m.variant_no,
      JSON.stringify(m.changes),
      m.signature,
      v.input,
    ],
  );
  await c.query(
    `insert into review_key(homework_id,assignment_id,payload,localized,calculation) values($1,$2,$3,$4,$5) on conflict(homework_id,assignment_id) ${keepExistingKey ? "do nothing" : "do update set payload=excluded.payload,localized=excluded.localized,calculation=excluded.calculation"}`,
    [work, m.id, key, localized, calculation],
  );
}

// Group row locking serializes publication with enrolment. Recovery also locks
// the assignment so two students' tabs cannot build the same pair twice.
export async function completeAssignment(c: PoolClient, id: string) {
  await c.query("select pg_advisory_xact_lock(hashtext($1))", [
    "snapshot/" + id,
  ]);
  const { rows } = await c.query(
    `select a.id,a.variant_no,a.changes,a.signature,r.homework_id,r.group_id,coalesce(e.manifest,r.versions) versions,t.rules,t.conditions
 from study_assignments a join homework_release r using(group_id)
 left join homework_data_edition e on e.homework_id=r.homework_id and e.version=r.current_input
 left join template_version t on (r.template_id,r.revision)=(t.template_id,t.revision)
 where a.id=$1 and r.revision is not null and not exists(select from release_variant v where v.homework_id=r.homework_id and v.assignment_id=a.id)
 order by r.homework_id`,
    [id],
  );
  for (const row of rows) {
    const v: Version = row.versions;
    await c.query("savepoint edition");
    try {
      if (
        !row.rules ||
        v.revision !== checksum([row.rules, row.conditions, v.personnel])
      )
        throw new MissingEdition();
      const sources = await loadSources(c, row.homework_id, v.hashes);
      await saveMember(
        c,
        row.homework_id,
        row,
        { id: row.group_id, origin: v.origin, version: v.personnel },
        row.rules,
        sources,
        v,
      );
      await c.query(
        "update release_gap set restored=now() where homework_id=$1 and assignment_id=$2 and restored is null",
        [row.homework_id, id],
      );
    } catch (error) {
      await c.query("rollback to savepoint edition");
      if (!(error instanceof MissingEdition)) throw error;
      await c.query(
        "insert into release_gap(homework_id,assignment_id,group_id,started) values($1,$2,$3,now()) on conflict do nothing",
        [row.homework_id, id, row.group_id],
      );
    }
    await c.query("release savepoint edition");
  }
}
export async function recoverMissing(student: string) {
  await transaction(async (c) => {
    const { rows } = await c.query(
      `select distinct a.id from release_gap d join study_assignments a on a.id=d.assignment_id where a.student_id=$1 and restored is null order by a.id`,
      [student],
    );
    for (const row of rows) await completeAssignment(c, row.id);
  });
}
export async function releaseTransaction<T>(
  work: (c: PoolClient) => Promise<T>,
) {
  for (let i = 0; ; i++) {
    try {
      return await transaction(work);
    } catch (e) {
      if (
        i >= 2 ||
        !(
          e instanceof Error &&
          "code" in e &&
          ["40001", "40P01"].includes(String(e.code))
        )
      )
        throw e;
    }
  }
}
export async function publishRelease(user: string, p: Publish) {
  const request = p.requestId ?? randomUUID(),
    hash = digest(p);
  return releaseTransaction(async (c) => {
    const g = await owned(c, user, p.group, true);
    await c.query("select pg_advisory_xact_lock(hashtext($1))", [
      user + request,
    ]);
    const previous = (
      await c.query(
        `select command_hash,${receipt} from homework_release where actor=$1 and origin='manual' and request_id=$2`,
        [user, request],
      )
    ).rows[0];
    if (previous) {
      const { command_hash, ...result } = previous;
      if (command_hash !== hash)
        throw new ReleaseError(
          "REQUEST_REUSED",
          "Этот запрос уже выполнен с другими параметрами",
          "requestId",
        );
      return { result, status: 200 };
    }
    const t = await selectTask(c, user, p);
    validate(g, t, p);
    if (
      (hasLocalizedKey(t) || p.requestId || p.previewId || p.templateVersion) &&
      !(p.requestId && p.previewId && p.templateVersion)
    )
      throw new ReleaseError(
        "PREVIEW_REQUIRED",
        "Повторите предпросмотр перед выдачей",
        "previewId",
      );
    const result = await release(c, user, g, t, p, request, hash, p.previewId);
    return { result, status: p.requestId ? 201 : 200 };
  });
}

// Called inside the import transaction after validating and applying the new data.
export async function refreshReleasedWork(c: PoolClient, groupId: string) {
  const releases = await c.query(
    `select r.homework_id, coalesce(e.manifest,r.versions) versions,tv.rules
 from homework_release r join study_groups g on g.id=r.group_id
 join template_version tv on (tv.template_id,tv.revision)=(r.template_id,r.revision)
 left join homework_data_edition e on e.homework_id=r.homework_id and e.version=r.current_input
 where g.id=$1 order by r.homework_id for update of r`,
    [groupId],
  );
  if (!releases.rowCount) return;
  const {
    rows: [term],
  } = await c.query(
    "select t.snapshot from study_terms t join study_groups g on g.term=t.id where g.id=$1",
    [groupId],
  );
  for (const row of releases.rows) {
    const original = row.rules.definition
      ? (
          await c.query(
            "select dataset from homework_templates where id::text=$1",
            [row.rules.id],
          )
        ).rows[0]?.dataset
      : null;
    const previous: Version = row.versions;
    const { sources, hashes } = await capture(
      c,
      groupId,
      previous.last,
      term.snapshot,
      await calculationDataset(c, groupId, row.rules, original, term.snapshot),
    );
    const input = checksum([
      previous.revision,
      hashes,
      previous.rules,
      previous.personnel,
      previous.origin,
    ]);
    if (input === previous.input) continue;
    const next = { ...previous, input, hashes };
    await storeSourceRows(c, next.last, sources, hashes);
    await c.query(
      "insert into homework_data_edition values ($1,$2,$3) on conflict do nothing",
      [row.homework_id, input, next],
    );
    const members = await c.query(
      `select a.id,a.variant_no,a.changes,a.signature from release_variant v join study_assignments a on a.id=v.assignment_id where v.homework_id=$1 order by a.id`,
      [row.homework_id],
    );
    for (const m of members.rows) {
      await lockAttempt(c, row.homework_id, m.id, groupId);
      if (await hasSubmission(c, row.homework_id, m.id)) continue;
      await saveMember(
        c,
        row.homework_id,
        m,
        { id: groupId, origin: next.origin, version: next.personnel },
        row.rules,
        sources,
        next,
      );
    }
    await c.query(
      "update homework_release set current_input=$2 where homework_id=$1",
      [row.homework_id, input],
    );
  }
}

// Capture the edition actually available just before an import for older works
// which predate versioned releases. Keep any existing submission's review key.
export async function archiveLegacyWork(c: PoolClient, groupId: string) {
  const legacy = await c.query(
    `select h.*,g.teacher_id,b.definition from homework h join study_groups g on g.id=h.group_id
  left join homework_release r on r.homework_id=h.id
  left join homework_templates b on b.id::text=h.template and b.teacher_id=g.teacher_id
  where h.group_id=$1 and r.revision is null order by h.id`,
    [groupId],
  );
  if (!legacy.rowCount) return;
  const teacher = legacy.rows[0].teacher_id;
  const g = await owned(c, teacher, groupId, true);
  const tasks = await catalogue(c, teacher, "ru", true);
  for (const h of legacy.rows) {
    const template = tasks.find((t) => t.id === h.template);
    const t: CatalogSpec = {
      ...template,
      ...h.spec,
      id: h.template,
      definition: template?.definition ?? h.definition,
      submissionMode: submissionMode({ ...h.spec, id: h.template }),
      templateVersion: template?.templateVersion ?? h.template,
      lastDay: h.spec.lastDay ?? h.spec.worldDay ?? template?.lastDay ?? 1,
    };
    const p = {
      group: groupId,
      template: h.template,
      due: g.today,
      note: h.note,
    };
    const data = await inspect(c, g, t, p, "ru", true);
    await storeTemplate(c, t, data, g.version);
    const v = data.versions;
    await c.query(
      `insert into homework_release(homework_id,group_id,actor,origin,request_id,command_hash,template_version,day,issued_at,due_at,versions,recipients,template_id,revision,current_input)
      select id,group_id,$2,'manual',gen_random_uuid(),$3,$4,$5,published_at,due_at,$6,$7,template,$8,$9 from homework where id=$1
      on conflict(homework_id) do update set template_id=excluded.template_id,revision=excluded.revision,current_input=excluded.current_input`,
      [
        h.id,
        teacher,
        checksum(h.id),
        t.templateVersion,
        g.day,
        v,
        data.members.length,
        v.revision,
        v.input,
      ],
    );
    await saveSources(c, h.id, v.last, data.sources, v.hashes);
    await c.query(
      "insert into homework_data_edition values ($1,$2,$3) on conflict do nothing",
      [h.id, v.input, v],
    );
    for (const [i, m] of data.members.entries()) {
      await lockAttempt(c, h.id, m.id, groupId);
      const submitted = await hasSubmission(c, h.id, m.id);
      await saveMember(
        c,
        h.id,
        m,
        g,
        t,
        data.sources,
        v,
        data.keys[i],
        submitted,
      );
    }
  }
}
async function hasSubmission(c: PoolClient, work: string, assignment: string) {
  return Boolean(
    (
      await c.query(
        "select 1 from homework_attempts where homework_id=$1 and assignment_id=$2 and submitted_at is not null limit 1",
        [work, assignment],
      )
    ).rowCount,
  );
}
