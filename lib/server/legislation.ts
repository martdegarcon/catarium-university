import { createHash } from "node:crypto";
import type { Country } from "./politics-snapshot";
import type { Proceeding } from "./proceedings";
const parties = [
  "Независимый Катарий",
  "Справедливый Катариум",
  "Новый Катариум",
  "Зеленый Катариум",
  "Баланс и перспектива",
];
export const laws: Record<number, [number, number, string, string, string]> = {
  17: [
    0,
    2,
    "Именная квота на паромах для жителей островов",
    "Named ferry quotas for island residents",
    "岛民实名渡轮配额",
  ],
  20: [
    1,
    1,
    "Согласие семей на показ хроники",
    "Family consent for archival screenings",
    "家庭同意放映档案影片",
  ],
  22: [
    2,
    1,
    "Равное эфирное время для партий",
    "Equal airtime for parties",
    "政党平等广播时间",
  ],
  35: [
    3,
    3,
    "Запрет работ на время нереста",
    "Suspending works during spawning",
    "产卵期暂停施工",
  ],
  43: [
    0,
    2,
    "Поочерёдные отключения воды",
    "Rotating water outages",
    "轮流停水",
  ],
  45: [
    2,
    0,
    "Открытый доступ к разрешённым интервью",
    "Open access to authorised interviews",
    "获准访谈开放获取",
  ],
};
function draw(story: number, variant: number, party: string) {
  return createHash("sha256")
    .update("council-v1/" + story + "/" + variant + "/" + party)
    .digest()
    .readUInt32BE(0);
}
export function decisionV1(story: number, day: number, variant: number) {
  const law = laws[story];
  if (!law || day < story * 4 - 1) return null;
  const voteDay = story * 4 + 2;
  if (voteDay > 180 || day < voteDay) return null;
  const votes = parties.map((party, i) => ({
    party,
    yes: i === law[0] || (i !== 4 && draw(story, variant, party) % 2 === 1),
  }));
  const yes = votes.filter((v) => v.yes).length;
  return {
    votes,
    yes,
    voteDay,
    effective: yes >= 3 ? voteDay + 1 : null,
    rate: yes >= 3 && day > voteDay ? law[1] : 0,
  };
}
export function legislation(
  r: Proceeding,
  day: number,
  variant: number,
  country: Country,
  lang: string,
) {
  const law = laws[r.story];
  if (!law || day < r.motion.day) return null;
  const t = (ru: string, en: string, zh: string) =>
    lang === "en" ? en : lang === "zh" ? zh : ru;
  const title =
    country.labels?.Bills?.[r.story]?.[lang] ?? t(law[2], law[3], law[4]);
  const result = decisionV1(r.story, day, variant);
  const date = t("День", "Day", "第");
  if (!result) {
    const when = r.story * 4 + 2;
    return {
      title,
      status: !r.closing
        ? t("Внесён", "Introduced", "已提出")
        : when > 180
          ? t(
              "Рассмотрение продолжается за пределами семестра",
              "Review continues after term",
              "学期结束后继续审议",
            )
          : t("Голосование", "Vote", "表决") + " · " + date + " " + when,
      ballots: [],
      effect: "",
    };
  }
  const ballots = result.votes.map(({ party, yes }) => {
    const org = country.parties.find((p) => p.name === party);
    const candidates = country.people
      .filter((p) =>
        p.parties.some(
          (m) => m.is_active && m.political_party_uuid === org?.uuid,
        ),
      )
      .sort((a, b) => a.uuid.localeCompare(b.uuid));
    const representative =
      [r.motion, r.closing?.reply].find((e) => e?.party === party)?.person ??
      candidates[
        draw(r.story, variant, "delegate/" + party) % candidates.length
      ];
    if (!org || !representative) throw Error("Missing council delegate");
    return { party, yes, id: representative.uuid, name: representative.name };
  });
  const status =
    date +
    " " +
    result.voteDay +
    " · " +
    (result.effective
      ? t("Принят", "Passed", "通过")
      : t("Отклонён", "Rejected", "未通过")) +
    " · " +
    result.yes +
    " / 5";
  const effect = !result.effective
    ? t("Условия вакансий сохранены.", "Offers unchanged.", "招聘待遇不变。")
    : !result.rate
      ? t("Вступит в силу", "Takes effect", "生效") +
        " · " +
        date +
        " " +
        result.effective
      : t(
          "С дня " +
            result.effective +
            " компания повышает предложения по постоянным вакансиям на " +
            result.rate +
            "% от базовой нижней границы. Предел отклонения от базы — 5%.",
          "From day " +
            result.effective +
            " permanent offers increase by " +
            result.rate +
            "% of the original minimum, capped at 5% above baseline.",
          "自第" +
            result.effective +
            "天起，长期岗位报价按原最低薪资的" +
            result.rate +
            "%上调，最高偏离基准5%。",
        );
  return { title, status, ballots, effect, active: result.rate > 0 };
}
export type Legislation = ReturnType<typeof legislation>;
