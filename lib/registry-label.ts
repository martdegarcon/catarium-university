import labels from "./registry-data.json";
import names from "./registry-people.json";

export function genderLabel(value: string, locale: string) {
  if (value === "Женский")
    return locale === "en" ? "Female" : locale === "zh" ? "女" : value;
  if (value === "Мужской")
    return locale === "en" ? "Male" : locale === "zh" ? "男" : value;
  return value;
}

const ministries: Record<string, [string, string]> = {
  "Министерство по делам гражданской обороны": [
    "Ministry of Civil Defence",
    "民防部",
  ],
  "Министерство здравоохранения": ["Ministry of Health", "卫生部"],
  "Министерство науки, образования и культуры": [
    "Ministry of Science, Education and Culture",
    "科学、教育与文化部",
  ],
  "Министерство природных ресурсов и экологии": [
    "Ministry of Natural Resources and Environment",
    "自然资源与环境部",
  ],
  "Министерство иностранных дел и международного сотрудничества": [
    "Ministry of Foreign Affairs and International Cooperation",
    "外交与国际合作部",
  ],
  "Министерство энергетики": ["Ministry of Energy", "能源部"],
  "Министерство финансов": ["Ministry of Finance", "财政部"],
  "Министерство цифрового развития, связи и массовых коммуникаций": [
    "Ministry of Digital Development, Communications and Mass Media",
    "数字发展、通信与大众传媒部",
  ],
};
export function ministryLabel(name: string, locale: string) {
  if ((locale !== "en" && locale !== "zh") || !Object.hasOwn(ministries, name))
    return name;
  return ministries[name][locale === "zh" ? 1 : 0];
}

// These entries are identifiers and labels from the bundled course. Never
// translate an arbitrary paragraph, a login, a free-form answer or a file.
const reference: Record<string, readonly string[]> = {
  ...labels,
  ...names,
  ...ministries,
};
export function registryLabel(value: string, locale: string): string {
  if ((locale !== "en" && locale !== "zh") || !value) return value;
  const index = locale === "en" ? 0 : 1;
  if (Object.hasOwn(reference, value)) return reference[value][index];
  if (/^Архив новостей · часть \d+$/.test(value))
    return (
      (locale === "zh" ? "新闻档案 · 第" : "News archive · part ") +
      value.split(" ").at(-1) +
      (locale === "zh" ? "部分" : "")
    );
  if (value.includes(" · "))
    return value
      .split(" · ")
      .map((part) =>
        Object.hasOwn(reference, part) ? reference[part][index] : part,
      )
      .join(" · ");
  return value;
}

// For read-only registry views. The query cache, IDs and source records
// remain in the source language so a locale switch can be reversed.
export function localizedRegistry<T>(value: T, locale: string): T {
  if (locale !== "en" && locale !== "zh") return value;
  if (typeof value === "string") return registryLabel(value, locale) as T;
  if (Array.isArray(value))
    return value.map((v) => localizedRegistry(v, locale)) as T;
  if (
    value &&
    typeof value === "object" &&
    Object.getPrototypeOf(value) === Object.prototype
  ) {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [
        k,
        /^(?:ru|en|zh|id|uuid|note|comment|feedback|login|email|filename|url|text|additions)$|_(?:id|uuid|ru|en|zh)$/.test(
          k,
        )
          ? v
          : localizedRegistry(v, locale),
      ]),
    ) as T;
  }
  return value;
}
