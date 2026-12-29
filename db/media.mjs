import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const desks = [
  [
    "Островной вестник/Island Gazette/岛屿公报",
    "Мира Соль/Mira Sol/米拉·索尔",
    "Документы и решения ведомств/Public records and decisions/公共记录与决策",
  ],
  [
    "Деловой Итугум/Itugum Business/伊图古姆商报",
    "Лео Вейр/Leo Veir/利奥·韦尔",
    "Экономика предприятий/Business indicators/企业经济指标",
  ],
  [
    "Голос провинций/Provincial Voice/地方之声",
    "Лина Рей/Lina Rey/莉娜·雷",
    "Условия труда и жизнь провинций/Working conditions and local communities/劳动条件与地方生活",
  ],
];
// Four successive disclosures per case. No later phase is embedded in an earlier edition.
const cases = [
  [
    "На восьми морских платформах предстоит проверить датчики давления./Pressure sensors on eight offshore platforms are due for inspection./八座海上平台将检查压力传感器。",
    "Бригада начала с двух ближайших к берегу платформ./The crew started with the two platforms nearest the coast./检查组先检查了离岸最近的两座平台。",
    "Ведомство запросило отдельные протоколы по каждой платформе./The ministry requested separate records for each platform./主管部门要求逐个平台提交记录。",
    "Подписаны протоколы по шести платформам. Две ждут повторного осмотра./Six platforms have signed records. Two await reinspection./六座平台已签署记录，另两座等待复检。",
    "Как отличить завершение набора от завершения проверки?/How can you distinguish the recruitment deadline from the inspection deadline?/如何区分招聘截止和检查完成？",
  ],
  [
    "Порт предложил перевести оформление грузов в электронный реестр. Замер до запуска дал 40 минут на заявку./The port proposed electronic cargo registration. Processing took 40 minutes per request before the trial./港口提议实行电子货运登记。试点前每单耗时40分钟。",
    "Новый реестр заработал только на дневной смене одного терминала./Only the day shift at one terminal began using the register./只有一个码头的白班开始使用新系统。",
    "После жалоб ночной смены порт сохранил бумажное окно до конца испытаний./Following complaints from night staff, the port retained paper service through the trial./夜班员工提出异议后，港口决定在试点期间保留纸质窗口。",
    "Среднее время на дневной смене составило 28 минут. По ночной смене замеров нет./Daytime processing averaged 28 minutes. No night shift measurements were taken./白班平均耗时28分钟。夜班没有测量数据。",
    "Можно ли распространить результат одной смены на весь порт?/Can one shift represent the entire port?/一个班次能代表整个港口吗？",
  ],
  [
    "На слушания вынесли проект четырёх участков для выращивания мидий./A proposal for four mussel plots went to public hearings./四个贻贝养殖区的提案进入听证程序。",
    "Рыбаки указали на пересечение двух участков с путями лодок./Fishers identified two plots that overlap boat routes./渔民指出两个养殖区与航线重叠。",
    "Экологическое ведомство попросило оставить открытым проход к причалу./The environmental authority requested an open route to the pier./环保部门要求保留通往码头的航道。",
    "Согласованы два участка. По остальным слушания продолжатся./Two plots were approved. Hearings will continue on the others./两个养殖区获批，其他区域将继续听证。",
    "Чьи интересы затрагивает размещение ферм?/Whose interests are affected by the location of the farms?/养殖场选址涉及哪些群体的利益？",
  ],
  [
    "Город предложил перекрыть набережную на четыре недели для укрепления берега./The city proposed a four-week waterfront closure for reinforcement work./市政府提议封闭海滨四周以加固河岸。",
    "Торговцы попросили сохранить утренний подъезд к рынку./Traders asked to retain morning access to the market./商户要求保留早间市场通道。",
    "Служба гражданской обороны потребовала круглосуточный проезд спасателей./Civil defence required round-the-clock emergency access./民防部门要求全天保留救援通道。",
    "Город утвердил поочерёдное закрытие двух участков. Срок вырос до шести недель./The city approved phased closures of two sections. The schedule grew to six weeks./市政府批准分段封闭两处路段，工期延长至六周。",
    "Кто выигрывает от изменения графика работ?/Who benefits from the revised schedule?/谁从调整后的时间表中受益？",
  ],
  [
    "Банк объявил пилотную программу для десяти рыбацких артелей./The bank announced a pilot for ten fishing cooperatives./银行宣布为十家渔业合作社开展试点。",
    "Восемь артелей подали заявки на обновление флота./Eight cooperatives applied to renew their fleets./八家合作社申请更新船队。",
    "Финансовое ведомство запросило условия залога для малых артелей./The finance ministry requested collateral terms for small cooperatives./财政部门要求提供小型合作社的抵押条款。",
    "Одобрены пять заявок из восьми. Суммы выдачи не раскрыты./Five of eight applications were approved. Disbursements were not disclosed./八份申请中五份获批，实际放款金额未披露。",
    "Как меняется доля одобрений при смене знаменателя?/How does the denominator affect the approval rate?/分母变化如何影响批准率？",
  ],
  [
    "Порт рассматривает ночную разгрузку шести судов в неделю./The port is considering unloading six ships a week at night./港口考虑每周夜间卸载六艘船。",
    "Жители прибрежного квартала потребовали замеров шума./Residents near the waterfront requested noise measurements./滨海街区居民要求测量噪声。",
    "Комиссия предложила ограничить ночные рейсы до получения замеров./The commission proposed limiting night calls pending measurements./委员会提议在取得测量结果前限制夜间航次。",
    "На испытательный месяц согласовали три ночных захода в неделю./Three night calls per week were approved for a trial month./试行一个月，每周批准三次夜间靠港。",
    "Какие данные нужны для оценки компромисса?/What evidence would help evaluate the compromise?/评估折中方案需要哪些数据？",
  ],
];
const additions = readFileSync("db/scenarios.txt", "utf8")
  .trim()
  .split(/\r?\n\r?\n/)
  .map((block, index) => {
    const [id, ...lines] = block.split(/\r?\n/);
    assert.equal(+id, index + 7);
    assert.equal(lines.length, 7);
    for (const line of lines)
      assert(
        line.split("|").length === 3 &&
          line.split("|").every((s) => s.trim()) &&
          !line.includes("/"),
      );
    return lines.map((s) => s.replaceAll("|", "/"));
  });
assert.equal(additions.length, 39);
cases.push(...additions);
export async function installDebates(c) {
  const rows = additions.flatMap((item, index) =>
    item.slice(5).map((line, i) => {
      const [ru, en, zh] = line.split("/");
      return { day: (index + 7) * 4 - 1 + i, ru, en, zh };
    }),
  );
  await c.query(
    "insert into campus.debate select * from json_populate_recordset(null::campus.debate,$1) on conflict(day) do update set ru=excluded.ru,en=excluded.en,zh=excluded.zh",
    [JSON.stringify(rows)],
  );
}
const phases = [
  "Заявка/Proposal/提案",
  "Начало работ/Launch/启动",
  "Обсуждение/Review/审议",
  "Итог этапа/Outcome/阶段结果",
];
export async function installMedia(c, news, companies, jobs) {
  await c.query(readFileSync("db/007_media.sql", "utf8"));
  const coverage = [];
  for (const event of news) {
    const { id: day, language, story, company_id: company } = event;
    const k = ["ru", "en", "zh"].indexOf(language),
      t = (s) => s.split("/")[k];
    const phase = (day - 1) % 4;
    const [name, region] = event.tags;
    const business = companies.find((x) => x.id === company);
    const active = jobs.filter((j) => j.opens <= day && day <= j.closes);
    const local = active.filter((j) => j.company_id === company);
    const before = jobs.filter(
      (j) => j.company_id === company && j.opens === 1,
    ).length;
    const count = local.length,
      delta = count - before,
      staff = business.employee_count;
    const regional = active.filter(
      (j) => j["location_" + language] === region,
    ).length;
    const project = event.labor_title.split(" · ")[1];
    const specific = cases[story - 1];
    const fact = specific ? t(specific[phase]) : event.content;
    const question = specific
      ? t(specific[4])
      : t(
          "Какие выводы о занятости нельзя сделать по объявлениям?/What do listings leave unknown about employment?/哪些就业信息不能从招聘公告中得出？",
        );
    const context = [
      [
        `${name} · ${project}. ${fact}`,
        `${name} · ${project}. ${fact}`,
        `${name} · ${project}。${fact}`,
      ],
      [
        `У «${name}» сейчас ${count} объявлений из ${active.length} по стране. До старта проекта их было ${before}. В реестре числятся ${staff} сотрудников. По объявлениям нельзя установить, сколько человек уже приступили к работе.`,
        `${name} accounts for ${count} of ${active.length} national listings, against ${before} before launch. The register records ${staff} employees. Listings alone do not show how many people started work.`,
        `${name}现有${count}条招聘公告，全国共${active.length}条，项目启动前该企业有${before}条。登记员工${staff}人。公告无法说明实际到岗人数。`,
      ],
      [
        `В провинции ${region} открыто объявлений — ${regional}. На долю «${name}» приходится ${count}. `,
        `${region} has ${regional} listings, including ${count} at ${name}. `,
        `${region}共有${regional}条招聘公告，其中${name}占${count}条。`,
      ],
    ];
    const resident = delta
      ? t(
          "Для соискателей важен срок подачи. Проектные контракты принимают заявки до конца учебного дня /Applications for project contracts close at the end of study day /项目合同申请截至教学日 ",
        ) +
        (day + 2 - phase) +
        "."
      : phase === 0
        ? t(
            "Условия новых контрактов пока неизвестны./Terms for new contracts have yet to be published./新合同条件尚未公布。",
          )
        : t(
            "Срок подачи истёк. Сколько мест получили местные жители, неизвестно./Applications have closed. Local hiring figures are unavailable./申请已截止，当地录用人数未知。",
          );
    const titles = [
      t(phases[phase]) + " · " + project,
      [
        `${name} — ${count} из ${active.length} объявлений страны`,
        `${name} accounts for ${count} of ${active.length} national listings`,
        `${name}占全国${active.length}条招聘公告中的${count}条`,
      ][k],
      region +
        " · " +
        [
          t("Чего ждут от проекта/What the project could bring/项目展望"),
          t("Открыт приём заявок/Applications open/开放申请"),
          t("Последний день подачи/Last day to apply/申请最后一天"),
          t(
            "Что известно после закрытия набора/What we know after applications closed/申请截止后的情况",
          ),
        ][phase] +
        " · " +
        name,
    ];
    for (const [desk, profile] of desks.entries()) {
      const [outlet, author, focus] = profile.map(t);
      const content =
        desk === 0
          ? context[0][k]
          : desk === 1
            ? context[1][k] + "\n\n" + fact
            : context[2][k] + resident + "\n\n" + fact;
      coverage.push({
        event_id: day,
        language,
        desk,
        outlet,
        author,
        focus,
        title: titles[desk],
        content,
        evidence: fact,
        question,
      });
    }
  }
  assert.equal(coverage.length, 1620);
  for (const row of coverage)
    assert(
      row.title &&
        row.question &&
        row.content &&
        !JSON.stringify(row).includes("undefined"),
    );
  await c.query(
    "insert into campus.coverage select * from json_populate_recordset(null::campus.coverage,$1) on conflict(event_id,language,desk) do update set title=excluded.title,content=excluded.content,evidence=excluded.evidence,question=excluded.question where campus.coverage.event_id>=25",
    [JSON.stringify(coverage)],
  );
  assert.equal(
    (await c.query("select count(*)::int n from campus.coverage")).rows[0].n,
    1620,
  );
}
