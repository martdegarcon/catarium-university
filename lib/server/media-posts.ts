import { baseCourse, postText } from "./course-data";
import type { Locale } from "@/app/[lang]/dictionaries";
import { leaders, leaderPath } from "../opinion-leaders";
import { aventaId } from "./aventa";
import { crisisAt, availableInCrisis, type Crisis } from "./crisis";
import type { Offer } from "./market";
import type { Country } from "./politics-snapshot";
import type { Publication } from "./proceedings";
import { speakers } from "./profile-links";

// Reopening the story later must not reassign a post to a new party member.
export function storySpeakers(
  at: (day: number) => Country,
  rows: Publication[],
  variant: number,
) {
  return rows
    .filter((r) => r.story === 1 && (r.day === 3 || r.day === 4))
    .map(
      (r) =>
        speakers(
          at(r.day),
          rows.filter((p) => p.day <= r.day),
          variant,
        )[0],
    );
}

export function crewPost(
  lang: Locale,
  jobs: Pick<Offer, "opens" | "closes" | "id" | "company_id">[],
  periods: Crisis[],
  course = baseCourse,
) {
  const t = (ru: string, en: string, zh: string) =>
    lang === "ru" ? ru : lang === "zh" ? zh : en;
  const totals = (d: number) => {
    const counts = new Map<string, number>();
    for (const j of jobs)
      if (
        j.opens <= d &&
        j.closes >= d &&
        (!crisisAt(periods, d) || availableInCrisis(j))
      )
        counts.set(j.company_id, (counts.get(j.company_id) ?? 0) + 1);
    return counts;
  };
  const before = totals(1),
    now = totals(2);
  const count = now.get(aventaId) ?? 0;
  const lead = [...now].every(([id, n]) => id === aventaId || n < count);
  const equal = [
    "ea2cf633-3f23-465f-82d2-4ab3dc19feeb",
    "39ffb3fc-2fed-4423-8480-eb7b68afd273",
  ].every((id) => before.get(id) === before.get(aventaId));
  const post = course.Posts["mark-berezin-2"];
  const author = leaders.find((l) => l.id === post.author_role)!;
  return {
    day: 2,
    id: author.id + "-2",
    by: author.name[lang],
    profile: leaderPath(lang, author.id),
    role: author.role[lang],
    kind: t("Блог", "Blog", "博客"),
    clock: post.clock,
    postIndex: lead && equal ? 0 : 1,
    body: postText(post, lead && equal ? 0 : 1, lang).replace(
      "{count}",
      String(count),
    ),
  };
}
