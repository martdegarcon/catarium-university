import { registryLabel } from "@/lib/registry-label";
import { featuredJob, storyJob, type Listing } from "./story-links";
import { localReaction } from "./local-reactions";
import { hiringReport, type Effect } from "./economy";
import { legislation } from "./legislation";
import type { Country } from "./politics-snapshot";
import { speakers } from "./profile-links";
import { proceedings, type Publication } from "./proceedings";

// Retain the previous layout only when grading older frozen assignments.
export function newsroom(
  country: Country,
  variant: number,
  rows: Publication[],
  lang = "ru",
) {
  const statements = speakers(country, rows, variant);
  const records = proceedings(statements, lang);
  const byDate = new Map(statements.map((s) => [s.day, s]));
  const k = lang === "en" ? 1 : lang === "zh" ? 2 : 0;
  function supplement(day: number, desk: number, effects: Effect[]) {
    const paragraphs: string[] = [];
    if (desk === 0) {
      const response = byDate.get(day);
      if (response?.speaker) {
        const name = registryLabel(response.speaker.name, lang),
          party = registryLabel(response.party, lang);
        paragraphs.push(
          [
            name + " («" + party + "») — «" + response.statement + "»",
            name + " (" + party + ") — “" + response.statement + "”",
            name + "（" + party + "）：“" + response.statement + "”",
          ][k],
        );
      }
      const record = records.find(
        (r) => r.bill && r.closing && r.story * 4 + 2 === day,
      );
      if (record) {
        const result = legislation(record, day, variant, country, lang);
        if (result) paragraphs.push(result.title + " · " + result.status);
      }
    } else {
      if (desk === 2 && day % 4 === 0) paragraphs.push(localReaction(day, k));
      if (desk === 1)
        for (const e of effects.filter((e) => e.job.opens === day)) {
          const name = registryLabel(
            records.find((r) => r.story === e.story)?.company ?? e.name,
            lang,
          );
          paragraphs.push(
            [
              "Компания «" + name + "» объявила дополнительный набор.",
              name + " has opened an additional round of recruitment.",
              name + "宣布启动新一轮招聘。",
            ][k],
          );
        }
      const report = hiringReport(day, desk, effects, lang, (e) =>
        registryLabel(
          records.find((r) => r.story === e.story)?.company ?? e.name,
          lang,
        ),
      ).trim();
      if (report) paragraphs.push(report);
    }
    return paragraphs.map((p) => "\n\n" + p).join("");
  }
  function article(
    day: number,
    body: string,
    effects: Effect[],
    jobs: Listing[],
  ) {
    let text = body + supplement(day, 0, effects);
    if (day % 4 === 2) {
      const opening =
        jobs.find((j) => j.opens === day && storyJob(j.id)) ??
        jobs.find((j) => j.opens === day);
      const job =
        opening && featuredJob(jobs, opening.company_id, day, variant, []);
      if (!job || job.opens !== day || job.closes !== day + 1)
        throw Error("Missing project vacancy on day " + day);
      const title = job.title.split(" · ")[0];
      text +=
        "\n\n" +
        [
          "На позицию «" +
            title +
            "» принимают заявки до конца " +
            job.closes +
            "-го учебного дня.",
          "Applications for “" +
            title +
            "” close at the end of study day " +
            job.closes +
            ".",
          "“" + title + "”岗位申请截至第" + job.closes + "个教学日。",
        ][k];
    }
    return text + supplement(day, 1, effects) + supplement(day, 2, effects);
  }
  return { statements, records, supplement, article };
}

// Never ship staff-only cross-references with a student article.
export function readerArticle<T extends object>(article: T) {
  const item = { ...article };
  for (const field of [
    "tags",
    "bulletin",
    "story",
    "company",
    "company_id",
    "ministry_name",
    "labor_id",
    "labor_content",
    "labor_title",
    "labor_author",
    "labor_outlet",
    "evidence",
    "question",
    "links",
  ])
    Reflect.deleteProperty(item, field);
  return item;
}
