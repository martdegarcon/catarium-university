import type { Locale } from "@/app/[lang]/dictionaries";
import type { Publication } from "./proceedings";
import { storyPosts } from "./story-posts";

function firstPerson(text: string, lang: Locale) {
  if (lang === "zh") return text;
  const verbs: Record<string, string> =
    lang === "ru"
      ? {
          Просит: "Прошу",
          Поддерживает: "Поддерживаю",
          Предлагает: "Предлагаю",
          Требует: "Требую",
          Запрашивает: "Запрашиваю",
          Настаивает: "Настаиваю",
        }
      : {
          Requests: "I’m asking for",
          Backs: "I support",
          Proposes: "I propose",
          Calls: "I’m calling",
          Asks: "I’m asking",
          Wants: "I want",
          Seeks: "I’m seeking",
        };
  return text
    .replace(/^\S+/, (word) => verbs[word] ?? word)
    .replace(" и запрашивает ", " и запрашиваю ")
    .replace(" and requests ", " and request ");
}

export function politicalPost(
  response: Pick<Publication, "statement" | "story" | "day">,
  lang: Locale,
) {
  const position = firstPerson(response.statement, lang);
  const offset = response.day - (response.story * 4 - 1);
  if (offset !== 0 && offset !== 1) return position;
  const reason =
    storyPosts[response.story]?.reasons?.[offset]?.[
      lang === "ru" ? 0 : lang === "en" ? 1 : 2
    ];
  return reason ? position + (lang === "zh" ? "" : " ") + reason : position;
}
