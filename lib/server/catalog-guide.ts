import type { Source } from "./catalog-sections";
import { registryLabel } from "../registry-label";

export function guideText(lang: string) {
  return (ru: string, en: string, zh: string) =>
    lang === "zh" ? zh : lang === "en" ? en : ru;
}

export const tips: Record<string, [string, string]> = {
  Country: [
    "Add a paragraph in all three languages. It appears after the country overview.",
    "添加三种语言的段落，显示在国家概况之后。",
  ],
  CountryImages: [
    "Provide three captions and attach a gallery photo.",
    "填写三种语言的图注并附上照片。",
  ],
  Debates: [
    "Select a participant and a meeting day (3, 4, 7, 8, etc.). The statement is added to the record.",
    "选择参与者和会议日期（第3、4、7、8天等）。发言将追加到记录中。",
  ],
  Bills: [
    "Enter a party, title and meeting day (3, 4, 7, 8, etc.). Submission does not trigger a vote.",
    "填写政党、标题和会议日期（第3、4、7、8天等）。提交后不会自动表决。",
  ],
  Leaders: [
    "Provide a name, occupation and biography in all three languages. Attach a portrait. Use the code in Posts.author_role.",
    "填写三种语言的姓名、职业和简介，附上肖像。发布时在 Posts.author_role 填入编号。",
  ],
  Experts: [
    "Enter a name and specialism in three languages. Download a fresh Comments template to select this expert.",
    "用三种语言填写姓名与专业，重新下载 Comments 模板后选择该专家。",
  ],
  Comments: [
    "Use story 1–45, comments for experts or opinions for leaders, and author_id. The comment appears on the first article.",
    "填写专题编号（1至45）及 author_id。专家填 comments，意见领袖填 opinions。评论显示在首篇报道中。",
  ],
  Covers: [
    "Copy the profile_id from the lookup sheet and attach one cover per profile.",
    "复制对照表中的 profile_id，每个档案附一张封面。",
  ],
  Events: [
    "Set event_code, day, company and language (ru, en or zh). Keep the same code, day and company across translations.",
    "填写 event_code、日期、公司和语言（ru、en 或 zh）。同一事件的译文共用编号、日期和公司。",
  ],
  Coverage: [
    "Add the event first, then download a fresh template and copy event_id and language. Desk 0 is public. Desks 1 and 2 are for teachers.",
    "先添加事件，重新下载模板并复制 event_id 和语言。编辑部 0 面向全体用户，1 和 2 仅供教师使用。",
  ],
  Press: [
    "Add a background story in News. Refresh the Press template and copy its id. The date is filled automatically.",
    "先在 News 添加背景新闻，再下载新的 Press 模板并复制 id。系统自动填写日期。",
  ],
  Effects: [
    "Enter story 1–45 and changes to profit and average pay in KAT. They are added on the project completion date.",
    "填写专题（1至45）以及利润和平均工资变动额（KAT），项目结束时计入。",
  ],
  Documents: [
    "Provide a unique document id, day and title in all three languages. Add rows through DocumentValues and Rates.",
    "填写唯一的文件 id、日期和三语标题。通过 DocumentValues 和 Rates 添加明细。",
  ],
  DocumentValues: [
    "Select an AVENTA document and enter the metric in three languages and its value in value.",
    "选择 AVENTA 文件，填写三种语言的指标名称，在 value 中填写数值。",
  ],
  Rates: [
    "Choose a document, enter a rate with units in three languages and a positive integer amount. The estimate uses the original seven parameters.",
    "选择文件并填写三语费率及单位。amount 必须为正整数。预算仍按原有七项参数计算。",
  ],
  Genders: [
    "Fill in label. Use a new Politicians template to choose gender_uuid.",
    "填写 label 后，使用新下载的 Politicians 模板选择 gender_uuid。",
  ],
  Politicians: [
    "source_name is optional. Add memberships and education later using the assigned ID.",
    "source_name 可留空。创建后使用新编号添加党籍和学历。",
  ],
  Parties: [
    "Enter the display name in label. Headcount is calculated from the roster.",
    "在 label 中填写名称，系统根据成员名册统计人数。",
  ],
  Ministries: [
    "Enter the display name in label. Headcount is calculated from the roster.",
    "在 label 中填写名称，系统根据成员名册统计人数。",
  ],
  Jobs: [
    "employment_type accepts contract, full-time or hybrid. Both dates are inclusive. Enter whole KAT.",
    "employment_type 填 contract、full-time 或 hybrid。起止日均计入，工资以整数 KAT 填写。",
  ],
  Production: [
    "Pair quantity with unit and partner_id with relation. Choose a different company as partner.",
    "quantity 与 unit、partner_id 与 relation 均成对填写。合作方应为其他公司。",
  ],
  Companies: [
    "Set thesis to false for a new company. Use up to two decimal places for KAT.",
    "新公司的 thesis 填 false。KAT 金额最多保留两位小数。",
  ],
};

export function addTips(s: Source, lang: string) {
  const zh = lang === "zh";
  const t = (en: string, cn: string) => (zh ? cn : en);
  const result = [
    t(
      "Use only sheet " +
        s.name +
        " from row 2. Each row creates a new record and keeps existing entries.",
      "请从 " + s.name + " 第2行开始填写，每行新增一条记录，已有记录保留。",
    ),
    t(
      "See Example for the format. Copy reference codes from Lookup when available.",
      "参照示例格式。如有对照表，请从中复制编号。",
    ),
    t(
      "Preserve Meta and headers. Use YYYY-MM-DD, days 1–180 and true or false. Formulas are not allowed.",
      "保留 Meta 和列名。日期格式为 YYYY-MM-DD，天数为1至180，布尔值为 true 或 false。禁用公式。",
    ),
    t(
      "Place each list item on a new line in the cell. Use ru, en and zh for translations.",
      "在单元格内每行填写一项。各语种对应 ru、en 和 zh。",
    ),
    t(
      "Duplicates are rejected. For corrections, use an update workbook.",
      "不接受重复记录。如需修改，请使用更新工作簿。",
    ),
  ];
  if (tips[s.name]) result.push(tips[s.name][zh ? 1 : 0]);
  if (s.picture) {
    const required = ["CountryImages", "Leaders", "Covers"].includes(s.name);
    result.push(
      s.picture +
        " · " +
        t(
          "Enter a JPG, PNG or WebP filename with its extension. Attach the file.",
          "填写含扩展名的 JPG、PNG 或 WebP 文件名并附上文件。",
        ) +
        " " +
        (required ? t("Required.", "必填。") : t("Optional.", "选填。")),
    );
  }
  if (["News", "Posts", "LaborNews"].includes(s.name)) {
    const kind =
      s.name === "Posts"
        ? "blog / vk / telegram"
        : s.name === "News"
          ? "background"
          : "labor";
    result.push(
      "kind = " +
        kind +
        ". " +
        t(
          "Provide body in all three languages. Titles are required except for Posts.",
          "正文需填三种语言。除 Posts 外均须填写标题。",
        ),
      t(
        "Fill author_role or author_id. For a company set author_role and object_type to company and enter object_id.",
        "填写 author_role 或 author_id。公司发布时 author_role 和 object_type 填 company，并填写 object_id。",
      ),
      t(
        "Use job with an active vacancy ID. Leave fact_ids empty if there are no variables.",
        "职位关联请填 job 和当日有效的职位编号。不使用变量时 fact_ids 留空。",
      ),
    );
    if (s.name === "News")
      result.push(
        t(
          "For a general story use editorial for author_role and leave object_type and object_id blank.",
          "一般新闻的 author_role 填 editorial，object_type 和 object_id 留空。",
        ),
      );
  }
  if (s.page || s.name === "OldLabor")
    result.push(
      t(
        "Set language to ru, en or zh. Use YYYY-MM-DD.",
        "language 填 ru、en 或 zh，日期使用 YYYY-MM-DD。",
      ),
    );
  return result;
}
export function lookupRows(rows: string[][], lang: string) {
  return rows.map(([field, key, title]) => {
    const range = title?.match(/^(.*) · дни (\d+–\d+)$/);
    const name =
      range && lang !== "ru"
        ? registryLabel(range[1], lang) +
          (lang === "zh" ? " · 日期 " : " · days ") +
          range[2]
        : registryLabel(title, lang);
    return [field, key, name];
  });
}
