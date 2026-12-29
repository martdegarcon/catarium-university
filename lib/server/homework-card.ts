import { exerciseText } from "./exercise-text";
import { rounded } from "./measure";
import { db } from "./db";
import { countryTask, energyId, productionMonth } from "./country-task";
import { loadSources, MissingEdition } from "./release-data";
import { semesterVariant } from "./semester-variant";
import { StudyError } from "./study";

// Only the inputs frozen for this release can supply the register behind the figures.
export async function countryArchive(
  work: string,
  lang: string,
  versions: {
    hashes: Record<string, string>;
    last: number;
    origin: string;
    personnel: number;
    rules: { course: number };
  },
  variant: Parameters<typeof semesterVariant>[1],
) {
  const sources = await loadSources(db(), work, versions.hashes);
  const people = semesterVariant(
    sources.country,
    variant,
    versions.personnel,
    versions.rules.course,
  ).at(versions.last).country.people;
  const companies = new Map(
    sources.companies.map((c) => [
      String(c.id),
      String(c["name_" + lang] ?? c.name),
    ]),
  );
  const { records } = productionMonth(
    sources.production,
    versions.origin,
    versions.last,
  );
  return {
    people: people.map((p) => ({
      id: p.uuid,
      name: p.name,
      staff: p.ministries.some(
        (m) => m.is_active && m.ministry_uuid === energyId,
      ),
      universities: p.education.flatMap((e) =>
        e.university_uuid && e.university?.is_foreign === false
          ? [{ id: e.university_uuid, name: e.university.name }]
          : [],
      ),
    })),
    production: [...records].map(([id, r]) => ({
      id,
      revision: r.revision,
      company: companies.get(r.company),
      funding: rounded(r.amount),
      partners: [...r.partners].map(([k, relation]) =>
        [
          companies.get(k),
          relation === "Перевозка нефти"
            ? lang === "en"
              ? "Oil transportation"
              : lang === "zh"
                ? "石油运输"
                : relation
            : relation,
        ].join(" · "),
      ),
    })),
  };
}

export async function homeworkCard(
  work: string,
  assignment: string,
  user: string,
  locale: string,
) {
  const lang = locale === "en" || locale === "zh" ? locale : "ru";
  const {
    rows: [row],
  } = await db().query(
    `select h.group_id,h.template,h.spec,b.definition,b.dataset,
 case when r.revision is null then t.snapshot end snapshot,a.variant_no,a.changes,a.signature,g.course_version,g.personnel_version,
 h.due_at,h.note,r.revision,coalesce(e.manifest,r.versions) versions,tv.conditions->($4::text) as condition,
 v.variant_no as pinned,v.changes as pinned_changes,v.signature as pinned_signature,
 case when r.revision is not null then coalesce(k.localized->($4::text),k.payload) else k.payload end payload,
 coalesce((select json_agg((to_jsonb(p)-'method_points'-'analysis_points')||jsonb_build_object('late',p.submitted_at>h.due_at,'files',coalesce(
 (select json_agg(json_build_object('id',f.id,'name',f.name,'size',octet_length(f.content)) order by f.name,f.id)
 from homework_files f where f.homework_id=p.homework_id and f.assignment_id=p.assignment_id and f.attempt=p.attempt),'[]'::json)) order by p.attempt desc)
 from homework_attempts p where p.homework_id=h.id and p.assignment_id=a.id and p.submitted_at is not null),'[]'::json) attempts
 from homework h join study_groups g on g.id=h.group_id join study_terms t on t.id=g.term
 join study_assignments a on a.group_id=g.id
 left join homework_templates b on b.id::text=h.template and b.teacher_id=g.teacher_id
 left join homework_release r on r.homework_id=h.id
 left join template_version tv on (r.template_id,r.revision)=(tv.template_id,tv.revision)
 left join release_variant v on v.homework_id=h.id and v.assignment_id=a.id
 left join homework_data_edition e on e.homework_id=h.id and e.version=v.input_version
 left join review_key k on k.homework_id=h.id and k.assignment_id=a.id
 where h.id=$1 and a.id=$2 and g.teacher_id=$3`,
    [work, assignment, user, lang],
  );
  if (!row) return null;
  const unavailable = () =>
    new StudyError(409, "Данные работы временно недоступны");
  if (row.revision && (!row.payload || !row.pinned_signature || !row.condition))
    throw unavailable();
  let country;
  if (row.revision && row.template === countryTask) {
    try {
      country = await countryArchive(work, lang, row.versions, {
        variant_no: row.pinned,
        changes: row.pinned_changes,
        signature: row.pinned_signature,
      });
    } catch (e) {
      if (e instanceof MissingEdition) throw unavailable();
      throw e;
    }
  }
  const card = {
    work,
    assignment,
    variant: row.pinned ?? row.variant_no,
    due_at: row.due_at,
    note: row.note,
    spec: exerciseText(row.condition ?? row.spec, lang),
    attempts: row.attempts,
    version: row.versions?.input,
    country,
  };
  return { row, card };
}
