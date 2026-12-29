import { storyPosts } from "./story-posts";

export function companyPost(day: number, lang: string) {
  return storyPosts[Math.ceil(day / 4)].company[
    lang === "zh" ? 2 : lang === "en" ? 1 : 0
  ];
}
