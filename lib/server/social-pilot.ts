import { applyPosts } from "./course-delivery";
import { baseCourse, postText } from "./course-data";
import type { Locale } from "@/app/[lang]/dictionaries";
type Copy = readonly [ru: string, en: string, zh: string];
const pick = (line: Copy, lang: Locale) =>
  line[lang === "ru" ? 0 : lang === "en" ? 1 : 2];

// The position belongs to the day in the story. Both pieces by the same
// speaker use the same voice, even when another group reaches that day.
type Pair = { statement: Copy; aside: Copy };
const politicians: Record<number, [Pair, Pair]> = {
  7: [
    {
      statement: [
        "Днём у нас электронный порт, ночью — бумажный.\n\nОкно с бумажными накладными правильно оставили. Теперь дайте ночной смене доступ к реестру компании «РУВЕР», пока идут испытания. Иначе что мы, собственно, испытываем?",
        "A digital port by day, a paper one by night.\n\nKeeping the paperwork desk open was the right call. Now let the night shift use Ruver’s register while the trial is still running. Otherwise, what exactly are we testing?",
        "白天是数字港，晚上是纸质港。\n\n保留纸质单据窗口是对的。趁试运行还没结束，让夜班也用上 Ruver 的登记系统吧。不然我们到底在测试什么？",
      ],
      aside: [
        "Поздравляю всех, кому хоть раз удалось с первой попытки подключить ноутбук к проектору в чужом зале. Сегодня я снова не с вами.",
        "Congratulations to everyone who’s ever got a laptop talking to a projector in an unfamiliar room on the first try. Still not a member of that club.",
        "祝贺所有在陌生会议室里一次就把电脑连上投影仪的人。今天我还是没能加入你们。",
      ],
    },
    {
      statement: [
        "Ночная смена попросила сохранить приём бумажных накладных. Порт согласился. А почему у людей до сих пор нет выбора?\n\nМоё предложение — открыть им доступ к реестру компании «РУВЕР» уже на время испытаний. Пусть попробуют обе процедуры за одну смену.",
        "The night crew asked to keep the paperwork desk open. The port agreed. Why are they still stuck with just one option?\n\nI’m proposing access to Ruver’s register during the trial. Let crews try both ways of filing on the same shift.",
        "夜班同事希望保留纸质单据窗口，港口答应了。可为什么他们仍然只有一种选择？\n\n我提议在试运行期间就向夜班开放 Ruver 的登记系统，让大家在同一个班次里试试两种办理方式。",
      ],
      aside: [
        "Обычно после встречи мне пишут те, кто не успел задать вопрос. Сегодня пришло «я всё спросила, просто забыла у вас зонт». Зонт нашёлся ☂️",
        "Usually the messages after a meeting are from people who didn’t get to ask a question. Today it was ‘I got all my answers, I just left my umbrella.’ We found it ☂️",
        "会后给我发消息的，通常是没来得及提问的人。今天收到一句“问题都问完了，就是伞落在你们那儿了”。伞找到了 ☂️",
      ],
    },
  ],
  8: [
    {
      statement: [
        "Двадцать восемь минут днём. Для тех, кто раньше тратил сорок, это хорошая новость.\n\nНочью пока никто время не засекал. Прежде чем подключать весь порт, я хочу увидеть рядом два расчёта — сколько стоит оформить груз днём и сколько ночью.",
        "Twenty-eight minutes during the day. Good news for anyone who used to spend forty.\n\nNobody’s timed the night shift yet. Before we roll this out across the port, I want to see two costs side by side. What does it cost to clear a load by day? And by night?",
        "白班办完一单要二十八分钟。对原来要花四十分钟的人来说，这是好消息。\n\n夜班还没人计过时。在全港推广之前，我想把两笔账放在一起看。同样一批货，白天办要花多少钱，晚上呢？",
      ],
      aside: [
        "У приёмной два входа. Если вы с коляской, удобнее со двора. С улицы сначала лестница, а потом уже указатель, куда её обходить. Надо перенести указатель.",
        "Our office has two entrances. With a pushchair, come through the courtyard. On the street side you reach the stairs before you see the sign explaining how to avoid them. We need to move that sign.",
        "接待处有两个入口，推婴儿车从院子进更方便。临街那边要先走到楼梯前，才能看见绕行的指示牌。得把牌子往前挪一挪。",
      ],
    },
    {
      statement: [
        "«РУВЕР» сообщает о 28 минутах вместо 40. Только давайте рядом с этой цифрой крупно напишем «дневная смена».\n\nПо ночной замеров нет. До решения о запуске во всём порту прошу посчитать расходы по обеим сменам, включая содержание бумажного окна.",
        "Ruver got it down from 40 minutes to 28. I’d put DAY SHIFT in big letters next to that figure.\n\nThere are no timings for nights. Before any port-wide rollout, I want a cost breakdown for both shifts, including the cost of keeping the paper desk open.",
        "Ruver 把办理时间从40分钟缩短到28分钟。我会在数字旁边用大字标上“白班”。\n\n夜班还没有计时数据。决定是否全港推广之前，请分别算清两个班次的费用，把保留纸质窗口的开支也算进去。",
      ],
      aside: [
        "Две страницы письма, три приложения и ни одного адреса для ответа. Если сегодня передавали мне документы через приёмную, проверьте, пожалуйста, оставили ли вы контакты.",
        "Two pages, three attachments and nowhere to send a reply. If you left documents at my office today, please check that you also left your contact details.",
        "两页信、三份附件，却没有回信地址。今天把材料交到接待处的朋友，请确认一下有没有留下联系方式。",
      ],
    },
  ],
};

// Match the article's existing version selector, independently of language.
const blogs: Record<number, [Copy, Copy, Copy]> = {
  5: [
    [
      "«РУВЕР», я нашёл отличное место для вашей следующей демонстрации. За портовым складом. Туда даже идти недалеко.\n\nОтправлю этот пост, как только оттуда выйду.",
      "Found the perfect spot for Ruver’s next demo. Just behind the warehouse at the port. It’s a short walk.\n\nI’ll post this as soon as I’m back out of there.",
      "给 Ruver 下次演示找了个好地方，就在港口仓库背后，走几步就到。\n\n等我走出去有信号了，就把这条发出来。",
    ],
    [
      "«РУВЕР», рацию диспетчеру вы дали. Для полноты картины дайте ему ещё капитана, который вспомнит про опечатку в названии судна через секунду после нажатия «Подтвердить».",
      "Ruver gave the dispatcher a radio for the trial. Now give them a captain who spots a typo in the ship’s name one second after they hit Confirm.",
      "Ruver 测试时给调度员配了对讲机。还差一位船长，专门在按下“确认”一秒钟后想起来，船名里有个字打错了。",
    ],
    [
      "40 минут на оформление груза.\n\nА с какого места засекают? Я бы отправил человека с секундомером к последней фуре в очереди. «РУВЕР», она хоть в кадр попала?",
      "Forty minutes to clear a load.\n\nWhere exactly does the stopwatch start? I’d send someone with a watch to the last truck in line. Ruver, is it even in the picture?",
      "办一单货运手续要40分钟。\n\n我最感兴趣的是，秒表从哪儿开始按？换我就让计时的人站到队尾那辆卡车旁边。Ruver，照片拍到它了吗？",
    ],
  ],
  9: [
    [
      "В студии на карте «ТЕФОС» проход к причалу я нашла сразу. А вот сколько места нужно гружёной лодке, чтобы в него повернуть на отливе, мне по карте не понять.\n\nЗапишу этот поворот с воды, если кто-нибудь возьмёт меня на борт.",
      "I found the lane to the pier on the Tefos map straight away in the studio. What I can’t tell from the map is how much room a loaded boat needs to turn into it at low tide.\n\nI’d like to record that turn from the water if anyone has room for me on board.",
      "在演播室看 Tefos 的图，我一眼就找到了通往码头的航道。但退潮时，一艘满载的船要多大空间才能转进去，光看图我看不出来。\n\n有谁方便捎上我吗？我想在船上录下这一段。",
    ],
    [
      "В сегодняшней записи то и дело слышно «вот отсюда и сюда». Для радио, конечно, идеально 🙂\n\nЗавтра возьму у «ТЕФОС» ещё одну карту. Попрошу рыбаков описать дорогу к причалу в темноте, когда с воды видны только огни.",
      "Today’s recording is full of ‘from here to here’. Perfect for radio, obviously 🙂\n\nTomorrow I’ll get another map from Tefos and ask the fishers to describe the way to the pier after dark, when all they can see from the water are lights.",
      "今天的录音里全是“从这儿到这儿”。真是太适合广播了🙂\n\n明天再找 Tefos 要一张图。想请渔民讲讲天黑后从水面上只能看到灯光时，他们是怎么开回码头的。",
    ],
    [
      "Четыре участка под мидии на плане «ТЕФОС» поместились на одном листе. У меня уже вторая страница названий, которыми рыбаки называют одни и те же места.\n\nПопробую сохранить эти названия в эфире.",
      "All four mussel plots fit on one sheet of the Tefos plan. I’m on my second page of notes just keeping track of the different names fishers use for the same places.\n\nI’ll try to keep those names in the broadcast.",
      "Tefos 规划的四片贻贝养殖区，一张图就放下了。光是记下渔民对同一地点的不同叫法，我就写到了第二页。\n\n想把这些地名留在节目里。",
    ],
  ],
};
const company: Record<number, Copy> = {
  5: [
    "Наш реестр прекрасно работает, пока у диспетчера свободны обе руки.\n\nНа фото можно посмотреть, где у диспетчера вторая рука.\n\nПеределываем 🙂",
    "Our register works beautifully as long as the dispatcher has both hands free.\n\nSee photo for the whereabouts of the other hand.\n\nBack to the drawing board 🙂",
    "调度员两只手都空着的时候，我们的登记系统特别好用。\n\n至于另一只手在忙什么，看图。\n\n这就去改 🙂",
  ],
  9: [
    "Кто ходит через бухту на лодке, заходите завтра утром на причал. Принесём план всех четырёх участков под мидии.\n\nОсобенно ждём тех, кто возвращается в отлив. Хотим прямо на карте отметить, где вы начинаете поворот к берегу. Карандаши с нас.",
    "If you take a boat across the bay, stop by the pier tomorrow morning. We’ll have the plans for all four mussel sites.\n\nWe’d especially like to meet anyone coming in at low tide. Show us on the map where you start turning towards shore. We’ll bring the pencils.",
    "常开船穿过海湾的朋友，明早来码头坐坐吧。我们会带上四片贻贝养殖区的规划图。\n\n特别想听听退潮时回港的朋友怎么走。请在图上标出你从哪儿开始转向岸边，铅笔我们带。",
  ],
};
const residents: Record<number, Copy> = {
  8: [
    "Кто опять поменял описание чата на «Порт за 28 минут»? 😄\n\nВерните, пожалуйста, закреп про ночную смену. Люди уже спрашивают, можно ли ехать без бумажных накладных.",
    "Who changed the group description to ‘Through the port in 28 minutes’ again? 😄\n\nPlease put the night shift note back at the top. People are already asking if they can leave the paperwork at home.",
    "谁又把群简介改成“28分钟过港”了？😄\n\n麻烦把夜班的通知重新置顶。已经有人问能不能不带纸质单据了。",
  ],
};

// One stable choice per extra, independent of viewing time and language.
type Extra = {
  source: string;
  day: number;
  clock: string;
  copy?: [Copy, Copy];
};
const extras: Extra[] = [
  {
    source: "company-1",
    day: 3,
    clock: "08:12",
  },
  {
    source: "mark-berezin-5",
    day: 7,
    clock: "12:54",
    copy: [
      [
        "Составил список лучших мест в городе, где можно спокойно поработать с ноутбуком. Первое место заняла кухня у мамы. Пароль от интернета не дам.",
        "I’ve ranked the best places in town to work on a laptop in peace. Mum’s kitchen takes first place. No, you can’t have the Wi-Fi password.",
        "我给城里适合带电脑安静办公的地方排了个名。我妈家的厨房第一。别问我无线网密码。",
      ],
      [
        "Спросил в булочной, давно ли они открываются в семь. Оказалось, всегда. Это я в семь здесь впервые.",
        "Asked the bakery how long they’ve been opening at seven. Apparently, always. It’s me who’s never been here at seven.",
        "问面包店什么时候改成七点开门的。人家说一直都是。原来第一次七点到的是我。",
      ],
    ],
  },
  {
    source: "local-4",
    day: 8,
    clock: "10:22",
  },
  {
    source: "mark-berezin-5",
    day: 10,
    clock: "11:48",
    copy: [
      [
        "В папке с фотографиями порта нашёл один и тот же грузовик на двух кадрах. Уже обрадовался, что можно засечь очередь. На втором кадре он едет в другую сторону. Отличное расследование, Марк.",
        "Found the same truck in two of my port photos. Thought I could finally time the queue. In the second shot it’s going the other way. Brilliant detective work, Mark.",
        "翻港口照片，发现同一辆卡车出现了两次。刚想说终于能算算排队时间了，第二张里车往反方向开。马克，你这侦探当得可真行。",
      ],
      [
        "Обещал показать, где у ворот порта кончается очередь. Оказалось, панораму на телефоне надо было снимать в другую сторону. В эту у меня теперь очень длинный забор.",
        "Promised a picture of the end of the queue at the port gate. Turns out I should’ve panned the other way. I now have a very long photo of a fence.",
        "答应给大家拍港口门前的队尾。结果手机全景拍反了方向。现在我有一张特别长的围墙照片。",
      ],
    ],
  },
];

const followUp: Record<number, [number, string]> = {
  3: [5, "08:54"],
  4: [6, "14:17"],
  7: [9, "10:23"],
  8: [10, "18:34"],
};
const hours: Record<string, string> = {
  "company-1": "14:10",
  "company-2": "17:42",
  "company-5": "12:25",
  "company-6": "17:15",
  "company-9": "16:05",
  "company-10": "13:15",
  "local-4": "18:27",
  "local-8": "18:48",
  "person-3": "18:11",
  "person-4": "19:16",
  "person-7": "20:08",
  "person-8": "19:05",
  "vera-lanskaya-1": "19:42",
  "mark-berezin-5": "16:28",
  "vera-lanskaya-9": "20:14",
};
// Choice indices coincide with the stable alternatives used in the reader.
export function pilotPostChoices(
  day: number,
  kind: "leader" | "company" | "person" | "local",
) {
  if (kind === "leader") return blogs[day];
  if (kind === "company" && company[day]) return [company[day]];
  if (kind === "local" && residents[day]) return [residents[day]];
  if (kind === "person") return politicians[day]?.map((p) => p.statement);
}
export function pilotFollowUps() {
  return [
    ...[7, 8].map((source) => ({
      id: "person-" + followUp[source][0],
      day: followUp[source][0],
      role: "speaker-" + source,
      choices: politicians[source].map((p) => p.aside),
    })),
    ...extras
      .filter((e) => e.copy)
      .map((e) => ({
        id: "mark-berezin-" + e.day,
        day: e.day,
        role: "mark-berezin",
        choices: e.copy!,
      })),
  ];
}
export type Draft = {
  day: number;
  id: string;
  by: string;
  profile?: string;
  body: string;
  kind: string;
  postIndex?: number;
  jobId?: string;
  clock?: string;
  authorDay?: number;
};
export function editPilot(
  drafts: Draft[],
  lang: Locale,
  day: number,
  variant: number,
  mark?: Draft,
  course = baseCourse,
) {
  const result: Draft[] = [];
  for (const p of drafts) {
    if (p.day > day) continue;
    let body = p.body;
    if (p.id.startsWith("person-")) {
      const uuid = p.profile!.split("/").at(-1)!;
      // One bit of the stable speaker UUID chooses the same register in both posts.
      const choice = parseInt(uuid[4], 16) >> 3;
      p.postIndex = choice;
      const pair = politicians[p.day]?.[choice];
      body = pair
        ? pick(pair.statement, lang)
        : postText(course.Posts[p.id], choice, lang);
      const [next, clock] = followUp[p.day];
      if (next <= day)
        result.push({
          ...p,
          day: next,
          id: "person-" + next,
          authorDay: p.day,
          clock,
          body: pair
            ? pick(pair.aside, lang)
            : postText(course.Posts["person-" + next], choice, lang),
        });
    } else if (course.Posts[p.id] && p.id !== "company-2")
      body = postText(course.Posts[p.id], p.postIndex ?? 0, lang);
    else if (p.id.startsWith("local-")) body = pick(residents[p.day], lang);
    else if (p.id.startsWith("company-") && company[p.day])
      body = pick(company[p.day], lang);
    else if (p.postIndex !== undefined)
      body = pick(blogs[p.day][p.postIndex], lang);
    result.push({
      ...p,
      body,
      clock: course.Posts[p.id]?.clock ?? hours[p.id],
    });
  }
  if (day >= 2 && mark) result.push(mark);
  if (day >= 1)
    result.push({
      by: pick(["Жители Катариума", "Local residents", "当地居民"], lang),
      kind: pick(["Сообщество", "Community", "社区"], lang),
      day: 1,
      id: "local-1",
      clock: "08:16",
      body: postText(course.Posts["local-1"], 0, lang),
    });
  for (const [index, entry] of extras.entries()) {
    if (entry.day > day) continue;
    // In the first story's archive there are no sources from later stories.
    const p = drafts.find((x) => x.id === entry.source);
    if (!p) continue;
    const id = p.id.replace(
      /-\d+$/,
      p.id === "local-4" ? "-note-8" : "-" + entry.day,
    );
    const choice =
      (variant + Math.floor(variant / 2 ** (index + 2)) + index + 1) % 2;
    result.push({
      ...p,
      id,
      day: entry.day,
      authorDay: p.day,
      postIndex: choice,
      clock: entry.clock,
      body: course.Posts[id]
        ? postText(course.Posts[id], choice, lang)
        : pick(entry.copy![choice], lang),
    });
  }
  if (course.rendered) return applyPosts(result, course, lang, day);
  return result.sort(
    (a, b) => b.day - a.day || b.clock!.localeCompare(a.clock!),
  );
}
