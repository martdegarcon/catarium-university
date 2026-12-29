import { registryLabel } from "@/lib/registry-label";
import type { Spec } from "./tasks";

// Translate only the built-in, immutable exercise IDs. Keep ordering, precision,
// scoring rules and any instructor-authored material in the original version.
type Pair = [string, string];
const exercises: Record<string, [Pair, Pair]> = {
  "family-v1": [
    ["Politicians and their families", "政治人物的家庭结构"],
    [
      "Compare the proportions of married men and married women. What can the register tell you about parenthood? Include people without children when calculating the mean.",
      "比较男性和女性各自的已婚比例。说明名册反映了哪些生育情况。计算平均值时请计入没有子女的人。",
    ],
  ],
  "parents-v1": [
    ["Marriage and parenthood", "婚姻与育儿"],
    [
      "Compare the proportion of parents in each group. Give the difference in percentage points and discuss limitations of the comparison.",
      "比较两组中有子女者所占的比例。给出相差的百分点，并说明比较的局限。",
    ],
  ],
  "education-v1": [
    ["Education and ministries", "学历与政府部门"],
    [
      "Compare the share of people with a second university degree among current ministry employees and other politicians. Count each person only once, even if they work in several ministries.",
      "比较在职部门人员和其他政治人物中拥有第二个高等教育学历的比例。兼任多个部门职务者只计算一次。",
    ],
  ],
  "service-v1": [
    ["Military service and marital status", "服役经历与婚姻状况"],
    [
      "Does the proportion of married people differ by military service history? Identify a further factor worth checking.",
      "有无服役经历的人群已婚比例有何不同？请指出一个值得进一步核查的因素。",
    ],
  ],
  "property-v1": [
    ["Property and children", "房产与子女"],
    [
      "Compare apartment ownership among people with and without children. Explain why owning an apartment does not determine income.",
      "比较有子女者和无子女者拥有公寓的比例。说明为何拥有公寓不能决定收入水平。",
    ],
  ],
  "property-v2": [
    ["Property and children", "房产与子女"],
    [
      "Group politicians by whether they have children. For each group report its size, the number of apartment owners and their percentage. Compare the percentages in percentage points and explain whether ownership indicates income.",
      "按有无子女将政治人物分组。分别给出各组人数、公寓业主人数和占比。以百分点比较两组占比，并说明能否根据公寓所有权判断收入。",
    ],
  ],
  "transport-v1": [
    ["Cars and education", "汽车与学历"],
    [
      "Compare passenger car ownership among people with and without a second university degree. Exclude other vehicles.",
      "比较有无第二个高等教育学历者拥有小汽车的比例。排除其他交通工具。",
    ],
  ],
  "intro-v1-3": [
    ["Age and second degrees", "年龄与第二学历"],
    [
      "Select current members of “{party}” who have a second university degree. What percentage were strictly over 40 on 17 December 2026? Explain your denominator.",
      "请选择拥有第二个高等教育学历的“{party}”现任党员。2026 年 12 月 17 日当天年龄严格大于 40 岁的占比是多少？请说明分母的选取。",
    ],
  ],
  "intro-v1-4": [
    ["Age of foreign ministry staff", "外交部人员年龄"],
    [
      "Among current employees of the Ministry of Foreign Affairs and International Cooperation with a second degree, what percentage were strictly under 40 on 17 December 2026? Explain how you treated people aged exactly 40.",
      "在外交与国际合作部拥有第二个高等教育学历的现任人员中，2026 年 12 月 17 日年龄严格小于 40 岁者占比是多少？请说明如何处理恰好 40 岁的人。",
    ],
  ],
  "intro-v1-7": [
    ["Marriage without children", "已婚无子女"],
    [
      "How many current political party members are married and have no children? Find their share among married members. Explain the limits of this interpretation.",
      "现任党员中有多少人已婚且没有子女？计算他们在已婚党员中的占比，并说明解读局限。",
    ],
  ],
  "intro-v1-8": [
    ["Families of people born in Katariy", "卡塔里出生者的家庭"],
    [
      "Among political party members born in Katariy, find the share with at least two children. Explain your selection criteria.",
      "在卡塔里出生的党员中，有两个及以上子女者占比是多少？请说明筛选标准。",
    ],
  ],
  "intro-v1-9": [
    ["Military service among people born in Rium", "里乌姆出生者的服役经历"],
    [
      "Among ministry staff born in Rium, find the proportion who served in the military. Explain how you prevented double counting.",
      "在里乌姆出生的政府部门人员中，计算有服役经历者的占比。说明如何避免重复计数。",
    ],
  ],
};

for (const n of [1, 2, 5, 6]) {
  const parties = n === 1 || n === 6,
    foreign = n >= 5;
  const degree: Pair = foreign
    ? ["two confirmed foreign degrees", "两项已确认的境外学历"]
    : ["a second university degree", "第二个高等教育学历"];
  const type: Pair = parties ? ["parties", "政党"] : ["ministries", "政府部门"];
  exercises["intro-v1-" + n] = [
    [
      (foreign ? "Two foreign degrees" : "Second degrees") + " in " + type[0],
      type[1] + (foreign ? "与两项境外学历" : "与第二学历"),
    ],
    [
      `For each organization divide the number of current members with ${degree[0]} by all current members. Mark the ${n === 6 ? "lowest" : "highest"} exact share, including ties. Explain your conclusion.` +
        (foreign
          ? " An unknown country does not count as foreign. Also count people with at least one confirmed foreign degree across the organizations, without duplicates. Explain the difference between the criteria."
          : ""),
      `对于每个组织，用具有${degree[1]}的现任成员人数除以该组织现任成员总数。按精确比例标出${n === 6 ? "最低" : "最高"}者（含并列），并说明理由。` +
        (foreign
          ? "国家未知不算作境外学历。另请统计所有这些组织中至少有一项已确认境外学历的人数，去除重复并说明两种标准的差别。"
          : ""),
    ],
  ];
}

const parts: Record<string, Pair> = {
  "Состоят в браке": ["Married", "已婚"],
  "Вне брака": ["Not married", "未婚或非婚"],
  "Есть дети": ["With children", "有子女"],
  "Нет детей": ["No children", "无子女"],
  "Всего детей": ["Total children", "子女总数"],
  "Среднее число детей на политика": [
    "Mean children per politician",
    "每位政治人物平均子女数",
  ],
  "Мужчины в браке": ["Married men", "已婚男性"],
  "Женщины в браке": ["Married women", "已婚女性"],
  "Детей у мужчин": ["Children of men", "男性的子女总数"],
  "Детей у женщин": ["Children of women", "女性的子女总数"],
  "Детей у состоящих в браке": [
    "Children of married people",
    "已婚者的子女总数",
  ],
  "В браке и с детьми": ["Married with children", "已婚且有子女"],
  "В браке": ["Married", "已婚"],
  "В министерствах": ["Ministry staff", "部门员工"],
  Остальные: ["Others", "其他人"],
  Служили: ["Served", "服过役"],
  "Не служили": ["Did not serve", "未服役"],
  "С детьми": ["Parents", "有子女"],
  "Без детей": ["No children", "无子女"],
  "Два высших": ["Two degrees", "两项学历"],
  "Одно высшее": ["One degree", "一项学历"],
  всего: ["total", "总人数"],
  "есть дети": ["with children", "有子女"],
  "имеют детей": ["with children", "有子女"],
  "второе высшее": ["second degree", "第二学历"],
  "в браке": ["married", "已婚"],
  "состоят в браке": ["married", "已婚"],
  "есть квартира": ["apartment owners", "公寓业主"],
  "есть автомобиль": ["car owners", "汽车车主"],
  мужчины: ["men", "男性"],
  "двое и более детей": ["two or more children", "至少两个子女"],
  "всего детей": ["total children", "子女总数"],
  "Контроль по всему реестру": ["Full register check", "全名册核对"],
  доля: ["share", "占比"],
  максимум: ["highest", "最高"],
  минимум: ["lowest", "最低"],
  "Хотя бы одно зарубежное образование · человек": [
    "People with at least one foreign degree",
    "至少拥有一项境外学历的人数",
  ],
  "Со вторым высшим": ["With a second degree", "有第二学历"],
  "Из них старше 40 лет": ["Of whom over 40", "其中大于 40 岁"],
  "Из них моложе 40 лет": ["Of whom under 40", "其中小于 40 岁"],
  "Доля в выбранной группе": ["Share of selected group", "所选组内占比"],
  "Члены партий в браке": ["Married party members", "已婚党员"],
  "Из них без детей": ["Of whom without children", "其中无子女"],
  "Родились в Катарии": ["Born in Katariy", "出生于卡塔里"],
  "Из них с двумя и более детьми": [
    "Of whom with at least two children",
    "其中至少有两个子女",
  ],
  "Сотрудники из Риума": ["Employees from Rium", "里乌姆员工"],
  "Из них прошли службу": ["Of whom served", "其中服过役"],
};

export function exerciseText<
  T extends Pick<Spec, "id" | "title" | "prompt" | "fields" | "party">,
>(spec: T, lang: string): T {
  if (lang !== "en" && lang !== "zh") return spec;
  const key = /^intro-v1-3-[1-5]$/.test(spec.id) ? "intro-v1-3" : spec.id;
  if (!Object.hasOwn(exercises, key)) return spec;
  const i = lang === "en" ? 0 : 1;
  const [title, prompt] = exercises[key];
  const party = registryLabel(spec.party ?? "", lang);
  function label(text: string) {
    return (
      parts[text]?.[i] ??
      text
        .split(" · ")
        .map((part) => {
          const percent = part.endsWith(", %");
          const root = percent ? part.slice(0, -3) : part;
          return (
            (parts[root]?.[i] ?? registryLabel(root, lang)) +
            (percent ? ", %" : "")
          );
        })
        .join(" · ")
    );
  }
  return {
    ...spec,
    title: title[i] + (spec.party ? " · " + party : ""),
    prompt: prompt[i].replace("{party}", party),
    fields: spec.fields.map((f) => ({ ...f, label: label(f.label) })),
  };
}
