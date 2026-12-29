import { storyJob } from "./story-links";
import type { PoolClient } from "pg";
import {
  languages,
  type Dataset,
  type Fields,
  type Sheet,
} from "../course-exchange";
import { storyPosts } from "./story-posts";
import { stories } from "./story-comments";
import { politicalPost } from "./political-post";
import { pilotPostChoices, pilotFollowUps } from "./social-pilot";
import { recruitmentTemplate } from "./recruitment-copy";

// Use the reader's order for alternatives. The first four days and their
// follow-ups already belong to the editable pilot revision.
export async function semesterPosts(
  c: PoolClient,
  rows: Dataset,
  add: (sheet: Sheet, row: Fields) => void,
  ref: (
    type: string,
    id: string,
    labels: string[],
    from: number,
    to: number,
  ) => void,
) {
  const responses = (
    await c.query(
      "select day,story,statement,language from campus.responses where day>4 order by day",
    )
  ).rows;
  const statements = new Map(
    responses.map((r) => [r.day + "/" + r.language, r]),
  );
  const companies = new Map(
    rows.News.filter((n) => n.kind === "main").map((n) => [
      +n.day,
      n.object_id,
    ]),
  );
  function post(
    day: number,
    id: string,
    role: string,
    choices: readonly (readonly string[])[],
    job?: Fields,
    index = 0,
  ) {
    for (const [i, body] of choices.entries()) {
      const facts = [...body[0].matchAll(/\{\{fact:([\w.-]+)\}\}/g)].map(
        (m) => m[1],
      );
      add("Posts", {
        id: i + index ? id + "#" + (i + index + 1) : id,
        day: String(day),
        kind: "post",
        author_role: role,
        object_type: job ? "job" : "company",
        object_id: job?.id ?? companies.get(day)!,
        body_ru: body[0],
        body_en: body[1],
        body_zh: body[2],
        fact_ids: [...new Set(facts)].join(","),
      });
    }
  }
  for (let d = 5; d <= 180; d++) {
    const story = Math.ceil(d / 4);
    const copy = storyPosts[story];
    if (d % 4 === 1) {
      const role = stories[story].leader;
      post(
        d,
        role + "-" + d,
        role,
        pilotPostChoices(d, "leader") ?? copy.posts,
      );
      post(
        d,
        "company-" + d,
        "company",
        pilotPostChoices(d, "company") ?? [copy.company],
      );
    } else if (d % 4 === 2) {
      const jobs = rows.Jobs.filter(
        (j) =>
          storyJob(j.id) &&
          j.company_id === companies.get(d) &&
          +j.first_day === d,
      );
      for (const [i, job] of jobs.entries()) {
        const custom = recruitmentTemplate(job.title_ru);
        const fact = (key: string) => "{{fact:" + job.id + "." + key + "}}";
        const title = fact("title"),
          min = fact("salary_min"),
          max = fact("salary_max");
        const body = custom
          ? custom.map((text) => text.replace("{date}", fact("closing")))
          : [
              "Принимаем отклики на вакансию «" +
                title +
                "». Зарплата от " +
                min +
                " до " +
                max +
                " KAT.",
              "We’re accepting applications for the position of " +
                title +
                ". Pay ranges from " +
                min +
                " to " +
                max +
                " KAT.",
              "正在招聘" + title + "，薪资为 " + min + " 至 " + max + " KAT。",
            ];
        post(d, "company-" + d, "company", [body], job, i);
      }
    } else {
      const role = "speaker-" + d;
      ref(
        "role",
        role,
        [
          "Выступающий за день " + d,
          "Day " + d + " speaker",
          "第" + d + "天发言人",
        ],
        d,
        d <= 8 ? 10 : d,
      );
      post(
        d,
        "person-" + d,
        role,
        pilotPostChoices(d, "person") ?? [
          languages.map((l) => politicalPost(statements.get(d + "/" + l)!, l)),
        ],
      );
      if (d % 4 === 0)
        post(
          d,
          "local-" + d,
          "local",
          pilotPostChoices(d, "local") ?? [copy.residents],
        );
    }
  }
  for (const p of pilotFollowUps()) post(p.day, p.id, p.role, p.choices);
  rows.Posts.sort((a, b) => +a.day - +b.day);
}
