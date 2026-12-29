import { baseCourse } from "./course-data";
import type { Locale } from "@/app/[lang]/dictionaries";
import { courseDate } from "../course-calendar";

// A role can recur in different projects. Use the original vacancy title as
// the common key for all three translations, and its own closing date.
const copy: Record<string, [string, string, string]> = {
  "Программист · Электронный портовый реестр": [
    "Да, это снова мы с рацией 👋\n\nВ команду портового реестра нужен программист. Для начала хотим разобраться, как сохранить почти заполненную накладную, если у диспетчера посреди смены отвалится связь.\n\nВакансию уже выложили. Откликнуться можно по {date} включительно.",
    "Yes, it’s us again. The people with the radio 👋\n\nWe’re hiring a software engineer for the port register. First up, figuring out how to save a nearly finished waybill if the dispatcher goes offline halfway through a shift.\n\nThe listing is up. Last day to apply is {date}.",
    "没错，又是我们。就是拿对讲机的那群人 👋\n\n港口登记项目招软件工程师。先一起解决个问题，调度员填单填到最后一栏突然断网，前面填的东西怎么才能保住？\n\n招聘启事已经发了，{date}当天还可以投。",
  ],
  "Специалист по закупкам · Электронный портовый реестр": [
    "На фото вчера была диспетчерская. А вот из пункта у ворот мы бы очень хотели прислать фото техники, которой нипочём дождь. Пока выбираем.\n\nИщем специалиста по закупкам в команду портового реестра. Если умеете договориться с поставщиком, чтобы технику дали попробовать прямо на терминале, давайте знакомиться.\n\nЖдём отклики по {date} включительно.",
    "Yesterday’s photo was taken in the control room. Out at the gate we’d love to show you some gear that can shrug off the rain. Still picking it out.\n\nWe’re looking for a procurement specialist for the port register. If you can talk a supplier into letting us try the kit at the terminal, we’d like to meet you.\n\nApply by {date}.",
    "昨天照片里是调度室。我们还想在门岗拍张不怕雨淋的设备照。设备嘛，还在挑。\n\n港口登记项目招采购专员。如果你能跟供应商商量好，让我们把样机带到码头实地试用，来聊聊吧。\n\n申请截至{date}。",
  ],
  "Ихтиолог · Фермы мидий": [
    "С берега хорошо видно, где проходят лодки. А вот где держится молодь рыб, нам ещё предстоит выяснить.\n\nИщем ихтиолога в команду мидийных ферм. Будем вместе выходить в бухту и выбирать места для наблюдений. Если вы уже работали в этих водах, очень хотим познакомиться 🌊\n\nЗаявки принимаем по {date} включительно.",
    "You can follow the boats from the shore. Where the young fish gather is something we still need to find out.\n\nWe’re looking for an ichthyologist to join our mussel farm team. We’ll head out into the bay together to pick observation sites. If you’ve worked these waters before, we’d love to meet you 🌊\n\nApply by {date}.",
    "站在岸上就能看清船怎么走，小鱼喜欢聚在哪儿，还得下海看看。\n\n贻贝养殖团队在招鱼类学家。我们会一起坐船进海湾，选定观察点。要是你以前就在这片海域做过调查，特别想认识你 🌊\n\n申请截至{date}。",
  ],
  "Специалист по закупкам · Фермы мидий": [
    "У нас тут есть негласное правило. Прежде чем заказывать канаты на всю ферму, покажи один моток тем, кто будет каждый день вытаскивать его из воды.\n\nИщем специалиста по закупкам для мидийных ферм. Со всеми, кто работает на лодках и на причале, познакомим в первую очередь.\n\nОтклики ждём по {date} включительно.",
    "An unwritten rule around here. Before you order rope for the whole farm, show a coil to the people who’ll be hauling it out of the water every day.\n\nWe’re hiring a procurement specialist for our mussel farms. The crews on the boats and the pier are the first people you’ll meet.\n\nApply by {date}.",
    "我们这儿有个老习惯。给整个养殖场订绳子之前，先拿一卷给天天从水里收绳的人看看。\n\n贻贝养殖场正在招采购专员。入职后最先带你认识的就是船上和码头的伙伴。\n\n申请截至{date}。",
  ],
  "Координатор смены · Фермы мидий": [
    "Ищем координатора смены на мидийные фермы 🌊\n\nЭтому человеку с утра звонят и с лодок, и с причала. Одним нужно забрать канаты, другие уже везут поплавки, а отлив ждать никого не будет.\n\nЕсли вы уже собирали бригаду к выходу в море, напишите об этом в отклике. Принимаем заявки по {date} включительно.",
    "We’re hiring a shift coordinator for our mussel farms 🌊\n\nYou’ll get calls from the boats and the pier first thing in the morning. One crew needs to pick up rope, another’s bringing in floats and the tide won’t wait for either of them.\n\nIf you’ve helped a crew get ready to put to sea, tell us about it in your application. Apply by {date}.",
    "贻贝养殖场招班次协调员 🌊\n\n一早，船上和码头的电话就都打到你这儿了。这边要来取绳子，那边已经在送浮球了，潮水可不等人。\n\n如果你以前带过班组准备出海，记得在申请里写一写。申请截至{date}。",
  ],
};
export function recruitmentTemplate(key: string) {
  return Object.hasOwn(copy, key) ? copy[key] : undefined;
}
export function recruitmentCopy(
  key: string,
  lang: Locale,
  calendar: { start: string; closes: number },
) {
  const post =
    key === "Инженер буровой · Диагностика морских платформ"
      ? baseCourse.Posts["company-2"].choices[0]
      : recruitmentTemplate(key);
  if (!post) return;
  const close = courseDate(calendar.start, calendar.closes);
  const date = new Intl.DateTimeFormat(
    lang === "en" ? "en-GB" : lang === "ru" ? "ru-RU" : "zh-CN",
    {
      month: "long",
      day: "numeric",
      timeZone: "UTC",
      year:
        calendar.start.slice(0, 4) === close.slice(0, 4)
          ? undefined
          : "numeric",
    },
  ).format(new Date(close));
  return post[lang === "en" ? 1 : lang === "zh" ? 2 : 0].replace(
    "{date}",
    date,
  );
}
