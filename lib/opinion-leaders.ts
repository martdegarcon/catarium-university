import type { Locale } from "@/app/[lang]/dictionaries";

export const leaderTitle = {
  ru: "Лидеры общественного мнения",
  en: "Opinion leaders",
  zh: "意见领袖",
};
export const leaders = [
  {
    id: "vera-lanskaya",
    name: { ru: "Вера Ланская", en: "Vera Lanskaya", zh: "薇拉·兰斯卡娅" },
    role: { ru: "Радиожурналистка", en: "Radio journalist", zh: "广播记者" },
    bio: {
      ru: "Ведёт авторскую передачу о жизни портовых городов Катариума. Записывает интервью с моряками и их семьями.",
      en: "Hosts a radio show about life in Catarium’s port towns and interviews sailors and their families.",
      zh: "主持介绍卡塔里乌姆港口城市生活的广播节目，采访海员及其家人。",
    },
  },
  {
    id: "mark-berezin",
    name: { ru: "Марк Березин", en: "Mark Berezin", zh: "马克·别列津" },
    role: {
      ru: "Автор городского блога",
      en: "Local blogger",
      zh: "城市博客作者",
    },
    bio: {
      ru: "Пишет о повседневной жизни на островах Катариума. В блоге публикует путевые заметки и письма жителей.",
      en: "Writes about daily life on Catarium’s islands. His blog features travel notes and letters from residents.",
      zh: "记录卡塔里乌姆各岛的日常生活，在博客上发表旅行笔记和居民来信。",
    },
  },
] as const;
export type LeaderId = (typeof leaders)[number]["id"];
export function leaderPath(locale: Locale, id: string) {
  return `/${locale}/politics/leaders/${id}`;
}

type Profile = { id: string } & Record<
  "name" | "role" | "bio",
  Record<Locale, string>
>;
export function leaderProfiles(
  ed?: import("./server/catalog-runtime").Editorial,
): Profile[] {
  return [
    ...leaders.map((l) => ({ id: l.id, builtIn: l, row: ed?.Leaders?.[l.id] })),
    ...Object.values(ed?.["extra/Leaders"] ?? {}).map((row) => ({
      id: row.id,
      builtIn: undefined,
      row,
    })),
  ].map(({ id, builtIn, row }) => {
    function translations(field: "name" | "role" | "bio") {
      const get = (lang: Locale) =>
        row?.[field + "_" + lang] ?? builtIn?.[field][lang] ?? "";
      return { ru: get("ru"), en: get("en"), zh: get("zh") };
    }
    return {
      id,
      name: translations("name"),
      role: translations("role"),
      bio: translations("bio"),
    };
  });
}
