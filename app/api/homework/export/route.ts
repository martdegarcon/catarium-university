import { savedInputs, MissingEdition } from "@/lib/server/release-data";
import { semesterVariant } from "@/lib/server/semester-variant";
import { isSourceTable } from "@/lib/my-data";
import { displayResolver, exportRows } from "@/lib/server/registry-export";
import { tableName, tablesFor } from "@/lib/homework-builder";
import { db } from "@/lib/server/db";
import { project, type Row } from "@/lib/server/builder-data";
import { bank } from "@/lib/server/tasks";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/server/auth";
import { countryFor } from "@/lib/server/politics";
export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return new Response(null, { status: 401 });
  const locale = new URL(req.url).searchParams.get("locale") ?? "ru";
  const work = new URL(req.url).searchParams.get("work");
  let records: Row[];
  let filename = "catarium";
  if (work) {
    const assignment = new URL(req.url).searchParams.get("assignment");
    if (assignment !== null && !z.uuid().safeParse(assignment).success)
      return new Response(null, { status: 400 });
    if (!z.uuid().safeParse(work).success)
      return new Response(null, { status: 400 });
    const {
      rows: [r],
    } = await db().query(
      `select a.id as assignment,h.template,h.spec,b.definition,b.dataset,t.snapshot,a.variant_no,a.changes,a.signature,g.course_version,g.personnel_version from homework h left join homework_templates b on b.id::text=h.template join study_assignments a on a.group_id=h.group_id join study_terms t on t.id=a.term join study_groups g on g.id=h.group_id where h.id=$1 and (($3::uuid is null and a.student_id=$2 and not exists(select from course_locks where work=h.id and assignment=a.id)) or (a.id=$3 and g.teacher_id=$2 and (b.teacher_id=$2 or h.spec ? 'intro' or h.template=any($4::text[]))))`,
      [work, session.user.id, assignment, bank.map((task) => task.spec.id)],
    );
    if (!r) return new Response(null, { status: 404 });
    try {
      Object.assign(r, await savedInputs(db(), work, r.assignment));
    } catch (error) {
      if (error instanceof MissingEdition)
        return new Response(null, { status: 409 });
      throw error;
    }
    const {
      country: { people },
      history,
    } = semesterVariant(
      r.snapshot,
      r,
      r.spec.personnelVersion ?? r.personnel_version,
      r.course_version,
    ).at(r.spec.lastDay ?? r.spec.worldDay ?? 1);
    if (r.spec.intro) {
      filename += "-intro-" + r.spec.intro;
      const fields = [
        "Имя",
        "Дата рождения",
        "Возраст на 17.12.2026",
        "Регион",
        "Партия",
        "Действующие министерства",
        "В браке",
        "Число детей",
        "Служба",
        "Высших образований",
        "Первый вуз",
        "Второй вуз",
      ];
      records = project(r.snapshot, people, "people").map((row, i) => {
        const foreign = (n: number) => {
          const e = people[i].education[n];
          return !e
            ? null
            : e.university?.is_foreign == null
              ? "Нет данных"
              : e.university.is_foreign
                ? "Да"
                : "Нет";
        };
        return {
          ...Object.fromEntries(fields.map((k) => [k, row[k]])),
          "Первый вуз зарубежный": foreign(0),
          "Второй вуз зарубежный": foreign(1),
        };
      });
    } else if (assignment && bank.some((task) => task.spec.id === r.template)) {
      records = project(r.snapshot, people, "people");
    } else if (!r.definition) return new Response(null, { status: 403 });
    else if (r.definition.version === 2) {
      const names = tablesFor(r.definition);
      const name = tableName.safeParse(
        new URL(req.url).searchParams.get("table") ?? names[0],
      );
      if (!name.success || !names.includes(name.data))
        return new Response(null, { status: 400 });
      if (assignment === null && !isSourceTable(name.data))
        return new Response(null, { status: 403 });
      filename += "-" + name.data;
      records = displayResolver(
        r.snapshot,
        people,
        r.dataset,
        history,
        r.variant_no,
        locale,
      )(name.data);
    } else
      records = r.dataset ?? project(r.snapshot, people, r.definition.source);
  } else if (new URL(req.url).searchParams.get("table") === "storyLinks") {
    return new Response(null, { status: 403 });
  } else {
    const country = await countryFor(session.user.id);
    if (!country) return new Response(null, { status: 403 });
    records = project(country, country.people, "people");
  }
  if (!records.length) return new Response(null, { status: 204 });
  records = exportRows(records, locale);
  const header = Object.keys(records[0]);
  const rows = [
    header,
    ...records.map((r) =>
      header.map((k) => {
        const v = r[k];
        return Array.isArray(v) ? v.join(" | ") : v;
      }),
    ),
  ];
  const csv = rows
    .map((r) =>
      r
        .map(
          (v) =>
            '"' +
            (typeof v === "number"
              ? String(v).replace(".", ",")
              : String(v ?? "").replace(/^[\s]*[=+@-]/, "' $&")
            ).replaceAll('"', '""') +
            '"',
        )
        .join(";"),
    )
    .join("\r\n");
  return new Response("\uFEFF" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="' + filename + '.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
