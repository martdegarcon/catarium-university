import { baseCourse } from "./course-data";
import type { LeaderId } from "../opinion-leaders";
type Text = [string, string, string];
export const experts = {
  finance: [
    "Олег Климов, экономист",
    "Oleg Klimov, economist",
    "经济学家奥列格·克利莫夫",
  ],
  logistics: [
    "Дарья Крылова, транспортный планировщик",
    "Daria Krylova, transport planner",
    "交通规划师达里娅·克雷洛娃",
  ],
  pharma: [
    "Ася Веденеева, провизор",
    "Asya Vedeneeva, pharmacist",
    "药剂师阿霞·韦杰涅耶娃",
  ],
  radio: [
    "Лев Орлов, инженер связи",
    "Lev Orlov, communications engineer",
    "通信工程师列夫·奥尔洛夫",
  ],
  coast: [
    "Илья Ветров, инженер по морским сооружениям",
    "Ilya Vetrov, offshore engineer",
    "海洋工程师伊利亚·韦特罗夫",
  ],
  water: [
    "Алина Горина, гидролог",
    "Alina Gorina, hydrologist",
    "水文学家阿莉娜·戈里娜",
  ],
  sea: [
    "Лидия Островская, морской биолог",
    "Lidia Ostrovskaya, marine biologist",
    "海洋生物学家莉季娅·奥斯特罗夫斯卡娅",
  ],
  map: [
    "Софья Белова, картограф",
    "Sofia Belova, cartographer",
    "制图师索菲娅·别洛娃",
  ],
  energy: [
    "Борис Ланин, энергетик",
    "Boris Lanin, power engineer",
    "能源工程师鲍里斯·拉宁",
  ],
  fabric: [
    "Юлия Бажова, технолог текстильного производства",
    "Yulia Bazhova, textile technologist",
    "纺织工程师尤利娅·巴若娃",
  ],
  farm: [
    "Инна Корнеева, агроном",
    "Inna Korneeva, agronomist",
    "农艺师因娜·科尔涅耶娃",
  ],
  clinic: [
    "Дина Петрова, врач выездной службы",
    "Dina Petrova, mobile clinic physician",
    "巡诊医生迪娜·彼得罗娃",
  ],
  archive: [
    "Антон Лисов, архивист",
    "Anton Lisov, archivist",
    "档案员安东·利索夫",
  ],
  it: [
    "Нина Левина, специалист по информационным системам",
    "Nina Levina, information systems specialist",
    "信息系统专家尼娜·列维娜",
  ],
  craft: [
    "Вадим Круглов, преподаватель керамики",
    "Vadim Kruglov, ceramics instructor",
    "陶艺教师瓦季姆·克鲁格洛夫",
  ],
  pipe: [
    "Артём Седов, инженер водоснабжения",
    "Artyom Sedov, water supply engineer",
    "供水工程师阿尔乔姆·谢多夫",
  ],
} satisfies Record<string, Text>;
type StoryComments = {
  expert: keyof typeof experts;
  leader: LeaderId;
  channel: "blog";
  comments: [Text, Text];
  opinions: [Text, Text, Text];
};
// Keys correspond to campus.news.story. Each translation uses the same index.
export const stories: Record<number, StoryComments> = {
  "1": baseCourse.References["story-1"] as unknown as StoryComments,
  "2": {
    expert: "it",
    leader: "mark-berezin",
    channel: "blog",
    comments: [
      [
        "Если связь оборвалась после отправки записи, диспетчеру нужен способ узнать, успел ли реестр её принять.",
        "When a connection drops just after submission, dispatchers need to know whether the registry received the entry.",
        "提交后如果网络中断，调度员需要确认登记系统是否已收到记录。",
      ],
      [
        "Для судов с одинаковыми названиями нужен постоянный регистрационный номер.",
        "Ships sharing a name need permanent registration numbers.",
        "同名船舶需要固定的登记编号。",
      ],
    ],
    opinions: [
      [
        "Пусть первую демонстрацию реестра проведут на причале, где связь пропадает за складом.",
        "I’d hold the first registry demonstration on the pier where the signal drops behind the warehouse.",
        "我建议在码头演示新系统，仓库后面经常没有信号。",
      ],
      [
        "Капитаны малых судов, с чего вы начинаете регистрацию в порту? Хочу пройти весь путь вместе с вами до запуска электронного реестра.",
        "Small boat captains, how do you start registering at the port? I’d like to follow you through the process before the digital registry launches.",
        "小船船长们，你们在港口登记的第一步是什么？电子登记系统启用前，我想和大家一起走一遍流程。",
      ],
      [
        "Как исправить опечатку в названии судна, если капитан уже в море?",
        "How do you correct a misspelled ship name once the captain is at sea?",
        "船长已经出海，船名写错了该怎么改？",
      ],
    ],
  },
  "3": {
    expert: "sea",
    leader: "vera-lanskaya",
    channel: "blog",
    comments: [
      [
        "Мидии питаются взвесью, которую приносит течение. Даже в пределах одной бухты условия у двух рядов коллекторов могут различаться.",
        "Mussels feed on particles carried by currents. Two rows of collectors in the same bay can have quite different conditions.",
        "贻贝以水流带来的悬浮颗粒为食。即使在同一海湾，两排采苗器的环境也可能不同。",
      ],
      [
        "После ливня у речного устья меняется солёность воды вокруг мидий.",
        "After heavy rain, salinity changes around mussels near a river mouth.",
        "暴雨后河口附近贻贝周围的海水盐度会变化。",
      ],
    ],
    opinions: [
      [
        "Рыбаки просили показать границы фермы на морской карте. С берега привычный проход между буями кажется шире.",
        "Fishers asked to see the farm boundaries on a nautical chart. The passage between buoys looks wider from shore.",
        "渔民希望在海图上看清养殖场的边界。从岸上看，浮标间的航道显得更宽。",
      ],
      [
        "Записываю у бухты голоса рыбаков для выпуска о мидиях. Почти каждый рисует мне свой путь домой между буями.",
        "I’m recording fishers by the bay for the mussel episode. Almost everyone draws me their route home between the buoys.",
        "我在海湾为贻贝专题采访渔民。几乎每个人都画出了自己穿过浮标回家的路线。",
      ],
      [
        "Для передачи о ферме ищу тех, кто проходит мимо неё на рассвете.",
        "For my show about the farm I’m looking for people who sail past at dawn.",
        "为制作养殖场专题，我想采访清晨从那里经过的船员。",
      ],
    ],
  },
  "4": {
    expert: "coast",
    leader: "mark-berezin",
    channel: "blog",
    comments: [
      [
        "После шторма вода может вымыть грунт за стенкой набережной. Снаружи облицовка при этом выглядит целой.",
        "Storms can wash soil out from behind a seawall while the facing still looks intact.",
        "风暴可能冲走堤墙后的泥土，而外层看上去依然完好。",
      ],
      [
        "У стыков старой и новой кладки осадка часто идёт неравномерно.",
        "New and old masonry often settle at different rates where they meet.",
        "新旧砌体交接处常出现不均匀沉降。",
      ],
    ],
    opinions: [
      [
        "На время ремонта прошу оставить проход от рынка к пристани.",
        "Please keep a path open from the market to the pier during repairs.",
        "希望施工期间保留从市场通往码头的通道。",
      ],
      [
        "Прошёл от рынка до пристани в обход набережной. На обратном пути считал ступени и думал, как здесь тащить тележку с товаром.",
        "I walked the detour from the market to the pier. On the way back I counted the steps and wondered how to haul a cart up them.",
        "我绕开滨水路从市场走到码头。回来时我数着台阶，想着怎么才能把货车推上去。",
      ],
      [
        "Где будут разгружать лодки, пока укрепляют набережную?",
        "Where will boats unload during the waterfront repairs?",
        "滨水堤岸加固期间，船只在哪里卸货？",
      ],
    ],
  },
  "5": {
    expert: "finance",
    leader: "vera-lanskaya",
    channel: "blog",
    comments: [
      [
        "У артелей выручка приходит после продажи улова, а топливо покупают до выхода в море.",
        "Cooperatives earn money after selling the catch but buy fuel before sailing.",
        "合作社卖鱼后才有收入，燃油却要在出海前购买。",
      ],
      [
        "Если платёж приходится на межсезонье, артели нужен запас наличности.",
        "A payment due in the off-season requires a cash reserve.",
        "淡季还款需要合作社预留现金。",
      ],
    ],
    opinions: [
      [
        "Пусть на встрече с банком дадут слово и маленьким артелям.",
        "Small cooperatives deserve a voice at the bank meeting too.",
        "希望小型合作社也能在银行座谈会上发言。",
      ],
      [
        "Рыбаки, как вы платите по кредиту в штормовые месяцы?",
        "Fishers, how do you cover loan payments in storm season?",
        "渔民们，风暴季节你们如何还贷？",
      ],
      [
        "В следующем эфире спрошу семьи рыбаков, что для них значит отсрочка платежа.",
        "On my next show I’ll ask fishing families what a payment deferral means to them.",
        "下期节目我想问问渔民家庭，延期还款对他们意味着什么。",
      ],
    ],
  },
  "6": {
    expert: "logistics",
    leader: "mark-berezin",
    channel: "blog",
    comments: [
      [
        "Очередь у ворот зависит от времени проверки одного грузовика.",
        "The time spent checking each truck affects the queue at the gate.",
        "每辆卡车的检查时间会影响门口的排队情况。",
      ],
      [
        "При смене бригад въезд может замедлиться даже на пустой площадке.",
        "A shift change can slow entry even in an empty yard.",
        "即便货场空旷，交接班也可能让车辆入场变慢。",
      ],
    ],
    opinions: [
      [
        "Хочу пройти от ночной остановки до ворот терминала вместе с рабочими.",
        "I’d like to walk from the night bus stop to the terminal gate with workers.",
        "我想和工人一起从夜班车站走到货场门口。",
      ],
      [
        "Жители у терминала, в какие часы вам слышнее всего грузовики?",
        "Neighbours of the terminal, when are the trucks loudest?",
        "货场附近的居民，卡车在哪个时段最吵？",
      ],
      [
        "На ночной прогулке у терминала проверю, видно ли разметку пешеходам.",
        "On my night walk by the terminal I’ll see if pedestrians can see the markings.",
        "夜访货场时我会看看行人能否看清地面标线。",
      ],
    ],
  },
  "7": {
    expert: "pharma",
    leader: "vera-lanskaya",
    channel: "blog",
    comments: [
      [
        "Номер серии на упаковке связывает лекарство с протоколом испытаний.",
        "The batch number links each pack to its test report.",
        "包装上的批号可对应药品检验报告。",
      ],
      [
        "Повреждение пломбы фиксируют до вскрытия транспортной коробки.",
        "A damaged seal is documented before opening the shipping carton.",
        "运输箱开箱前应记录封条破损情况。",
      ],
    ],
    opinions: [
      [
        "В эфире разберёмся, куда покупателю сообщать о повреждённой упаковке.",
        "On air we’ll ask where customers can report damaged medicine packs.",
        "节目里我们将了解药品包装受损时消费者可以向哪里反映。",
      ],
      [
        "Что видит аптекарь при получении партии? Хочу записать весь разговор у стойки.",
        "What does a pharmacist see when a shipment arrives? I want to record the conversation at the counter.",
        "药剂师收货时会看到什么？我想录下柜台前的对话。",
      ],
      [
        "Слушатели просят показать, где на коробке искать серию лекарства.",
        "Listeners want to see where to find the batch number on a medicine box.",
        "听众想知道药盒上的批号在哪里。",
      ],
    ],
  },
  "8": {
    expert: "radio",
    leader: "mark-berezin",
    channel: "blog",
    comments: [
      [
        "В местах якорной стоянки кабель особенно уязвим для механических повреждений.",
        "Cables are particularly vulnerable to damage in anchoring areas.",
        "锚泊区的海底电缆尤其容易受到机械损伤。",
      ],
      [
        "У берега глубину прокладки выбирают с учётом перемещения песка.",
        "Near shore, shifting sands affect cable burial depth.",
        "近岸埋缆深度需考虑泥沙移动。",
      ],
    ],
    opinions: [
      [
        "Надеюсь, маршрут кабеля заранее покажут владельцам лодок.",
        "I hope boat owners get to see the cable route in advance.",
        "希望船主能提前看到铺缆路线。",
      ],
      [
        "Собираю вопросы к связистам о том, как будут чинить линию под водой.",
        "I’m collecting questions for engineers about underwater cable repairs.",
        "我在征集有关水下线路维修的问题，准备请教通信工程师。",
      ],
      [
        "Кто в бухте помнит старые места якорных стоянок? Хочу отметить их на карте кабеля.",
        "Who remembers the bay’s old anchorages? I’d like to mark them on the cable map.",
        "谁还记得海湾里的旧锚地？我想把它们标在电缆图上。",
      ],
    ],
  },
  "9": {
    expert: "map",
    leader: "mark-berezin",
    channel: "blog",
    comments: [
      [
        "Развилку на схеме легче узнать, если отмечены изгибы обеих троп.",
        "A fork is easier to recognise on a map showing the bends in both trails.",
        "地图标出两条小径的弯道后，岔路口更容易辨认。",
      ],
      [
        "Расстояние по карте на крутом склоне короче пути пешком.",
        "On a steep slope, map distance understates walking distance.",
        "陡坡上的实际步行距离比地图距离长。",
      ],
    ],
    opinions: [
      [
        "Пройду тропы Итугума со стороны посёлка. Оттуда указатели выглядят иначе.",
        "I’ll walk the Itugum trails from the village. The signs look different from there.",
        "我会从村庄一侧走伊图古姆小径，从那边看路牌很不一样。",
      ],
      [
        "На какой развилке Итугума вы впервые достали карту?",
        "At which Itugum fork did you first pull out your map?",
        "在伊图古姆的哪个岔路口，你第一次掏出了地图？",
      ],
      [
        "Ищу фотографии троп Итугума после дождя для путевых заметок.",
        "I’m looking for photos of Itugum’s trails after rain for my travel notes.",
        "我在为游记征集雨后的伊图古姆小径照片。",
      ],
    ],
  },
  "10": {
    expert: "water",
    leader: "vera-lanskaya",
    channel: "blog",
    comments: [
      [
        "Рейка и датчик должны отсчитывать уровень от одной отметки.",
        "The staff gauge and sensor need a common reference level.",
        "水尺和传感器应使用相同的基准面。",
      ],
      [
        "Ветер может нагнать воду к одному берегу и изменить показания у шлюза.",
        "Wind can push water to one bank and affect readings at the lock.",
        "风会把水推向一岸，影响船闸处的读数。",
      ],
    ],
    opinions: [
      [
        "Хочу услышать дежурного, который первым замечает подъём воды.",
        "I’d like to hear from the operator who first notices the water rising.",
        "我想采访最先发现水位上涨的值班员。",
      ],
      [
        "Как у шлюза измеряли воду до датчиков? Пришлите воспоминания для эфира.",
        "How was water measured at the lock before sensors? Send memories for the show.",
        "安装传感器前船闸如何测水位？欢迎为节目提供回忆。",
      ],
      [
        "Покажите детям на берегу, где на рейке виден вчерашний уровень воды.",
        "Show the children by the bank where yesterday’s waterline sits on the gauge.",
        "请给岸边的孩子们看看水尺上昨天的水位痕迹。",
      ],
    ],
  },
  "11": {
    expert: "coast",
    leader: "vera-lanskaya",
    channel: "blog",
    comments: [
      [
        "Ритм вспышек помогает отличить маяк от соседних огней.",
        "The flash pattern distinguishes a lighthouse from nearby lights.",
        "闪光节奏能帮助辨别灯塔和附近的灯光。",
      ],
      [
        "В тумане дальность видимости огня резко сокращается.",
        "Fog sharply reduces the range of a beacon.",
        "浓雾会显著缩短灯光的可见距离。",
      ],
    ],
    opinions: [
      [
        "Спрошу капитанов, с какой точки они начинают искать огонь маяка.",
        "I’ll ask captains where they start looking for the beacon.",
        "我会问船长们从哪里开始寻找灯塔的光。",
      ],
      [
        "Для ночного эфира собираю рассказы смотрителей маяков.",
        "I’m gathering lighthouse keepers’ stories for the night show.",
        "我在为夜间节目收集守塔人的故事。",
      ],
      [
        "Можно ли узнать родную бухту по вспышкам маяка? Жду голосовых от моряков.",
        "Can you recognise your home bay by the lighthouse flashes? Send me a voice note.",
        "能通过灯塔闪光认出家乡的海湾吗？期待海员们的语音留言。",
      ],
    ],
  },
  "12": {
    expert: "fabric",
    leader: "mark-berezin",
    channel: "blog",
    comments: [
      [
        "Намокшая ткань может растягиваться вдоль и поперёк волокон по-разному.",
        "Wet cloth can stretch differently along and across the grain.",
        "湿布料的经纬向伸长率可能不同。",
      ],
      [
        "У шва парус испытывает нагрузку и от ветра, и от натяжения снастей.",
        "Wind and rigging tension both stress sail seams.",
        "风力和索具张力都会作用于帆布接缝。",
      ],
    ],
    opinions: [
      [
        "Хочу узнать у парусных мастеров, какую ткань проще зашить в море.",
        "I want to ask sailmakers which cloth is easiest to mend at sea.",
        "我想问制帆师哪种布料在海上最容易修补。",
      ],
      [
        "У кого сохранился парус с заплатами? Ищу снимки для блога о тканях.",
        "Does anyone have a patched sail? I need photos for my fabric story.",
        "谁还留着打过补丁的帆？我在为帆布文章征集照片。",
      ],
      [
        "Возьму на пристань два обрезка парусины и попрошу яхтсменов выбрать один.",
        "I’ll take two sailcloth samples to the pier and ask sailors to choose one.",
        "我会带两块帆布样品去码头，请帆船手选一块。",
      ],
    ],
  },
  "13": {
    expert: "energy",
    leader: "mark-berezin",
    channel: "blog",
    comments: [
      [
        "Для лопастей важен радиус поворота на подъезде к площадке.",
        "Blade transport depends on the turning radius on the access road.",
        "叶片运输受进场道路转弯半径限制。",
      ],
      [
        "У гребня холма ветер на высоте ступицы отличается от приземного.",
        "Wind at hub height differs from ground wind near a ridge.",
        "山脊附近轮毂高度的风与地面风不同。",
      ],
    ],
    opinions: [
      [
        "Где на северной дороге пропустят автобус во время перевозки лопастей?",
        "Where can buses pass blade convoys on the northern road?",
        "北部公路运送叶片时，公交车在哪里会车？",
      ],
      [
        "Пройду от посёлка до площадки турбин с местным проводником.",
        "I’ll walk from the village to the turbine site with a local guide.",
        "我会和当地向导从村庄步行到风机场。",
      ],
      [
        "Жители севера, откуда лучше видно дорогу к турбинам?",
        "Northern residents, where is the best view of the turbine road?",
        "北部居民，哪里最能看清通往风机的道路？",
      ],
    ],
  },
  "14": {
    expert: "farm",
    leader: "vera-lanskaya",
    channel: "blog",
    comments: [
      [
        "Густой посев усиливает конкуренцию сеянцев риса за свет.",
        "Dense sowing increases competition for light among rice seedlings.",
        "播种过密会加剧稻苗对光照的争夺。",
      ],
      [
        "Возраст рассады считают с появления всходов.",
        "Seedling age is counted from emergence.",
        "稻苗苗龄从出苗时算起。",
      ],
    ],
    opinions: [
      [
        "Приглашаю в эфир семьи, которые выращивают рис из местной рассады.",
        "I’m inviting families who grow rice from local seedlings on air.",
        "欢迎使用本地秧苗种水稻的家庭参加节目。",
      ],
      [
        "Как в вашем селе называют первые ростки риса?",
        "What does your village call the first rice shoots?",
        "你们村怎么称呼刚冒出的稻芽？",
      ],
      [
        "Хочу записать утро в питомнике риса до начала полива.",
        "I’d like to record a morning at the rice nursery before watering.",
        "我想录下水稻育秧场浇水前的清晨。",
      ],
    ],
  },
  "15": {
    expert: "map",
    leader: "mark-berezin",
    channel: "blog",
    comments: [
      [
        "Размер подписи на карте влияет на то, какие названия замечают первыми.",
        "Label size affects which place names readers notice first.",
        "地图字号会影响读者先看到哪些地名。",
      ],
      [
        "На сгибе атласа легко потерять часть названия бухты.",
        "A bay name can disappear into an atlas fold.",
        "海湾名称可能被地图册的中缝遮住。",
      ],
    ],
    opinions: [
      [
        "Дадим школьникам найти свой дом на пробной карте.",
        "Let pupils find their homes on the draft map.",
        "让学生在地图样稿上找找自己的家吧。",
      ],
      [
        "Какую ошибку вы помните в своём школьном атласе?",
        "What mistake do you remember in your school atlas?",
        "你还记得学校地图册里的哪处错误？",
      ],
      [
        "Прошу учителей прислать местные названия бухт для заметки об атласе.",
        "Teachers, send local bay names for my atlas story.",
        "请老师们为我的地图册文章提供海湾的地方名称。",
      ],
    ],
  },
  "16": {
    expert: "clinic",
    leader: "vera-lanskaya",
    channel: "blog",
    comments: [
      [
        "Для приёма в машине нужен ровный участок с местом для подъёмника.",
        "A clinic van needs level ground with room for a lift.",
        "巡诊车需要平坦且能展开升降台的场地。",
      ],
      [
        "Время на подготовку кабинета зависит и от доступа к электричеству.",
        "Clinic setup time also depends on access to power.",
        "诊室准备时间也取决于供电条件。",
      ],
    ],
    opinions: [
      [
        "Услышат ли о приезде врачей те, у кого нет интернета?",
        "Will people without internet hear about the clinic visit?",
        "没有网络的人能收到巡诊通知吗？",
      ],
      [
        "В каких сёлах расписание клиники удобнее объявлять по радио?",
        "Which villages prefer clinic schedules on the radio?",
        "哪些村庄更希望通过广播了解巡诊时间？",
      ],
      [
        "Поговорю в эфире с теми, кто сопровождает родных на выездной приём.",
        "I’ll interview people who accompany relatives to mobile clinics.",
        "我将采访陪家人去巡诊点的人。",
      ],
    ],
  },
  "17": {
    expert: "logistics",
    leader: "mark-berezin",
    channel: "blog",
    comments: [
      [
        "Время пересадки отсчитывают с момента, когда пассажиры могут сойти на берег. Швартовка занимает несколько минут.",
        "Transfer time starts when passengers can go ashore. Mooring takes several minutes.",
        "换乘时间从乘客可以下船时算起。靠泊需要几分钟。",
      ],
      [
        "При встречном течении время в пути между теми же причалами увеличивается.",
        "A head current adds time even between the same two piers.",
        "逆流会延长相同码头之间的航行时间。",
      ],
    ],
    opinions: [
      [
        "Мне важнее успеть на последний автобус, чем сэкономить пять минут в море.",
        "Catching the last bus matters more to me than saving five minutes at sea.",
        "对我来说，赶上末班车比在海上节省五分钟更重要。",
      ],
      [
        "Кто ездит вечерним паромом с острова, напишите, сколько времени уходит от трапа до автобусной остановки с багажом.",
        "Evening ferry passengers, how long does it take you to walk from the gangway to the bus stop with luggage?",
        "搭乘晚班渡轮的朋友们，带着行李从舷梯走到公交车站要多久？",
      ],
      [
        "Кто знает, где у пристани укрыться от дождя в ожидании пересадки?",
        "Where can passengers shelter from rain while waiting for a connection at the pier?",
        "在码头等候换乘时，哪里能避雨？",
      ],
    ],
  },
  "18": {
    expert: "pipe",
    leader: "mark-berezin",
    channel: "blog",
    comments: [
      [
        "Давление на мембране зависит от солёности исходной воды.",
        "Feedwater salinity affects the pressure required at the membrane.",
        "原水盐度影响膜所需的压力。",
      ],
      [
        "Засорение фильтров снижает поток воды к мембранам.",
        "Clogged filters reduce flow to the membranes.",
        "滤芯堵塞会减少进入膜组件的水流。",
      ],
    ],
    opinions: [
      [
        "Куда пойдёт рассол с установки? Хочу увидеть выпуск на плане.",
        "Where will the brine go? I’d like to see the outlet on a plan.",
        "浓盐水排到哪里？我想看看图上的排放口。",
      ],
      [
        "Попрошу показать путь воды от берега до опреснителя.",
        "I’ll ask to follow the water from shore to the desalination unit.",
        "我想沿着水流从岸边走到淡化设备。",
      ],
      [
        "Кто живёт у опреснителя, расскажите, слышны ли насосы с улицы.",
        "Neighbours of the desalination plant, can you hear pumps outside?",
        "住在淡化厂附近的朋友，在街上听得到水泵声吗？",
      ],
    ],
  },
  "19": {
    expert: "water",
    leader: "vera-lanskaya",
    channel: "blog",
    comments: [
      [
        "Дождь разбавляет рассол прежде всего у поверхности.",
        "Rain dilutes brine near the surface first.",
        "降雨首先稀释表层卤水。",
      ],
      [
        "В мелком бассейне испарение быстрее меняет концентрацию соли.",
        "Evaporation changes salinity faster in shallow ponds.",
        "浅池蒸发引起的盐度变化更快。",
      ],
    ],
    opinions: [
      [
        "Хочу встретить рассвет с теми, кто собирает соль.",
        "I’d like to watch the sunrise with salt harvesters.",
        "我想和采盐人一起看日出。",
      ],
      [
        "Какими словами солевары описывают первый кристалл?",
        "How do salt workers describe the first crystal?",
        "盐工怎样描述第一颗盐晶？",
      ],
      [
        "Запишу для слушателей, как звучит соляная корка под ногами.",
        "I’ll record the sound of salt crust underfoot for listeners.",
        "我会为听众录下脚踩盐壳的声音。",
      ],
    ],
  },
  "20": {
    expert: "archive",
    leader: "vera-lanskaya",
    channel: "blog",
    comments: [
      [
        "Дату съёмки иногда удаётся уточнить по бортовым номерам судов.",
        "Hull numbers can help date footage.",
        "船身编号有时能帮助确定拍摄日期。",
      ],
      [
        "Монтажные склейки могут соединять кадры из разных портов.",
        "Splices can join footage from different ports.",
        "剪辑接点可能连接了不同港口的画面。",
      ],
    ],
    opinions: [
      [
        "Кто узнаёт буксиры на старой плёнке? Позвоните в студию.",
        "Recognise the tugboats in the old film? Call the studio.",
        "认得老胶片中的拖船吗？请致电直播间。",
      ],
      [
        "Мечтаю показать кинохронику прямо на стене портового склада.",
        "I’d love to project the newsreels on a dockside warehouse wall.",
        "我想把新闻纪录片放映在港口仓库的墙上。",
      ],
      [
        "Ищу киномеханика, который показывал портовую хронику морякам.",
        "I’m looking for a projectionist who showed port newsreels to sailors.",
        "我在寻找曾为海员放映港口纪录片的放映员。",
      ],
    ],
  },
  "21": {
    expert: "energy",
    leader: "mark-berezin",
    channel: "blog",
    comments: [
      [
        "При открытых воротах холодильной камере приходится отводить больше тепла.",
        "Open doors increase the cooling load in cold storage.",
        "库门开启会增加冷库的制冷负荷。",
      ],
      [
        "Общий счётчик склада не разделяет освещение и охлаждение.",
        "A building meter combines lighting and cooling loads.",
        "仓库总表无法区分照明和制冷用电。",
      ],
    ],
    opinions: [
      [
        "Хочу пройти с аудитором ночной маршрут по складу.",
        "I’d like to join an auditor on a night round of the warehouse.",
        "我想跟着审计员夜巡仓库。",
      ],
      [
        "Сколько раз за разгрузку открываются ворота? Попробую посчитать сам.",
        "How often do the doors open during unloading? I’ll count for myself.",
        "卸货时库门开几次？我打算亲自数一数。",
      ],
      [
        "Складские бригады, где вы теряете время у холодильных камер?",
        "Warehouse crews, where do delays occur around cold rooms?",
        "仓库工人们，在冷库附近哪个环节最耽误时间？",
      ],
    ],
  },
  "22": {
    expert: "radio",
    leader: "vera-lanskaya",
    channel: "blog",
    comments: [
      [
        "В низинах сигнал может пропадать даже рядом с передатчиком.",
        "Low ground can lose reception even near a transmitter.",
        "即使靠近发射塔，低洼处也可能收不到信号。",
      ],
      [
        "Металлическая крыша меняет условия приёма внутри дома.",
        "Metal roofing affects indoor reception.",
        "金属屋顶会影响室内接收效果。",
      ],
    ],
    opinions: [
      [
        "Мне важно, чтобы в эфире звучали голоса окраин.",
        "I want listeners to hear voices from the outskirts.",
        "我希望广播里能听到郊区居民的声音。",
      ],
      [
        "Какую местную передачу вы слушаете по дороге домой?",
        "Which local show do you listen to on the way home?",
        "你回家路上听哪档本地节目？",
      ],
      [
        "Присылайте записи помех с названием улицы, где замолкает радио.",
        "Send recordings of static and the street where reception cuts out.",
        "请发来杂音录音，并注明收不到广播的街道。",
      ],
    ],
  },
  "23": {
    expert: "clinic",
    leader: "mark-berezin",
    channel: "blog",
    comments: [
      [
        "Время перевозки образца отсчитывают с момента забора.",
        "Specimen transport time starts at collection.",
        "样本运输计时从采集时开始。",
      ],
      [
        "Переносному прибору после дороги может понадобиться калибровка.",
        "Portable instruments may need calibration after travel.",
        "便携仪器运输后可能需要校准。",
      ],
    ],
    opinions: [
      [
        "Как получить заключение, когда диагностическая бригада уедет?",
        "How do residents get results after the diagnostic team leaves?",
        "诊断团队离开后，居民如何领取报告？",
      ],
      [
        "Узнаю, где жители дальних посёлков ждут выездную диагностику.",
        "I’ll find out where remote villages wait for diagnostic visits.",
        "我会了解偏远村庄的居民在哪里等候巡诊检查。",
      ],
      [
        "Можно ли записаться на обследование по телефону? Собираю вопросы читателей.",
        "Can people book an examination by phone? I’m collecting readers’ questions.",
        "检查能电话预约吗？我在征集读者问题。",
      ],
    ],
  },
  "24": {
    expert: "craft",
    leader: "mark-berezin",
    channel: "blog",
    comments: [
      [
        "Толстые стенки сосуда сохнут дольше тонких.",
        "Thick pottery walls take longer to dry than thin ones.",
        "厚陶壁比薄陶壁干得慢。",
      ],
      [
        "Даже в одной печи температура на разных полках различается.",
        "Temperatures vary between shelves in the same kiln.",
        "同一座窑里不同层架的温度也有差异。",
      ],
    ],
    opinions: [
      [
        "Я бы начал выставку учеников с их первых кривых чашек.",
        "I’d open the student exhibition with their first lopsided cups.",
        "我会用学员最初做歪的杯子为展览开场。",
      ],
      [
        "Кто научил вас работать с глиной? Ищу истории для заметки о школе.",
        "Who taught you to work with clay? I need stories about the school.",
        "谁教你做陶？我在为手艺学校征集故事。",
      ],
      [
        "Хочу провести день в мастерской от замеса глины до уборки круга.",
        "I want to spend a day in the workshop from mixing clay to cleaning the wheel.",
        "我想在工坊待一天，从揉泥到清理拉坯机。",
      ],
    ],
  },
  "25": {
    expert: "logistics",
    leader: "vera-lanskaya",
    channel: "blog",
    comments: [
      [
        "При пересадке на паром нужно учесть и выдачу багажа в аэропорту.",
        "Ferry connections need to allow for baggage claim at the airport.",
        "换乘渡轮时要预留机场取行李的时间。",
      ],
      [
        "У небольших самолётов загрузку ограничивает и длина полосы.",
        "Runway length also limits payloads on small aircraft.",
        "跑道长度也会限制小型飞机的载荷。",
      ],
    ],
    opinions: [
      [
        "Хочу услышать жителей островов, куда зимой трудно добраться морем.",
        "I want to hear from islanders who struggle to travel by sea in winter.",
        "我想听听冬季海路出行困难的岛民的心声。",
      ],
      [
        "Что вы берёте в ручную кладь на короткий островной рейс?",
        "What do you carry on a short island flight?",
        "乘坐短途岛际航班时你会随身带什么？",
      ],
      [
        "На каком острове вы чаще всего ночуете из-за пропущенной пересадки?",
        "Which island do you most often get stranded on overnight after a missed connection?",
        "你最常因错过转乘而在哪座岛过夜？",
      ],
    ],
  },
  "26": {
    expert: "pipe",
    leader: "mark-berezin",
    channel: "blog",
    comments: [
      [
        "Шум утечки по металлической трубе распространяется дальше, чем по пластиковой.",
        "Leak noise travels farther in metal pipes than plastic ones.",
        "漏水声在金属管中比在塑料管中传得远。",
      ],
      [
        "Падение давления бывает и при резком росте расхода воды.",
        "A surge in water use can also cause pressure to fall.",
        "用水量突然增加也会导致水压下降。",
      ],
    ],
    opinions: [
      [
        "Как мастера добираются до трубы за причалом?",
        "How do crews reach the pipe behind the pier?",
        "维修人员怎么接近码头后面的管道？",
      ],
      [
        "На прогулке вдоль водовода поищу, где можно спустить лодку.",
        "I’ll look for boat access on my walk along the water main.",
        "沿输水管散步时我会找找哪里能放船下水。",
      ],
      [
        "Кому звонят у нас на острове, если ночью слышен шум воды под дорогой?",
        "Who do islanders call when they hear water under the road at night?",
        "岛上夜间听到路下有水声该给谁打电话？",
      ],
    ],
  },
  "27": {
    expert: "archive",
    leader: "vera-lanskaya",
    channel: "blog",
    comments: [
      [
        "На обороте старой карты часто есть пометки о её происхождении.",
        "Notes on the back often reveal a map’s origins.",
        "旧地图背面的批注常能说明其来源。",
      ],
      [
        "У сгиба листа при сканировании может исчезнуть тонкая линия берега.",
        "Scanning can lose a fine coastline at a fold.",
        "扫描时折痕处的细海岸线可能消失。",
      ],
    ],
    opinions: [
      [
        "Хочу найти на старой карте бухту из детских рассказов отца.",
        "I want to find the bay from my father’s childhood stories on an old map.",
        "我想在旧地图上找到父亲童年故事中的海湾。",
      ],
      [
        "Как назывался ваш остров на картах прадедов?",
        "What was your island called on your great-grandparents’ maps?",
        "你们的岛在曾祖辈的地图上叫什么？",
      ],
      [
        "Слушатели, у кого в семье хранятся рукописные карты островов?",
        "Listeners, does your family keep hand-drawn island maps?",
        "听众朋友，谁家还保存着手绘岛屿地图？",
      ],
    ],
  },
  "28": {
    expert: "sea",
    leader: "vera-lanskaya",
    channel: "blog",
    comments: [
      [
        "Одинаковый вес улова может скрывать разный возрастной состав рыбы.",
        "Equal catch weights can mask different fish age profiles.",
        "同样重量的渔获可能有不同的鱼龄构成。",
      ],
      [
        "Время постановки сетей влияет на состав улова.",
        "Net setting time affects the mix of fish caught.",
        "下网时间会影响渔获种类。",
      ],
    ],
    opinions: [
      [
        "Дайте рыбакам испытать журнал учёта прямо на мокрой палубе.",
        "Let fishers try the catch log on a wet deck.",
        "请让渔民在湿甲板上试填捕捞日志。",
      ],
      [
        "Запишу для эфира, как на берегу взвешивают утренний улов.",
        "I’ll record the morning catch being weighed ashore.",
        "我会为节目录下早晨渔获上岸称重的过程。",
      ],
      [
        "Какие местные названия рыбы вы используете в журнале улова?",
        "Which local fish names do you use in your catch log?",
        "你们在捕捞日志中使用哪些鱼类俗名？",
      ],
    ],
  },
  "29": {
    expert: "coast",
    leader: "mark-berezin",
    channel: "blog",
    comments: [
      [
        "У основания мостовой опоры течение может вымыть глубокую яму.",
        "Currents can scour a deep hole around a bridge pier.",
        "水流可能在桥墩底部冲出深坑。",
      ],
      [
        "Во время отлива видны участки опор, обычно скрытые водой.",
        "Low tide exposes normally submerged parts of bridge piers.",
        "低潮时可见平时淹没在水下的桥墩部分。",
      ],
    ],
    opinions: [
      [
        "Пройду пешком объездной путь у моста до школы.",
        "I’ll walk the bridge detour to school.",
        "我会步行走一遍大桥施工时去学校的绕行路线。",
      ],
      [
        "Жители обоих берегов, где вам удобнее переходить реку во время ремонта?",
        "Residents on both banks, where would you cross during repairs?",
        "两岸居民，修桥时在哪里过河更方便？",
      ],
      [
        "Попросил показать на плане моста, где останется место велосипедам.",
        "I’ve asked to see where bikes will fit on the bridge plan.",
        "我请人指出桥梁图纸上的自行车通道。",
      ],
    ],
  },
  "30": {
    expert: "finance",
    leader: "mark-berezin",
    channel: "blog",
    comments: [
      [
        "Пиковая нагрузка в сельском отделении часто совпадает с днём выплат.",
        "Rural branches often see peak demand on payment days.",
        "乡村网点的客流高峰常与发放款项的日期重合。",
      ],
      [
        "Стоимость одного визита для жителя включает и поездку до отделения.",
        "A visit costs residents the fare to the branch as well.",
        "居民到网点办事的成本还包括路费。",
      ],
    ],
    opinions: [
      [
        "Сопоставлю часы работы отделения с рейсами сельского автобуса.",
        "I’ll compare branch hours with village bus times.",
        "我会核对网点营业时间和乡村公交班次。",
      ],
      [
        "Кто успевает в отделение после смены на ферме?",
        "Who can get to the branch after a farm shift?",
        "在农场下班后谁还赶得上网点营业时间？",
      ],
      [
        "Сколько деревень по пути к вашему отделению? Собираю маршруты читателей.",
        "How many villages lie on your way to the branch? Send me your routes.",
        "到网点要经过几个村庄？欢迎读者发来路线。",
      ],
    ],
  },
  "31": {
    expert: "pharma",
    leader: "vera-lanskaya",
    channel: "blog",
    comments: [
      [
        "Термодатчик у крышки и датчик в центре груза могут дать разные показания.",
        "Sensors at the lid and centre of a shipment may give different readings.",
        "箱盖附近和货物中心的温度读数可能不同。",
      ],
      [
        "При перегрузке важно сохранить непрерывную запись температуры.",
        "Temperature records need to continue through transfers.",
        "转运时温度记录需要保持连续。",
      ],
    ],
    opinions: [
      [
        "Спрошу у перевозчиков, кто встречает лекарства у трапа.",
        "I’ll ask carriers who meets medicine shipments at the gangway.",
        "我会问运输人员谁在舷梯旁接收药品。",
      ],
      [
        "Как звучит тревога внутри контейнера с лекарствами? Хочу записать её для эфира.",
        "What does a medicine container alarm sound like? I’d like to record it for the show.",
        "药品运输箱的警报是什么声音？我想录下来给听众听。",
      ],
      [
        "Жду рассказов курьеров о ночной пересадке с грузом медикаментов.",
        "I’d like to hear from couriers transferring medicines at night.",
        "期待听到夜间转运药品的快递员讲述经历。",
      ],
    ],
  },
  "32": {
    expert: "pharma",
    leader: "mark-berezin",
    channel: "blog",
    comments: [
      [
        "Задержка парома удлиняет срок пополнения запасов островной аптеки.",
        "Ferry delays extend island pharmacy restocking times.",
        "渡轮延误会延长岛上药房的补货周期。",
      ],
      [
        "У разных упаковок одного лекарства могут отличаться сроки годности.",
        "Different packs of the same medicine can expire on different dates.",
        "同种药品不同包装的有效期可能不同。",
      ],
    ],
    opinions: [
      [
        "Хочу пройти путь аптечной заявки от острова до склада.",
        "I’d like to trace a pharmacy order from island to warehouse.",
        "我想追踪药房订单从岛上到仓库的过程。",
      ],
      [
        "Как ваша аптека сообщает о поступлении заказа?",
        "How does your pharmacy let you know an order has arrived?",
        "你们的药房怎么通知订单到货？",
      ],
      [
        "В какой день на острове ждут аптечный груз? Пишите из своих посёлков.",
        "When is the pharmacy shipment due on your island? Write from your village.",
        "你们岛上哪天等药品到货？欢迎各村留言。",
      ],
    ],
  },
  "33": {
    expert: "radio",
    leader: "vera-lanskaya",
    channel: "blog",
    comments: [
      [
        "За скальным выступом связь может пропасть на коротком отрезке дороги.",
        "A rock outcrop can block radio contact for a short stretch.",
        "突出的岩壁会让短段道路失去无线电信号。",
      ],
      [
        "Высота антенны влияет на дальность связи в ущелье.",
        "Antenna height affects radio range in a gorge.",
        "天线高度会影响峡谷内的通信距离。",
      ],
    ],
    opinions: [
      [
        "Водители, после какого поворота на перевале вы снова слышите диспетчера?",
        "Drivers, after which bend on the pass can you hear dispatch again?",
        "司机们，山口哪个弯道后能重新听到调度员？",
      ],
      [
        "Хочу проехать через перевал с дежурной машиной и записать переговоры.",
        "I’d like to cross the pass with the patrol and record radio traffic.",
        "我想跟着巡逻车穿过山口，录下无线电通话。",
      ],
      [
        "Посвятим часть эфира тем, кто держит связь с перевалом в метель.",
        "We’ll devote part of the show to crews keeping the pass connected in snowstorms.",
        "节目将留一段时间给暴雪中维持山口通信的工作人员。",
      ],
    ],
  },
  "34": {
    expert: "archive",
    leader: "vera-lanskaya",
    channel: "blog",
    comments: [
      [
        "Дата на семейном письме помогает уточнить последовательность событий вокруг договора.",
        "A dated family letter can clarify the sequence of events around the treaty.",
        "家书的日期有助于厘清条约签订前后的事件顺序。",
      ],
      [
        "Воспоминания очевидца и семейный пересказ в каталоге отмечают отдельно.",
        "Catalogues distinguish eyewitness accounts from family retellings.",
        "目录会区分亲历者回忆和家族转述。",
      ],
    ],
    opinions: [
      [
        "Каким запомнили день подписания мира в вашей семье?",
        "How does your family remember the day peace was signed?",
        "你家的人怎样回忆签署和平条约的那天？",
      ],
      [
        "Ищу для передачи фотографии площади в день подписания договора.",
        "I’m looking for photos of the square on treaty day for my show.",
        "我在为节目寻找条约签署当天的广场照片。",
      ],
      [
        "Хочу записать рассказ о том, как весть о мире дошла до дальних островов.",
        "I want to record how news of peace reached the outlying islands.",
        "我想记录和平消息如何传到偏远岛屿。",
      ],
    ],
  },
  "35": {
    expert: "sea",
    leader: "mark-berezin",
    channel: "blog",
    comments: [
      [
        "Мелкие заводи вдоль канала служат укрытием для мальков.",
        "Shallow backwaters along the canal shelter young fish.",
        "运河沿岸的浅水湾能为幼鱼提供庇护。",
      ],
      [
        "Поднятый со дна ил может осесть ниже по течению.",
        "Disturbed silt can settle farther downstream.",
        "搅起的淤泥可能沉积在下游。",
      ],
    ],
    opinions: [
      [
        "Пройду вдоль канала с рыбаками, которые знают места нереста.",
        "I’ll walk the canal with fishers who know the spawning grounds.",
        "我会和熟悉产卵地的渔民沿运河走一走。",
      ],
      [
        "Когда у вашего дома начинается нерест? Собираю наблюдения перед расчисткой.",
        "When does spawning start near you? I’m gathering observations before dredging.",
        "你家附近什么时候开始产卵？我在清淤前收集观察记录。",
      ],
      [
        "Где во время расчистки канала оставят проход для лодок?",
        "Where will boats pass during canal dredging?",
        "运河清淤时哪里可以通船？",
      ],
    ],
  },
  "36": {
    expert: "radio",
    leader: "vera-lanskaya",
    channel: "blog",
    comments: [
      [
        "Ветер меняет слышимость сирены на противоположном берегу.",
        "Wind affects how well a siren carries across the water.",
        "风会影响对岸听到警报的清晰度。",
      ],
      [
        "На катере сигнал может заглушить работающий двигатель.",
        "A boat engine can drown out the warning signal.",
        "船上发动机的噪声可能盖过警报声。",
      ],
    ],
    opinions: [
      [
        "Хочу дать в эфире запись пробного сигнала с моря.",
        "I want to broadcast a recording of the test signal made at sea.",
        "我想播出在海上录下的测试警报。",
      ],
      [
        "Слышно ли оповещение за закрытым окном? Жду писем слушателей.",
        "Can you hear the warning through a closed window? Write to the show.",
        "关上窗户能听到警报吗？期待听众来信。",
      ],
      [
        "Расскажите детям заранее, когда прозвучит пробная сирена.",
        "Please tell children in advance when the test siren will sound.",
        "请提前告诉孩子们测试警报何时响起。",
      ],
    ],
  },
  "37": {
    expert: "fabric",
    leader: "mark-berezin",
    channel: "blog",
    comments: [
      [
        "Влажность льна при упаковке влияет на сохранность волокна в пути.",
        "Moisture at packing affects flax fibre quality in transit.",
        "包装时的含水量会影响亚麻纤维在运输中的品质。",
      ],
      [
        "Плотность прессования меняет объём тюка при том же весе.",
        "Compression changes bale volume at a fixed weight.",
        "重量相同时压实程度会改变麻包体积。",
      ],
    ],
    opinions: [
      [
        "Хочу проследить путь тюка льна от поля до причала.",
        "I’d like to follow a flax bale from field to dock.",
        "我想跟随一包亚麻从田间走到码头。",
      ],
      [
        "Как портовые рабочие укрывают лён от дождя во время погрузки?",
        "How do dockworkers shelter flax from rain during loading?",
        "装船时码头工人如何给亚麻遮雨？",
      ],
      [
        "Для блога ищу фотографии старых клейм на экспортном льне.",
        "I’m looking for photos of old export marks on flax bales.",
        "我在为博客寻找出口亚麻包旧标记的照片。",
      ],
    ],
  },
  "38": {
    expert: "energy",
    leader: "mark-berezin",
    channel: "blog",
    comments: [
      [
        "Время работы резерва зависит от нагрузки в момент падения ветра.",
        "Backup duration depends on demand when the wind drops.",
        "备用供电时间取决于风力减弱时的负荷。",
      ],
      [
        "На холоде доступная ёмкость батареи может снижаться.",
        "Cold weather can reduce usable battery capacity.",
        "低温下电池的可用容量可能下降。",
      ],
    ],
    opinions: [
      [
        "Какие здания острова первыми получат резервное питание?",
        "Which island buildings will get backup power first?",
        "岛上哪些建筑会优先获得备用电力？",
      ],
      [
        "Хочу увидеть переключение на батареи из диспетчерской.",
        "I’d like to watch the switch to batteries from the control room.",
        "我想在调度室看看切换到电池供电的过程。",
      ],
      [
        "Что вы замечаете дома в момент перехода на резерв?",
        "What do you notice at home when backup power kicks in?",
        "切换到备用电源时，你在家能察觉到什么？",
      ],
    ],
  },
  "39": {
    expert: "farm",
    leader: "vera-lanskaya",
    channel: "blog",
    comments: [
      [
        "Смешивание проб с разных глубин скрывает различия между слоями почвы.",
        "Mixing samples from different depths masks differences between soil layers.",
        "混合不同深度的样本会掩盖土层差异。",
      ],
      [
        "Почва у дороги может заметно отличаться от почвы в центре поля.",
        "Roadside soil can differ markedly from soil in the field centre.",
        "路边土壤可能与田地中央的土壤明显不同。",
      ],
    ],
    opinions: [
      [
        "Приглашаю фермеров рассказать, как они выбирают место для пробы.",
        "I invite farmers to describe how they choose sampling sites.",
        "欢迎农户讲讲怎样选择采样点。",
      ],
      [
        "Хочу записать в поле разговор агронома и хозяина участка.",
        "I’d like to record an agronomist talking with a landowner in the field.",
        "我想在田里录下农艺师和田主的对话。",
      ],
      [
        "Как в вашей семье называют разные слои земли? Готовлю выпуск о почве.",
        "What does your family call the layers of earth? I’m preparing a soil programme.",
        "你家怎么称呼不同土层？我正在准备土壤专题。",
      ],
    ],
  },
  "40": {
    expert: "archive",
    leader: "vera-lanskaya",
    channel: "blog",
    comments: [
      [
        "Имя одного острова в двух рукописях может отражать разные диалекты.",
        "Two manuscripts can record the same island’s name in different dialects.",
        "两份手稿可能用不同方言记录同一座岛的名字。",
      ],
      [
        "Пометки переводчика на полях помогают восстановить спорное чтение хроники.",
        "A translator’s margin notes can clarify disputed passages in a chronicle.",
        "译者的页边批注能帮助理解编年史中有争议的段落。",
      ],
    ],
    opinions: [
      [
        "Предлагаю прочитать оба перевода хроники в одном эфире.",
        "I propose reading both translations of the chronicle on one show.",
        "我建议在同一期节目中朗读编年史的两个译本。",
      ],
      [
        "Слушатели, как произносили имя вашего острова бабушки и дедушки?",
        "Listeners, how did your grandparents pronounce your island’s name?",
        "听众朋友，你们的祖辈如何念岛名？",
      ],
      [
        "Ищу чтецов с разных островов для записи отрывка из хроники.",
        "I’m seeking readers from several islands to record a chronicle excerpt.",
        "我在寻找来自不同岛屿的朗读者录制编年史片段。",
      ],
    ],
  },
  "41": {
    expert: "clinic",
    leader: "vera-lanskaya",
    channel: "blog",
    comments: [
      [
        "В качку доступ к оборудованию зависит от расположения креплений.",
        "In rough seas, mounting positions affect access to equipment.",
        "海上颠簸时，固定装置的位置会影响设备取用。",
      ],
      [
        "Для осмотра на борту нужен свободный проход вокруг кушетки.",
        "An examination aboard ship requires clearance around the couch.",
        "船上检查床周围需要留出通道。",
      ],
    ],
    opinions: [
      [
        "Хочу показать на слух, как устроен приём на борту.",
        "I want listeners to hear what a shipboard appointment is like.",
        "我想让听众听听船上看诊的过程。",
      ],
      [
        "С какого причала вам удобнее попасть в морскую амбулаторию?",
        "Which pier offers the easiest access to the floating clinic?",
        "从哪个码头去海上诊所最方便？",
      ],
      [
        "Попрошу экипаж объяснить в эфире, как подняться на борт с коляской.",
        "I’ll ask the crew to explain on air how to board with a wheelchair.",
        "我会请船员在节目中说明怎样使用轮椅登船。",
      ],
    ],
  },
  "42": {
    expert: "logistics",
    leader: "mark-berezin",
    channel: "blog",
    comments: [
      [
        "Слепая зона у кабины погрузчика меняется с высотой груза.",
        "Load height changes a forklift driver’s blind spot.",
        "货物高度会改变叉车司机的视野盲区。",
      ],
      [
        "Пересечение пеших и грузовых маршрутов замедляет движение у трапа.",
        "Crossing pedestrian and cargo routes slows movement by the gangway.",
        "人流与货流交叉会减慢舷梯附近的通行速度。",
      ],
    ],
    opinions: [
      [
        "Пройду по новой разметке грузового причала вместе с бригадой.",
        "I’ll follow the new dock markings with a work crew.",
        "我会和工人一起沿着货运码头的新标线走一遍。",
      ],
      [
        "Виден ли пешеходный проход с борта грузовика?",
        "Can drivers see the pedestrian lane from a truck?",
        "从货车驾驶室能看到人行道吗？",
      ],
      [
        "Собираю для блога снимки грузового причала в часы пересменки.",
        "I’m collecting pictures of the cargo pier at shift change.",
        "我在为博客收集货运码头交接班时的照片。",
      ],
    ],
  },
  "43": {
    expert: "pipe",
    leader: "mark-berezin",
    channel: "blog",
    comments: [
      [
        "После перекрытия участка в низких точках трубы остаётся вода.",
        "Water remains at low points after a pipe section is isolated.",
        "管段关闭后低洼处仍有积水。",
      ],
      [
        "При заполнении водовода воздух скапливается в верхних точках.",
        "Air collects at high points as a main fills.",
        "输水管注水时空气会聚集在高处。",
      ],
    ],
    opinions: [
      [
        "Дойдёт ли машина с водой до верхней улицы во время ремонта?",
        "Will the water truck reach the upper street during repairs?",
        "维修期间送水车能到上街吗？",
      ],
      [
        "Проверю пешком путь от дальних домов до места подвоза воды.",
        "I’ll walk from the farthest homes to the water delivery point.",
        "我会从最远的住户步行到送水点。",
      ],
      [
        "Где у вас во дворе удобнее поставить ёмкость с водой?",
        "Where in your courtyard would a water tank fit best?",
        "你们院里哪里最适合放水箱？",
      ],
    ],
  },
  "44": {
    expert: "water",
    leader: "vera-lanskaya",
    channel: "blog",
    comments: [
      [
        "Температура воды влияет на перевод электропроводности в солёность.",
        "Water temperature affects how conductivity is converted to salinity.",
        "水温会影响从电导率换算盐度的结果。",
      ],
      [
        "Для проверки датчика ручную пробу берут на глубине измерения.",
        "A reference sample is taken at sensor depth.",
        "校验传感器时应在测量深度采集水样。",
      ],
    ],
    opinions: [
      [
        "Хочу записать, как у входа в бассейн берут воду вручную.",
        "I’d like to record manual water sampling at the basin inlet.",
        "我想录下在池子入口人工采水的过程。",
      ],
      [
        "Слушатели спрашивают, меняется ли солёность бассейна после ночного дождя.",
        "Listeners wonder if overnight rain changes basin salinity.",
        "听众想知道夜雨是否会改变池水盐度。",
      ],
      [
        "В следующем выпуске дам слово тем, кто чистит датчики от соли.",
        "My next show will feature the people who clean salt off sensors.",
        "下期节目将采访清理传感器盐垢的工作人员。",
      ],
    ],
  },
  "45": {
    expert: "archive",
    leader: "vera-lanskaya",
    channel: "blog",
    comments: [
      [
        "Устное разрешение на запись беседы ещё не означает согласия на публикацию. Условия доступа фиксируют отдельно.",
        "Permission to record an interview does not imply permission to publish it. Access terms are documented separately.",
        "同意录音并不意味着同意公开访谈。档案馆会单独记录访问条件。",
      ],
      [
        "Для архива важно сохранить исходную запись до удаления шумов.",
        "Archives need the original recording before noise reduction.",
        "档案馆需要保留降噪前的原始录音。",
      ],
    ],
    opinions: [
      [
        "Надеюсь, в архиве сохранят и паузы. Иногда по ним слышно, как трудно человеку даётся воспоминание.",
        "I hope the archive keeps the pauses. Sometimes you can hear how hard it is to revisit a memory.",
        "希望档案馆保留谈话中的停顿。有时从中能听出回忆往事有多难。",
      ],
      [
        "Переслушиваю старые интервью для архива устной истории. По гудку парома за окном сразу узнаю дом, где мы записывали разговор.",
        "I’m revisiting interviews for the oral history archive. The ferry horn outside brings back the very house where we recorded the conversation.",
        "我在为口述历史档案重听旧采访。听到窗外的渡轮汽笛声，我立刻想起了当时录音的房子。",
      ],
      [
        "Хочу записать для архива голоса тех, кто помнит старые названия причалов.",
        "I want to record people who remember the old pier names for the archive.",
        "我想为档案馆录下还记得码头旧名的人的声音。",
      ],
    ],
  },
};
