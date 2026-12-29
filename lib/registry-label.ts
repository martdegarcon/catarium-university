// Only translate enumerated labels. Keep source names and filter values intact.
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
