// Additional simulation records. Only import this catalogue from server code.
// An entry documents a procedural decision, never enactment or a change to company finances.
const decisions: Record<number, [string, string, string]> = {
  1: [
    "Запросить журнал датчиков и две отдельные сметы повторного осмотра.",
    "Request sensor logs and two reinspection estimates.",
    "调取传感器记录和两份复检预算。",
  ],
  2: [
    "Отложить расширение реестра до замеров ночной смены.",
    "Defer expansion pending night shift measurements.",
    "等夜班测量完成后再讨论推广。",
  ],
  3: [
    "Вынести карту лодочных путей на следующие слушания.",
    "Table the boat route map at the next hearing.",
    "下次听证会审议航线图。",
  ],
  4: [
    "Передать график объездов совету провинции для оценки потерь рынка.",
    "Ask the provincial council to assess market losses from detours.",
    "请省议会评估绕行给市场造成的损失。",
  ],
  5: [
    "Проверить основания отказа каждой из трёх артелей.",
    "Review each of the three loan refusals.",
    "逐项复核三家合作社的贷款拒绝理由。",
  ],
  6: [
    "Назначить замеры шума в течение пробного месяца.",
    "Schedule noise readings during the trial month.",
    "安排试行月份的噪声测量。",
  ],
  7: [
    "Отложить распределение расходов до сверки накладных.",
    "Defer cost sharing until invoices are reconciled.",
    "核对单据后再分摊费用。",
  ],
  8: [
    "Сравнить стоимость бесплатного резерва и льготной аренды каналов.",
    "Compare free reservation with subsidised channel rental.",
    "比较免费预留和优惠租用信道的费用。",
  ],
  9: [
    "Запросить у сельских советов порядок распределения квот.",
    "Request quota rules from village councils.",
    "向村议会征集配额分配办法。",
  ],
  10: [
    "Сопоставить время выезда мобильной станции с двумя стационарными постами.",
    "Compare response times for a mobile unit and two fixed posts.",
    "比较流动站和两个固定站的响应时间。",
  ],
  11: [
    "Заказать расчёт времени прибытия одной бригады к каждому маяку.",
    "Estimate travel times from one crew base to each lighthouse.",
    "测算一支队伍到各灯塔的时间。",
  ],
  12: [
    "Вернуть условия закупки на доработку с разбивкой по происхождению ткани.",
    "Revise procurement terms to identify fabric origins.",
    "退回采购条款并要求注明布料来源。",
  ],
  13: [
    "Запросить данные о ночных перелётах до пересмотра режима турбин.",
    "Request night migration data before revising turbine hours.",
    "调整风机运行前索取夜间迁徙数据。",
  ],
  14: [
    "Проверить остатки семян у хозяйств до распределения резерва.",
    "Verify seed stocks before allocating reserves.",
    "分配储备前核实种子库存。",
  ],
  15: [
    "Передать контрольную карту на независимую проверку.",
    "Send the proof map for independent review.",
    "将地图样张送交独立审核。",
  ],
  16: [
    "Сравнить затраты на выезд клиники и проезд пациентов.",
    "Compare clinic travel costs with patient fares.",
    "比较巡诊费用与患者交通费。",
  ],
  17: [
    "Направить проект квот на публичные слушания жителей островов.",
    "Refer the quota bill to island residents for a public hearing.",
    "就配额草案举行岛民听证会。",
  ],
  18: [
    "Запросить порог дефицита воды для введения ограничений полива.",
    "Request a shortage threshold for irrigation limits.",
    "要求明确限制灌溉的缺水阈值。",
  ],
  19: [
    "Проверить потери местных цехов при приоритете экспорта соли.",
    "Assess local losses if salt exports take priority.",
    "评估优先出口盐对本地车间的影响。",
  ],
  20: [
    "Передать проект о согласии на показ хроники на правовую экспертизу.",
    "Refer the archival consent bill for legal review.",
    "将影像展示授权草案送交法律审查。",
  ],
  21: [
    "Пересчитать экономию на тонну продукции до обсуждения премии.",
    "Recalculate savings per tonne before discussing bonuses.",
    "讨论奖金前按吨重新计算节约额。",
  ],
  22: [
    "Вынести обе формулы распределения эфира на парламентские слушания.",
    "Refer both airtime formulas to a parliamentary hearing.",
    "将两种播出时间分配方案提交议会听证。",
  ],
  23: [
    "Запросить долю неявок по месту жительства без именных списков.",
    "Request anonymous absence rates by residence.",
    "按居住地汇总匿名缺席率。",
  ],
  24: [
    "Проверить стоимость стипендий для двух свободных мест.",
    "Cost scholarships for two vacant places.",
    "测算两个空缺名额所需的奖学金。",
  ],
  25: [
    "Выделить маршруты без паромной замены для отдельной оценки субсидий.",
    "Assess subsidies separately for routes without ferries.",
    "单独评估无渡轮替代航线的补贴。",
  ],
  26: [
    "Запросить акты поверки приборов по каждой линии.",
    "Request calibration reports for each line.",
    "调取各管线的仪表检定记录。",
  ],
  27: [
    "Подготовить правила маркировки непроверенных подписей на картах.",
    "Draft labels for unverified map captions.",
    "制定未核实地图标注的标记规则。",
  ],
  28: [
    "Сверить прямые поставки с накладными до расширения контроля.",
    "Reconcile direct shipments before extending controls.",
    "扩大监管前核实直供单据。",
  ],
  29: [
    "Запросить расписание автобусов для оценки свободных окон моста.",
    "Request bus schedules to identify spare bridge slots.",
    "调取公交时刻表以评估桥梁空闲时段。",
  ],
  30: [
    "Сопоставить время поездки до кассы и число операций по посёлкам.",
    "Compare travel times and transactions by village.",
    "按村比较到网点的时间和业务量。",
  ],
  31: [
    "Рассчитать стоимость сохранения обычного тарифа для больниц.",
    "Estimate the cost of retaining standard hospital rates.",
    "测算医院维持普通运价的成本。",
  ],
  32: [
    "Повторно рассмотреть часы работы после квартального отчёта.",
    "Revisit opening hours after the quarterly report.",
    "季度报告后复议营业时间。",
  ],
  33: [
    "Отложить тарифное решение до зимних замеров связи.",
    "Defer the tariff decision until winter signal tests.",
    "冬季信号测试后再议资费。",
  ],
  34: [
    "Сопоставить предварительные продажи по северным и южным маршрутам.",
    "Compare advance sales for northern and southern tours.",
    "对比南北线路的预售量。",
  ],
  35: [
    "Направить проект сезонного запрета на экологическую экспертизу.",
    "Send the seasonal ban bill for environmental review.",
    "将季节性禁令草案送交环境评估。",
  ],
  36: [
    "Назначить сравнительную проверку сирен и телефонных оповещений в домах.",
    "Test sirens against phone alerts inside homes.",
    "安排室内警报器与手机预警对比测试。",
  ],
  37: [
    "Запросить оценку спроса мастерских до объявления торгов.",
    "Assess workshop demand before announcing an auction.",
    "拍卖前评估作坊需求。",
  ],
  38: [
    "Проверить время доставки аккумуляторов из общего резерва.",
    "Check battery delivery times from a shared reserve.",
    "核实共用储备电池的配送时间。",
  ],
  39: [
    "Запросить стоимость повторных анализов для малых хозяйств.",
    "Request the cost of repeat tests for small farms.",
    "询问小农场复检费用。",
  ],
  40: [
    "Передать спорные фрагменты обеих редакций историкам.",
    "Send disputed passages from both versions to historians.",
    "将两版有争议的段落提交历史学家。",
  ],
  41: [
    "Сравнить оплату заходов судна и охвата поселений с пересадками.",
    "Compare fees per call with coverage including transfers.",
    "比较按停靠次数和含换乘覆盖范围计费。",
  ],
  42: [
    "Рассчитать число местных рейсов при двойном транзитном сборе.",
    "Estimate local sailings under double transit fees.",
    "测算双倍过境费下的本地班次数。",
  ],
  43: [
    "Вернуть проект на доработку с ограничением времени отключения одного дома.",
    "Revise the bill to cap outage time per household.",
    "退回草案并要求规定每户停水时限。",
  ],
  44: [
    "Назначить независимый отбор проб при одинаковой фазе прилива.",
    "Arrange independent sampling at matching tidal phases.",
    "安排在相同潮汐阶段独立采样。",
  ],
  45: [
    "Передать проект лицензирования интервью на проверку согласий авторов.",
    "Refer the interview licensing bill for consent checks.",
    "提交采访授权草案以核实受访者同意情况。",
  ],
};
const bills = new Set([17, 20, 22, 35, 43, 45]);
const written = new Set([
  2, 5, 7, 10, 12, 14, 16, 19, 23, 26, 28, 32, 37, 39, 42,
]);
export type Publication = {
  story: number;
  day: number;
  company: string;
  company_id: string;
  project: string;
  ministry_name: string;
  ministryId?: string;
  speaker?: { name: string; uuid: string };
  party: string;
  partyId?: string;
  statement: string;
  outlet: string;
  evidence: string;
};
function contribution(r: Publication) {
  return {
    day: r.day,
    person: r.speaker,
    party: r.party,
    partyId: r.partyId,
    statement: r.statement,
    outlet: r.outlet,
    evidence: r.evidence,
  };
}
export function proceedings(rows: Publication[], language: string) {
  const byDay = new Map(rows.map((r) => [r.day, r]));
  return rows
    .filter((r) => r.day % 4 === 3)
    .map((r) => {
      const other = byDay.get(r.day + 1);
      const reply = other?.story === r.story ? other : undefined;
      return {
        story: r.story,
        project: r.project,
        company: r.company,
        companyId: r.company_id,
        ministry: r.ministry_name,
        ministryId: r.ministryId,
        bill: bills.has(r.story),
        motion: contribution(r),
        closing: reply
          ? {
              meeting: !written.has(r.story),
              reply: contribution(reply),
              decision:
                decisions[r.story][
                  language === "en" ? 1 : language === "zh" ? 2 : 0
                ],
            }
          : null,
      };
    })
    .sort((a, b) => b.story - a.story);
}
export type Proceeding = ReturnType<typeof proceedings>[number];
