import { createHash } from "node:crypto";
import { extras } from "./catalog-runtime";
import { leaderProfiles, leaders } from "../opinion-leaders";
import type { Locale } from "@/app/[lang]/dictionaries";
import { experts, stories } from "./story-comments";

import { storyPosts } from "./story-posts";

// Only the opening article of each four-day story carries comments.
// Keep selection independent of locale, current day and viewing order.
export function publicComment(
  day: number,
  lang: string,
  variant: number,
  course?: import("./course-data").Pilot,
) {
  if (day % 4 !== 1) return;
  const story = Math.ceil(day / 4);
  const entry = stories[story];
  if (!entry) return;
  const locale: Locale = lang === "zh" || lang === "en" ? lang : "ru";
  const i = locale === "ru" ? 0 : locale === "en" ? 1 : 2;
  const leader = leaders.find((l) => l.id === entry.leader)!;
  // Distribute all 2 × 3 × 2 combinations once per twelve consecutive
  // assignments. Shuffle each story separately so semester sets differ.
  let choice = 0;
  if (variant > 0) {
    const block = Math.floor((variant - 1) / 12);
    const seed = createHash("sha256")
      .update(`comments-v1/${block}/${story}`)
      .digest();
    const order = Array.from({ length: 6 }, (_, index) => index);
    for (let n = order.length - 1; n > 0; n--) {
      const j = seed[n] % (n + 1);
      [order[n], order[j]] = [order[j], order[n]];
    }
    // Paired assignments use different expert remarks and different quotes.
    const pair = Math.floor(((variant - 1) % 12) / 2);
    const side = (variant - 1 + seed[6 + pair]) % 2;
    choice = order[pair] + 6 * side;
  }
  const expertIndex = Math.floor(choice / 6);
  const quoteIndex = ((choice % 3) + expertIndex) % 3;
  const postIndex = (quoteIndex + 1 + Math.floor((choice % 6) / 3)) % 3;
  const ed = course?.editorial;
  return {
    day,
    leader: leader.id,
    name: ed?.Leaders?.[leader.id]?.["name_" + locale] ?? leader.name[locale],
    expert: ed?.Experts?.[entry.expert]?.[locale] ?? experts[entry.expert][i],
    comment:
      ed?.Comments?.[story + ".comments." + expertIndex]?.[locale] ??
      entry.comments[expertIndex][i],
    quote:
      ed?.Comments?.[story + ".opinions." + quoteIndex]?.[locale] ??
      entry.opinions[quoteIndex][i],
    postIndex,
    post: storyPosts[story].posts[postIndex][i],
    channel: ["Блог", "Blog", "博客"][i],
  };
}

export function moreComments(
  day: number,
  lang: string,
  ed?: import("./catalog-runtime").Editorial,
) {
  if (day % 4 !== 1) return [];
  const story = Math.ceil(day / 4);
  const people = leaderProfiles(ed);
  const index = lang === "en" ? 1 : lang === "zh" ? 2 : 0;
  return extras(ed, "Comments")
    .filter((r) => +r.story === story)
    .map((r) => {
      const id = r.author_id;
      const author =
        r.kind === "opinions"
          ? people.find((l) => l.id === id)?.name[lang as Locale]
          : (ed?.["extra/Experts"]?.[id]?.[lang] ??
            ed?.Experts?.[id]?.[lang] ??
            experts[id as keyof typeof experts]?.[index]);
      return {
        id: r.record_id,
        author,
        text: r[lang],
        leader: r.kind === "opinions" ? id : undefined,
      };
    });
}
