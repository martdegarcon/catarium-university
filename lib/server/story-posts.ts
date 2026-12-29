// The three translations of a post always share one variant index.
// Political positions come from campus.responses, in order of speaking.
type Copy = [ru: string, en: string, zh: string];
type StoryPosts = {
  company: Copy;
  residents: Copy;
  posts: [Copy, Copy, Copy];
  reasons?: [first: Copy, second: Copy];
};
export const storyPosts: Record<number, StoryPosts> = {
  // Диагностика морских платформ
  1: {
    company: [
      "Перед выходом в море инженеры собрали журналы смен со всех восьми платформ. Сейчас нас спрашивают, можно ли по одной записи судить об исправности датчика. Один и тот же скачок давления может быть связан и с работой оборудования, и с самим прибором.\n\nПоэтому мы сначала сверим записи с контрольными замерами на месте. До этой сверки называть причину скачков было бы преждевременно.",
      "Before heading offshore, our engineers collected shift logs from all eight platforms. Can one entry tell us whether a sensor is faulty? A pressure spike can come from the equipment or the instrument itself.\n\nWe’ll compare the logs with independent readings on site before drawing any conclusions about the cause.",
      "出海前，工程师收集了八座平台的值班记录。有人问，一条记录能否说明传感器坏了？压力突变可能来自设备运行，也可能是仪表本身的问题。\n\n我们会先在现场复测，核对记录后再判断原因。",
    ],
    posts: [
      [
        "«АВЕНТА» берёт на проверку восьми платформ журналы прошлых смен. Хорошо, что эти записи сохранились. Но кто, кроме самой бригады, сможет их увидеть?\n\nЯ бы хотела, чтобы компания опубликовала по каждой платформе время замеров и показания датчиков. По одной общей цифре мы так и не узнаем, где давление менялось ночью.",
        "Aventa is taking shift logs to its inspection of eight platforms. I’m glad those records exist. But who outside the inspection team will get to see them?\n\nI’d like Aventa to publish the times and readings for each platform. A single figure for all eight won’t tell us where the pressure changed overnight.",
        "Aventa 将带着交接班记录检查八座平台。记录留了下来是好事。可除了检查组，还有谁能看到？\n\n我希望公司逐个平台公布测量时间和传感器读数。只给一个总数，大家就无从得知夜里哪座平台的压力发生了变化。",
      ],
      [
        "После новости о проверке «АВЕНТЫ» меня спрашивают, опасно ли сейчас выходить в смену. Сам факт проверки восьми платформ ещё ничего не говорит о состоянии каждой из них.\n\nЯ бы пока не делала выводов о работе бригад. Когда появятся результаты, попрошу инженеров разобрать в эфире один конкретный случай и показать, как они сверяли записи.",
        "Since the news about Aventa, listeners have asked whether it’s safe to go on shift. An inspection of eight platforms tells us little about conditions on any one of them.\n\nI’m reserving judgment on the crews. Once the results are out, I’ll ask the engineers to walk us through one example on air and explain how they checked the logs.",
        "听说 Aventa 要检查八座平台，有听众问我现在上班是否安全。单凭这次检查还无法判断每座平台的情况。\n\n我想等结果出来再评价各班组的工作。到时我会请工程师在节目里举例说明他们怎样核对记录。",
      ],
      [
        "В сообщении «АВЕНТЫ» о проверке платформ меня зацепила одна деталь. Экран показывает последнее значение давления. А что увидит инженер утром, если за ночь давление успело упасть и вернуться к норме?\n\nВ следующем эфире хочу дать слово тем, кто заполняет журналы на платформе. Как часто вы записываете показания и что делаете, если замечаете резкий скачок?",
        "One detail in Aventa’s inspection announcement caught my attention. The screen shows the latest pressure reading. What would an engineer see in the morning if pressure fell and recovered overnight?\n\nI’d like to hear from the people who keep the logs. How often do you take readings, and what do you do if you see a sudden change?",
        "Aventa 的平台检查消息里有个细节引起了我的注意。屏幕只显示最新压力读数。如果夜间压力下降又恢复正常，工程师早上能看到什么？\n\n下期节目我想听听记录员的说法。你们多久记一次读数？发现突然波动时会怎么处理？",
      ],
    ],
    residents: [
      "Кто-нибудь видел расписание катера на повторный осмотр платформ? Если на причале уже вывесили время отправления, сфотографируйте, пожалуйста. Семьи тех, кто сейчас в море, тоже ждут новостей.",
      "Has anyone seen the boat schedule for the second platform inspection? If the departure times are up at the pier, could someone take a photo? Families of those offshore are waiting for news too.",
      "有人看到平台复检船的班次了吗？如果码头已经贴出了出发时间，麻烦拍张照片。出海人员的家属也在等消息。",
    ],
  },
  // Электронный портовый реестр
  2: {
    company: [
      "На испытаниях портового реестра попросили диспетчера оформить судно. Он взял рацию и тут же показал нам, где застрянет на первой же смене. Чтобы выбрать судно и подтвердить запись, нужны обе руки. Теперь пробуем пройти всю процедуру, не выпуская рацию.\n\nДля нас судно оформлено, когда диспетчер получил подтверждение. Если запись пришлось вносить повторно, в замер войдут обе попытки.",
      "We asked a dispatcher to register a ship in the trial system. He picked up his radio and showed us the problem. Selecting the ship and confirming the entry took both hands. Now we’re testing whether he can finish without putting the radio down.\n\nWe time registration until the dispatcher gets confirmation. If an entry has to be made twice, both attempts count.",
      "我们请调度员试用港口登记系统。他拿起对讲机，马上就发现了问题。选船和确认登记需要双手操作。现在我们正在测试能否一手拿着对讲机，一手完成登记。\n\n我们从开始登记计时，直到调度员收到确认。若需重新录入，两次操作都计入用时。",
    ],
    posts: [
      [
        "За складом у причала пропадает связь. Хочу увидеть, как «РУВЕР» восстановит незавершённую запись прямо там. В кабинете на такую проверку можно вообще не попасть.",
        "The signal drops behind the pier warehouse. I want to see Ruver recover an unfinished entry there. An office trial could miss that entirely.",
        "码头仓库后面信号会中断。我想看Ruver在那里怎么恢复未完成的登记。在办公室测试可能根本碰不到这个问题。",
      ],
      [
        "Мне нравится, что в «РУВЕР» позвали диспетчера с рацией. Теперь дайте ему исправить ошибку в названии судна. Сколько раз за это время капитану придётся выйти на связь?",
        "I like that Ruver brought in a dispatcher with a radio. Now let him correct a ship’s name. How many calls will the captain need to make?",
        "Ruver请来带着对讲机的调度员试用，这点我很赞同。接下来让他改个船名吧。船长得呼叫几次才能改好？",
      ],
      [
        "Если «РУВЕР» обещает ускорить оформление грузов, я начну отсчёт у ворот порта. Водителю важна вся очередь, даже если сама запись занимает минуту.",
        "For the Ruver port trial I’d start the clock at the gate. Drivers care about the whole queue, even if the entry itself takes a minute.",
        "Ruver想让港口手续办得更快，我会从车辆到达大门时开始计时。哪怕录入只用一分钟，司机也得排完整条队。",
      ],
    ],
    reasons: [
      [
        "Дневной тест «РУВЕР» ничего не скажет о том, как ночью исправляют накладные.",
        "The daytime trial at Ruver tells us little about correcting waybills at night.",
        "Ruver的白班测试看不出夜班怎样更正运单。",
      ],
      [
        "В смету «РУВЕР» должны войти и часы, когда приходится вести два журнала сразу.",
        "The Ruver estimate should include hours spent keeping two registers.",
        "Ruver的预算也要计入同时维护两套记录的工时。",
      ],
    ],
    residents: [
      "Днём груз оформляют меньше чем за полчаса. Мы приезжаем ночью и всё ещё везём бумажные накладные. В какое время замеряли очередь?",
      "Daytime clearance takes under half an hour. We arrive at night with paper waybills. When did they time the queue?",
      "白天办手续不到半小时。我们夜里来还要带纸质运单。排队时间是什么时候测的？",
    ],
  },
  // Фермы мидий
  3: {
    company: [
      "На схеме будущей мидийной фермы между рядами оставили проход к причалу. Завтра утром принесём карту на берег. Если вы ходите через бухту на лодке, покажите, где обычно поворачиваете к берегу и как меняется маршрут в отлив.\n\nПока не проверим ширину поворота на воде, оставим крайний ряд на схеме пунктиром. Именно там у лодок меньше всего места для манёвра.",
      "We left a lane to the pier between the proposed mussel beds. We’ll bring the map to the shore tomorrow morning. If you cross the bay by boat, please show us where you turn for the pier and how your route changes at low tide.\n\nThe outer row stays dotted on our plan until we check the turn on the water. Boats have the least room to manoeuvre there.",
      "我们在贻贝养殖区的规划图上留出了一条通往码头的水道。明早我们会把图带到岸边。平常开船横渡海湾的朋友，请帮忙标出平时转向码头的位置，以及退潮时的路线。\n\n实地核对转弯所需的水面宽度之前，图上最外一排先用虚线标出。那里留给船只转向的空间最小。",
    ],
    posts: [
      [
        "У «ТЕФОС» на плане есть проход между рядами мидий. Хорошо бы провести по нему гружёную лодку на малой воде. Тогда и обсудим ширину прохода на слушаниях.",
        "The Tefos mussel farm plan leaves a lane. Let’s take a loaded boat through at low tide before debating its width at the hearing.",
        "Tefos的贻贝养殖图上留了航道。听证会讨论宽度之前，最好先在低潮时开一条满载的船走一遍。",
      ],
      [
        "Рада, что «ТЕФОС» зовёт рыбаков на берег с картой. В эфире хочу услышать и тех, кто возвращается в бухту после темноты. Как они найдут вход в проход?",
        "I’m glad Tefos is bringing a map to the fishers. On air I also want to hear from those returning after dark. How will they find the entrance?",
        "很高兴Tefos愿意带地图去海边听渔民的意见。我还想请天黑后回港的人上节目，说说夜里怎么找到航道入口。",
      ],
      [
        "Участки под мидии можно передвинуть на бумаге за минуту. Сколько топлива уйдёт на ежедневный обход фермы «ТЕФОС»? Хочу спросить об этом капитанов до слушаний.",
        "Moving mussel beds on paper takes a minute. How much fuel would a daily detour around the Tefos farm take? I’ll ask the skippers before the hearing.",
        "图上移动养殖区只需一分钟。每天绕过Tefos的养殖区要多烧多少油？听证会前我想先问问船长。",
      ],
    ],
    reasons: [
      [
        "Если «ТЕФОС» оставит узкий проход, рыбаки будут терять время на каждом рейсе.",
        "A narrow lane at the Tefos farm would cost fishers time on every trip.",
        "Tefos若只留窄道，渔民每次出船都会耽误时间。",
      ],
      [
        "По остальным участкам «ТЕФОС» ещё придётся договариваться с рыбаками.",
        "Tefos still needs agreement with fishers on the other sites.",
        "其余地块仍需Tefos与渔民协商。",
      ],
    ],
    residents: [
      "Ферме оставили половину участков. Кто выходит из бухты в сумерках, видно ли теперь проход? Мы всё ещё ждём ответа насчёт светящихся буёв.",
      "The farm got half the sites. Can those sailing at dusk see the lane now? We’re still waiting to hear about lighted buoys.",
      "养殖场获批了一半地块。傍晚出湾的船能看清航道了吗？发光浮标的事还没有答复。",
    ],
  },
  // Укрепление набережной
  4: {
    company: [
      "Замеряем проход вдоль набережной с обычной рыночной тележкой. Она шире, чем казалось на плане.\n\nПредлагаем оставить проход к рынку и укреплять берег по участкам. Переставлять ограждение придётся чаще, поэтому такой график займёт больше времени.",
      "Testing the waterfront route with a market cart. It is wider than it looked on the plan.\n\nWe favour keeping market access open and reinforcing the shore in sections. Moving the barriers more often will lengthen the job.",
      "我们正在用市场手推车测量滨水通道，车比图上看起来宽。\n\n我们建议保留市场通道，分段加固岸线。围挡需要多次移动，工期会相应延长。",
    ],
    posts: [
      [
        "«КАТСТРОЙ» проверяет проход с тележкой. А если навстречу идёт покупатель с коляской? Утром на набережной разойтись трудно даже без ограждений.",
        "Katstroy is testing the route with a cart. What if a shopper with a pushchair comes the other way? Mornings are tight even without fences.",
        "Katstroy正在用手推车测试通道。对面要是来了推婴儿车的顾客呢？早晨即使没有围挡，海滨路上错车也很难。",
      ],
      [
        "Пусть ремонт у «КАТСТРОЙ» займёт дольше, если рынок останется доступным. Для продавца свежей рыбы неделя без покупателей дороже месяца за ограждением с открытым проходом.",
        "I’d give Katstroy more time if the market stays accessible. For a fish seller a week without customers costs more than a month behind a fence with a way through.",
        "只要市场还能进出，我愿意给Katstroy多一点施工时间。对鱼贩来说，停业一周的损失比隔着围挡营业一个月还大。",
      ],
      [
        "В споре о сроках работ «КАТСТРОЙ» потерялась разгрузка товара. По какой улице привезут ящики к открытию рынка, если перекроют набережную?",
        "One thing missing from the debate over the Katstroy timetable is deliveries. Which street will the crates come down before opening if the waterfront closes?",
        "大家争论Katstroy的工期时忽略了卸货。海滨路如果封闭，开市前货箱要从哪条街运进来？",
      ],
    ],
    reasons: [
      [
        "График «КАТСТРОЙ» затронет и тех, кто привозит товар из соседних сёл.",
        "The Katstroy schedule affects deliveries from neighbouring villages too.",
        "Katstroy的施工安排也会影响邻村送货。",
      ],
      [
        "Более долгий ремонт у «КАТСТРОЙ» может обойтись городу дешевле, если рынок продолжит работу.",
        "A longer job by Katstroy may cost the town less if traders stay open.",
        "只要市场不停业，Katstroy延长工期反而可能让全市少花钱。",
      ],
    ],
    residents: [
      "У прилавков повесили схему объезда на все шесть недель. Водители, отметьте на ней, где утром можно разгрузить ящики, не загораживая проезд спасателям.",
      "We posted the six-week detour at the stalls. Drivers, please mark where you can unload in the morning without blocking emergency access.",
      "摊位上贴了六周施工期的绕行图。请司机标出早上能卸货又不挡救援通道的位置。",
    ],
  },
  // Кредитование рыбацких артелей
  5: {
    company: [
      "Артели просили учитывать сезонность улова. Обсуждаем, как отразить её в графике платежей.\n\nПлатёж после продажи улова удобнее для артели. До подписания договора предлагаем сравнить общую сумму процентов при обоих графиках.",
      "Fishing cooperatives asked for seasonal repayments. We are looking at how to schedule them.\n\nA payment after the catch is sold suits the cooperative. Before signing, we suggest comparing total interest under both schedules.",
      "渔业合作社希望按捕捞季节还款，我们正在讨论日程。\n\n卖完渔获再还款对合作社更方便。签约前，我们建议把两种还款计划的利息总额放在一起比较。",
    ],
    posts: [
      [
        "«ГАРСОН» готов обсуждать сезонные платежи. Но что останется у артели, если в залоге единственное судно и сезон сорвётся? Именно этот пункт договора я прочту первым.",
        "Garson is open to seasonal payments. What happens after a failed season if the cooperative’s only boat is collateral? That’s the clause I’d read first.",
        "Garson愿意讨论按季还款。可如果唯一的船已经抵押，渔季又歉收，合作社还剩什么？我会先看合同里这一条。",
      ],
      [
        "Перенести взнос на конец путины кажется разумным. Прошу «ГАРСОН» показать на одном и том же займе, сколько артель переплатит за такую отсрочку.",
        "Moving the instalment to the end of the fishing season makes sense. I’d like Garson to show what that delay costs on the same loan.",
        "把还款推到渔季结束听起来合理。我希望Garson用同一笔贷款算算延期要多付多少钱。",
      ],
      [
        "Сколько денег после первого взноса останется на сети и топливо? Без этой цифры мне трудно оценить предложение «ГАРСОН» по обновлению флота.",
        "How much will be left for nets and fuel after the first instalment? Without that figure I can’t judge the Garson fleet loan offer.",
        "付完第一期款，还剩多少钱买网和燃油？没有这个数字，我很难评价Garson的船队更新贷款。",
      ],
    ],
    reasons: [
      [
        "Даже сезонный график «ГАРСОН» не спасёт заёмщика при плохом улове.",
        "Even the seasonal plan at Garson may fail a borrower after a poor catch.",
        "即使Garson允许按季还款，歉收时借款人也可能无力偿还。",
      ],
      [
        "У рыбаков должно остаться время исправить документы для «ГАРСОН» до начала сезона.",
        "Fishers need time to correct their paperwork for Garson before the season starts.",
        "渔民需要在渔季前有时间修正交给Garson的材料。",
      ],
    ],
    residents: [
      "Из восьми артелей трём отказали. Можно ли повторно подать заявку до начала сезона? Нам пора заказывать сети.",
      "Three of eight cooperatives were turned down. Can we reapply before the season? We need to order nets soon.",
      "八家合作社中有三家未获批准。能在渔季前重新申请吗？我们得订渔网了。",
    ],
  },
  // Ночной грузовой терминал
  6: {
    company: [
      "После заката разметку у ворот терминала почти не видно из кабины. Проверяем освещение вместе с водителями.\n\nСчитаем, что ночной режим стоит сначала испытать на нескольких рейсах. Замерим, сколько времени машины проводят у ворот с работающим двигателем.",
      "Drivers can barely see the gate markings after sunset. We are testing the lighting with them.\n\nWe favour a limited trial of night calls. We’ll time how long trucks idle at the gate.",
      "日落后司机很难看清货站入口标线，我们正在一起检查照明。\n\n我们主张先选几个航次试行夜间卸货，并记录卡车在门口怠速等待的时间。",
    ],
    posts: [
      [
        "У ворот «РИУТРАНС» станет светлее. Куда направят прожекторы? Из окон домов у причала хорошо видно каждый поворот грузовика.",
        "The Riutrans gates will be brighter. Where will the floodlights point? Every turn a truck makes is visible from homes by the pier.",
        "Riutrans门口要加照明，灯光会照向哪儿？码头附近的住户从窗户里能看清卡车的每次转弯。",
      ],
      [
        "Везти груз ночью удобнее, пока на дорогах пусто. Поддержу пробные рейсы «РИУТРАНС», если в дни разгрузки шум замерят у спален ближайших домов.",
        "Empty roads make night deliveries easier. I’d back a trial by Riutrans if noise is measured outside nearby bedrooms during unloading.",
        "夜里路空，运货方便。只要卸货时在附近住户卧室窗外测噪声，我支持Riutrans试运行。",
      ],
      [
        "Хочу записать для блога одну ночь у терминала «РИУТРАНС». Гул у ворот и удар контейнера о площадку звучат совсем по-разному. Какой из них чаще будит соседей?",
        "I want to record a night at the Riutrans terminal. An idling engine and a container hitting the ground sound quite different. Which wakes the neighbours more often?",
        "我想在Riutrans的码头录一夜的声音。发动机低鸣和集装箱落地的声音很不一样。哪一种更常把邻居吵醒？",
      ],
    ],
    reasons: [
      [
        "У ворот «РИУТРАНС» прибор уловит моторы, а у домов может быть слышнее разгрузка.",
        "At the Riutrans gate meters pick up engines. At home unloading may sound louder.",
        "Riutrans门口测到的是发动机声，住宅旁卸货声可能更明显。",
      ],
      [
        "Месяца работы «РИУТРАНС» в таком режиме хватит для первого сравнения.",
        "A month of this schedule at Riutrans should allow an initial comparison.",
        "Riutrans按此方式运行一个月就能做初步比较。",
      ],
    ],
    residents: [
      "Месяц будем записывать, когда нас будит разгрузка. Соседи, указывайте в журнале и этаж, и куда выходят окна.",
      "We’ll log unloading noise that wakes us during the trial month. Please note your floor and which way the windows face.",
      "试行这一个月，我们会记下被卸货声吵醒的时间。邻居们也请写上楼层和窗户朝向。",
    ],
  },
  // Контроль качества лекарств
  7: {
    company: [
      "Проверку партии начинаем с пломб на коробках. Снимки передаём лаборатории вместе с образцами.\n\nПредлагаем проверять поставку по отдельным партиям. Если лаборатории нужны дополнительные образцы из одной коробки, остальные партии можно оценивать независимо.",
      "We check the seals first. Photos go to the lab with the samples.\n\nWe favour checking each batch separately. If the lab needs more samples from one box, other batches can still be assessed independently.",
      "先检查药箱封条，照片与样品一并送交实验室。\n\n我们建议分批检验。即使实验室需要从某一箱追加取样，其他批次仍可单独评估。",
    ],
    posts: [
      [
        "Фото пломбы у «РИУФАРМ» есть. А кто зафиксирует время вскрытия коробки в аптеке? При споре о повреждении без второй отметки разобраться будет трудно.",
        "Riufarm has a photo of the seal. Who records when the pharmacy opens the box? A damage claim will be hard to settle without that second record.",
        "Riufarm有封条照片。药店开箱的时间由谁记录？缺少第二份记录，发生破损争议就很难说清。",
      ],
      [
        "Поддерживаю раздельную проверку партий у «РИУФАРМ». Если лекарство уже проверили, зачем пациенту ждать результатов по остальной поставке?",
        "I support separate batch checks at Riufarm. Why should patients wait for the whole shipment once their medicine has cleared inspection?",
        "我支持Riufarm分批检验。患者要用的药已经检验合格，为什么还要等整批货的结果？",
      ],
      [
        "Если понадобится повторный анализ, кто получит счёт? Хочу услышать от «РИУФАРМ», может ли эта сумма попасть в цену лекарства на аптечной полке.",
        "If another test is needed, who gets the bill? I’d like Riufarm to say whether that cost could reach the pharmacy shelf price.",
        "如果需要复检，谁来付钱？我希望Riufarm说明这笔费用会不会算进药店的零售价。",
      ],
    ],
    reasons: [
      [
        "Покупатели не выбирали лабораторию для «РИУФАРМ» и не должны оплачивать повторный анализ.",
        "Customers didn’t choose the lab for Riufarm and shouldn’t pay for another test.",
        "顾客没有替Riufarm选实验室，也不该承担复检费。",
      ],
      [
        "Нужно сверить, в каком состоянии «РИУФАРМ» передала коробки аптекам.",
        "We need to check the condition of the boxes when Riufarm handed them to pharmacies.",
        "要核实Riufarm把药箱交给药店时包装是否完好。",
      ],
    ],
    residents: [
      "Две партии задержали. В аптеке нам назвали номера серий, а в рецепте только название лекарства. Как узнать, можно ли уже прийти за ним?",
      "Two batches are on hold. The pharmacy gave us batch numbers but our prescriptions only show names. How do we know when to collect them?",
      "两批药暂缓发放。药店说的是批号，处方上只有药名。怎么知道现在能不能取药？",
    ],
  },
  // Подводная линия связи
  8: {
    company: [
      "Водолазы принесли снимки дна. Сверяем маршрут кабеля с местами стоянки судов.\n\nПрокладка кабеля обойдётся дешевле, если сразу предусмотреть свободные каналы. Обслуживать их придётся с первого дня, даже пока ими никто не пользуется.",
      "Divers brought back seabed photos. We are checking the cable route against anchorages.\n\nLeaving spare channels now costs less than laying another cable. They will need maintenance from day one, even while idle.",
      "潜水员带回海床照片，正在将电缆路线与锚地核对。\n\n现在预留通道比以后再铺一条电缆便宜。即使暂时无人使用，这些通道从第一天起也需要维护。",
    ],
    posts: [
      [
        "У «ТЕЛАНТО» будет двадцать каналов. Если школа попросит один из них для видеоуроков, за какое время до начала занятий придётся подать заявку?",
        "Telanto will have twenty channels. How far ahead would a school have to book one for video lessons?",
        "Telanto将有二十条通道。学校想用其中一条上视频课，需要提前多久申请？",
      ],
      [
        "Идея «ТЕЛАНТО» оставить резерв мне нравится. Но платить за пустой канал круглый год маленькой школе вряд ли по силам. Можно ли делить его по расписанию?",
        "I like the spare capacity proposed by Telanto. A small school can hardly pay for an idle channel all year. Could schools share it on a timetable?",
        "我赞成Telanto预留容量。小学校很难全年付费养着一条闲置通道。几所学校能不能按课表共用？",
      ],
      [
        "Сначала хотелось бы увидеть на одной карте трассу кабеля «ТЕЛАНТО» и стоянки судов. Кто будет отвечать за ремонт, если якорь зацепит линию?",
        "I’d like to see the Telanto cable route and the anchorages on one chart. Who pays for repairs if an anchor catches the line?",
        "我想先在同一张图上看看Telanto的电缆路线和锚地。船锚勾住电缆时，谁来承担维修费用？",
      ],
    ],
    reasons: [
      [
        "Иначе школы будут конкурировать за каналы «ТЕЛАНТО» с коммерческими заказчиками.",
        "Schools would otherwise compete with businesses for channels from Telanto.",
        "否则学校就得与企业争用Telanto的通道。",
      ],
      [
        "Даже пустой канал требует обслуживания со стороны «ТЕЛАНТО».",
        "Even an idle channel requires maintenance by Telanto.",
        "空闲通道也需要Telanto维护。",
      ],
    ],
    residents: [
      "Каналы в резерве есть. Когда школы смогут их бронировать? Учителям двух островов нужно согласовать один час для общего урока.",
      "There’s spare capacity now. When can schools book it? Teachers on two islands need the same hour for a joint class.",
      "线路有了预留容量。学校什么时候能预约？两座岛的老师要协调同一节课的时间。",
    ],
  },
  // Тропы Итугума
  9: {
    company: [
      "Прошли тропу в обратную сторону. За поворотом указатель закрывают ветки.\n\nМы предлагаем считать посетителей на туристическом маршруте. Тропу к источнику надо обозначить до начала продажи билетов, иначе очередь в кассу перекроет проход.",
      "We walked the trail backwards. Branches hide the sign around the bend.\n\nWe propose counting visitors on the tourist route. The spring path needs signs before ticket sales start or the queue will block it.",
      "反向走了一遍步道，发现弯道的路牌被树枝遮住了。\n\n我们建议在游览路线上统计游客。售票前要标明通往泉眼的小路，否则排队的人会堵住通道。",
    ],
    posts: [
      [
        "С канистрой к источнику ходят каждый день. Хочу, чтобы в «ТУРИУМ» показали, где сворачивать к воде до кассы. Из-за веток с обратной стороны знака почти не видно.",
        "People carry cans to the spring every day. I’d like Turium to show where to turn off before the ticket booth. Branches hide the sign on the way back.",
        "每天都有人提桶去泉眼打水。我希望Turium标明售票处前的岔路。回程时树枝几乎把牌子挡住了。",
      ],
      [
        "Ограничить поток на тропе разумно. Если все места у «ТУРИУМ» заберут туроператоры, как на маршрут попадёт человек, который пришёл пешком из соседнего села?",
        "Limiting trail traffic makes sense. If tour operators take every slot at Turium, how will someone walking over from the next village get in?",
        "限制步道人流有道理。要是旅行社包下了Turium的全部名额，邻村步行来的居民怎么进去？",
      ],
      [
        "Кому доверить распределение мест на тропе «ТУРИУМ»? Я бы дала слово сельским советам. Они знают, в какие дни к источнику идёт больше всего местных.",
        "Who should allocate places on the Turium trail? I’d give village councils a say. They know when residents use the spring most.",
        "Turium步道的名额由谁分配？我想听听村委会的意见。他们知道哪几天来泉眼取水的居民最多。",
      ],
    ],
    reasons: [
      [
        "Жители знают, где маршрут «ТУРИУМ» пересекается с дорогой к воде.",
        "Residents know where the Turium trail crosses the path to the spring.",
        "居民知道Turium的步道在哪里与取水小路交叉。",
      ],
      [
        "У всех претендентов на места у «ТУРИУМ» должны быть одинаковые условия.",
        "All bidders for slots at Turium should face the same terms.",
        "申请Turium名额的各方应当遵守相同条件。",
      ],
    ],
    residents: [
      "Утром прошли с канистрами мимо кассы. На развилке знак обращён к туристам. Со стороны деревни его закрывают ветки.",
      "We walked past the ticket booth with our cans this morning. The sign faces visitors. Branches hide it from the village side.",
      "早上我们提着桶绕过了售票处。岔路口的牌子朝着游客，从村子这边看被树枝挡住了。",
    ],
  },
  // Датчики уровня воды
  10: {
    company: [
      "У шлюза поставили мерную рейку рядом с датчиком. Теперь показания можно сверять прямо с берега.\n\nОдна поездка с переносным прибором позволит проверить сразу несколько постов. Держать запас оборудования на каждом берегу дороже.",
      "A staff gauge beside the sensor lets us check the readings from shore.\n\nA single trip with a portable gauge can cover several stations. Keeping spares on both banks costs more.",
      "水闸传感器旁装上了水尺，岸边就能核对读数。\n\n带一台便携仪表出行就能检查多个站点。两岸都备设备成本更高。",
    ],
    posts: [
      [
        "У «СЕЯ» есть мерная рейка у шлюза. А кто предупредит жителей ниже по течению, если связь пропадёт во время подъёма воды?",
        "Seya has a gauge at the lock. Who warns people downstream if the signal fails as the river rises?",
        "Seya在船闸装了水尺。水位上涨时如果通信中断，谁来通知下游居民？",
      ],
      [
        "Прежде чем спорить о запасных датчиках, предлагаю «СЕЯ» засечь время пути между берегами Сеи в паводок. Сколько продлится перерыв в наблюдениях?",
        "Before debating spare sensors, I’d ask Seya to time a crossing of the Seya in flood. How long would readings be interrupted?",
        "讨论备用传感器之前，建议Seya测一下汛期渡河要多久。监测会中断多长时间？",
      ],
      [
        "Хорошо, что «СЕЯ» оставляет видимую с берега шкалу. Давайте в один час сверим фото рейки с данными станции и прочтём обе цифры в эфире.",
        "I’m glad the Seya gauge is visible from shore. Let’s compare a photo with the station reading at the same hour and broadcast both figures.",
        "很高兴从岸边就能看到Seya的水尺。我们可以把同一时刻的照片与测站读数对照，在节目里公布两个数值。",
      ],
    ],
    reasons: [
      [
        "В паводок бригада «СЕЯ» может не успеть переправиться через реку.",
        "A crew from Seya may be unable to cross in time during a flood.",
        "汛期Seya的维修队可能来不及过河。",
      ],
      [
        "Пока едет машина «СЕЯ», уровень можно сверять по рейке.",
        "The gauge can be read while the Seya vehicle is on its way.",
        "Seya的车赶来之前可以先读水尺。",
      ],
    ],
    residents: [
      "Пока ждём недостающий датчик, отмечаем уровень на опоре моста. Куда передать записи, чтобы потом сверить их со станцией?",
      "While we wait for the missing sensor we mark levels on the bridge pier. Where can we send the log for comparison with the station?",
      "等传感器补齐期间，我们在桥墩标记水位。记录交给谁才能日后和测站核对？",
    ],
  },
  // Береговые маяки
  11: {
    company: [
      "С моря огни посёлка сливаются с маяком. Запросили у капитанов фотографии с разных курсов.\n\nС пульта видно, горит ли лампа. Различим ли её свет на фоне посёлка, нам могут сказать только с воды.",
      "Village lights blend into the beacon at sea. We asked captains for photos from several headings.\n\nThe console shows whether the lamp is on. Only crews at sea can say if it stands out against the village lights.",
      "从海上看村灯和灯塔混在一起，我们请船长从不同航向拍照。\n\n控制台能显示灯是否亮着。灯光能否从村庄的灯火中分辨出来，只有船上的人知道。",
    ],
    posts: [
      [
        "«МАЯК ИТУГУМА» просит снимки с разных курсов. Я бы начала с тех, кто идёт в порт на маленькой лодке. С такой высоты берег выглядит иначе.",
        "Itugum Beacon wants pictures from different bearings. I’d start with crews on small boats. The shore looks different that close to the water.",
        "Itugum Beacon征集不同航向的照片。我想先问问开小船进港的人，贴近水面看到的岸线很不一样。",
      ],
      [
        "Если на маяках «МАЯК ИТУГУМА» оставят только удалённый пост, кому капитан сможет позвонить перед выходом в туман? Хочу услышать ответ до перевода службы.",
        "If Itugum Beacon switches to remote watch only, whom can a captain call before sailing in fog? I’d like an answer before the change.",
        "如果Itugum Beacon只保留远程值守，船长在雾天出航前能给谁打电话？我想在切换前听到答复。",
      ],
      [
        "Пульт «МАЯК ИТУГУМА» может заметить погасший огонь быстрее человека. Но сколько времени займёт дорога ремонтников до самого дальнего маяка ночью?",
        "The Itugum Beacon console might spot a dead light faster than a keeper. How long will it take a crew to reach the farthest beacon at night?",
        "Itugum Beacon的控制台也许比守塔人更早发现灯灭了。可夜间维修人员要多久才能赶到最远的灯塔？",
      ],
    ],
    reasons: [
      [
        "С пульта «МАЯК ИТУГУМА» не видно, различим ли огонь с борта лодки.",
        "The Itugum Beacon console cannot show whether a boat crew can distinguish the light.",
        "Itugum Beacon的控制台看不出小船上的人能否辨认灯光。",
      ],
      [
        "Хочу видеть у «МАЯК ИТУГУМА» норматив времени выезда к каждому маяку.",
        "I want Itugum Beacon to set a response time for each beacon.",
        "我希望Itugum Beacon为每座灯塔制定响应时限。",
      ],
    ],
    residents: [
      "Ещё неделю у маяка есть дежурные. По какому номеру капитанам звонить перед выходом, когда бригада уедет?",
      "The crew stays at the beacon another week. What number should skippers call before sailing once they leave?",
      "灯塔还会有人值守一周。维修队离开后，船长出航前该打哪个电话？",
    ],
  },
  // Парусные ткани
  12: {
    company: [
      "Первый образец парусины намочили морской водой. Повторим замеры после сушки.\n\nПредлагаем сравнить стоимость готового паруса. Если ткань сильно садится, на один заказ уйдёт больше метров.",
      "We soaked the first canvas sample in seawater. We will measure it again once dry.\n\nWe’d compare the cost of a finished sail. Cloth that shrinks more takes more metres per order.",
      "首块帆布样品已用海水浸泡，晾干后复测。\n\n我们建议比较成品帆的成本。布料缩水越多，每份订单用布越多。",
    ],
    posts: [
      [
        "У «РИУТЕКС» есть результаты замеров после сушки? Я бы подождал их, прежде чем выбирать самую дешёвую парусину по цене за метр.",
        "Does Riutex have the measurements after drying? I’d wait for them before choosing sailcloth by price per metre.",
        "Riutex有晾干后的测量结果了吗？我会等结果出来再按每米价格选帆布。",
      ],
      [
        "Если верфь отдаст часть заказа «РИУТЕКС» заранее, чем убедиться в качестве местного полотна? Дайте мастерам сшить образцы без фабричных ярлыков.",
        "If the yard promises Riutex part of the order up front, how will it judge the local cloth? Let sailmakers sew unlabelled samples.",
        "如果船厂预先把部分订单给Riutex，怎么判断本地布料的质量？不妨让制帆师试缝去掉厂标的样布。",
      ],
      [
        "Мне важен срок замены порванного паруса. Может ли «РИУТЕКС» поставить небольшой отрез посреди сезона, когда верфь уже получила основной заказ?",
        "I care about repair times. Can Riutex supply a small cut midseason after the main order has gone to the yard?",
        "我关心的是破帆多久能修好。船厂收到大单后，Riutex能在旺季中途再供一小段布吗？",
      ],
    ],
    reasons: [
      [
        "Пусть «РИУТЕКС» и другие поставщики назовут цену на одинаковый метраж после усадки.",
        "Riutex and other suppliers should quote the same length after shrinkage.",
        "Riutex和其他供应商应按缩水后的相同长度报价。",
      ],
      [
        "У местных ткачей появится возможность планировать закупки сырья для заказа «РИУТЕКС».",
        "Local weavers could plan their purchases of yarn for the Riutex order.",
        "当地织工可以据此为Riutex的订单安排原料采购。",
      ],
    ],
    residents: [
      "На верфь привезли оба полотна. Оставьте нам по отрезу для одинаковых швов. После первой просушки покажем, где ткань стянуло.",
      "Both fabrics have arrived. Save us a piece of each for matching seams. After drying we’ll show where the cloth puckers.",
      "两种帆布都到船厂了。请各留一块让我们用相同针法试缝，晾干后看看哪里起皱。",
    ],
  },
  // Северные турбины
  13: {
    company: [
      "Для доставки лопастей проверяем каждый поворот северной дороги.\n\nНа испытаниях хотим вести два журнала рядом. В одном будет выработка, в другом время пролёта птиц у мыса.",
      "We are checking every bend on the northern road before the blades arrive.\n\nWe want two logs during testing, one for power generation and another for bird passages at the cape.",
      "叶片运抵前，我们正在检查北部道路的每处弯道。\n\n试运行时我们想同时保留两份记录，分别记下发电量和鸟群飞过海角的时间。",
    ],
    posts: [
      [
        "Пока «КАТВЕТЕР» проверяет дорогу для лопастей, хочу увидеть схему пролёта птиц над мысом. Где окажутся обе турбины на этой карте?",
        "While Katwind checks the blade delivery route, I’d like a map of bird flights over the cape. Where do the two turbines sit on it?",
        "Katwind在检查叶片运输路线。我想看看海角上空的鸟类迁飞图，两台风机在图上什么位置？",
      ],
      [
        "Остановка на весь сезон обойдётся дорого. Поддержу короткие паузы у «КАТВЕТЕР», если наблюдатели успевают предупредить оператора до подлёта стаи.",
        "A season-long stop is costly. I’d support short pauses at Katwind if observers can alert the operator before a flock arrives.",
        "停整个迁徙季代价很高。如果观察员能在鸟群到达前通知操作员，我支持Katwind短时停机。",
      ],
      [
        "Сколько минут проходит от первого сигнала с мыса до полной остановки лопастей «КАТВЕТЕР»? Вот что я бы измерил на испытаниях в первую очередь.",
        "How many minutes from the first alert at the cape until the blades at Katwind stop moving? That’s the first test I’d run.",
        "从海角发出预警到Katwind的叶片完全停下要几分钟？我想先测这个。",
      ],
    ],
    reasons: [
      [
        "При плохой видимости наблюдатели «КАТВЕТЕР» могут заметить стаю слишком поздно.",
        "In poor visibility observers at Katwind may spot a flock too late.",
        "能见度差时，Katwind的观察员可能发现鸟群太晚。",
      ],
      [
        "Пусть «КАТВЕТЕР» публикует журнал остановок вместе с данными о пролётах.",
        "Katwind should publish the shutdown log alongside flight observations.",
        "Katwind应同时公布停机和鸟群经过的记录。",
      ],
    ],
    residents: [
      "С мыса записывали время пролёта стай. Можно получить часы остановки турбин за те же ночи? У нас есть записи и за безветренные дни.",
      "We logged flocks passing the cape. Can we get turbine shutdown times for those nights? Our notes include calm days too.",
      "我们在海角记下了鸟群经过的时间。能拿到同几晚的停机记录吗？无风的日子我们也有记录。",
    ],
  },
  // Питомник риса
  14: {
    company: [
      "Подписываем лотки с рассадой. В этом сезоне в журнале отдельно отмечаем температуру воды.\n\nДля нас важно, чтобы лотки забирали сразу после выгрузки. Просим каждое хозяйство заранее назвать время, когда оно сможет принять рассаду.",
      "Labelling seedling trays. Water temperature gets a separate column this season.\n\nWe need trays collected straight after unloading. Each farm should tell us when it can receive the seedlings.",
      "正在给秧苗盘贴标签，本季单独记录水温。\n\n秧盘卸车后需要马上领走。请各农场提前告知能接收秧苗的时间。",
    ],
    posts: [
      [
        "У восьми хозяйств один питомник «ГИЦЕМ». Если рассады на всех сразу не хватит, я бы первой отправила машину туда, где нечем пересеять поле.",
        "Eight farms share the Gitsem nursery. If there aren’t enough seedlings for everyone at once, I’d send the first truck to the farm with no reserve.",
        "八家农场共用Gitsem的育苗场。如果秧苗没法一次供齐，我建议首车先送给没有备用秧苗的农场。",
      ],
      [
        "Фермеры внесли аванс за рассаду «ГИЦЕМ». Будут ли они знать свою очередь до того, как наймут людей на посадку?",
        "Farmers have paid deposits for seedlings from Gitsem. Will they know their place in the queue before hiring planting crews?",
        "农户已向Gitsem预付了秧苗款。他们在雇人插秧之前能知道领取顺序吗？",
      ],
      [
        "В журнале «ГИЦЕМ» отмечают температуру воды. Хочется проследить и за тем, сколько времени лоток проводит на солнце по дороге к фермеру.",
        "Gitsem records water temperature. I’d also track how long each tray spends in the sun on its way to the farm.",
        "Gitsem记录了水温。我还想知道每盘秧苗送到农户手里之前在太阳下晒了多久。",
      ],
    ],
    reasons: [
      [
        "Для части хозяйств задержка поставки «ГИЦЕМ» означает пропуск срока посадки.",
        "For some farms a delay at Gitsem means missing the planting window.",
        "Gitsem延迟供苗可能让部分农场错过栽种期。",
      ],
      [
        "Фермеры уже рассчитали площадь посадок по оплаченным заявкам в «ГИЦЕМ».",
        "Farmers have based planting areas on orders paid for at Gitsem.",
        "农户已经按照向Gitsem付款的订单安排了种植面积。",
      ],
    ],
    residents: [
      "Рассаду повезут в два приёма. Сообщите, кто попал во вторую очередь, пока мы не вызвали людей на посадку.",
      "Seedlings will arrive in two runs. Tell us who’s on the second run before we call in the planting crews.",
      "秧苗要分两次送来。请在我们叫人插秧前告知哪些农场排在第二批。",
    ],
  },
  // Школьные атласы
  15: {
    company: [
      "В пробном оттиске атласа перепутаны два похожих названия бухт. Спасибо учителям за внимательную вычитку.\n\nПеред печатью хотим собрать замечания школ на одном экземпляре карты. Так две правки одного названия не попадут в разные тиражи.",
      "Teachers spotted two swapped bay names in the atlas proof. Thank you for reading so carefully.\n\nWe want schools to mark corrections on a single master map before printing, so editions won’t disagree on a place name.",
      "老师发现地图册样张上两个海湾的名字标反了，感谢细心校对。\n\n印刷前，我们希望学校在同一张底图上标注修改意见，避免不同印次出现不同的地名。",
    ],
    posts: [
      [
        "Учителя нашли у «КАТЛИСТ» перепутанные бухты. Я бы открыл пробную карту всем прибрежным школам. Дети, которые там живут, заметят и другие неточности.",
        "Teachers caught a mix-up between bays at Katlist. I’d share the proof with all coastal schools. Local children may catch other mistakes.",
        "老师发现Katlist把两个海湾弄反了。我建议让所有沿海学校看校样，当地孩子也许还能发现别的错误。",
      ],
      [
        "Раз ошибка обнаружилась до печати, у «КАТЛИСТ» ещё есть время исправить карту. Зачем сейчас брать со школ деньги за новые экземпляры?",
        "The mistake surfaced before printing, so Katlist still has time to fix the map. Why should schools pay for replacement copies now?",
        "错误在印刷前就发现了，Katlist还有时间改图。为什么要让学校再出钱换书？",
      ],
      [
        "Кто у «КАТЛИСТ» решит, какое из двух похожих названий поставить на карте? Очень хочу увидеть источник, по которому сверяют подписи бухт.",
        "Who at Katlist decides which of the two similar names belongs on the map? I’d like to see the source used to check the bay labels.",
        "Katlist由谁决定两个相似名称在图上的位置？我想看看核对海湾名称用的资料。",
      ],
    ],
    reasons: [
      [
        "Пусть учителя увидят правки «КАТЛИСТ» до того, как карты попадут в классы.",
        "Teachers should see the corrections by Katlist before the maps reach classrooms.",
        "教师应在地图进教室前看到Katlist的修改。",
      ],
      [
        "Если «КАТЛИСТ» получит несколько несовместимых списков правок, какие подписи пойдут в печать?",
        "If Katlist receives conflicting corrections, which names go to print?",
        "若Katlist收到相互冲突的修改意见，最终印哪个地名？",
      ],
    ],
    residents: [
      "На отдельной карте оба острова есть. Если вкладыш потеряется, где школе взять ещё один без покупки всего атласа?",
      "Both islands appear on the insert. If it gets lost, where can a school get another without buying a whole atlas?",
      "补页上两个岛都有了。补页丢了，学校去哪里补领才不用重买整本地图册？",
    ],
  },
  // Мобильная клиника
  16: {
    company: [
      "Проверили, как развернуть мобильную клинику на маленькой сельской площади. Нужен свободный подъезд сбоку.\n\nПри составлении маршрута закладываем время на осмотр каждого пациента. Если на площади тесно, лучше заранее подобрать другую стоянку.",
      "We tried setting up the mobile clinic in a small village square. We need side access.\n\nOur route allows time for each consultation. Where a square is cramped, we’d rather choose another stop in advance.",
      "流动诊所在村广场试装，需要预留侧面通道。\n\n我们安排行程时会留出每位患者的问诊时间。广场太窄的地方最好提前另选停车点。",
    ],
    posts: [
      [
        "Девять посёлков в маршруте «РИУКЛИНИК». Сколько времени останется на приём в последнем, если первая остановка затянется? Задам этот вопрос врачам в эфире.",
        "There are nine villages on the Riuclinic route. How much consultation time will the last one get if the first visit runs over? I’ll ask the doctors on air.",
        "Riuclinic的路线经过九个村庄。如果第一站延误，最后一站还剩多少看诊时间？我会在节目里问医生。",
      ],
      [
        "Для пожилого человека даже бесплатный билет в районный центр не решает вопроса с дорогой до остановки. Надеюсь, «РИУКЛИНИК» сохранит самый дальний выезд.",
        "Even a free fare to the district centre leaves older patients with the walk to the bus stop. I hope Riuclinic keeps the most distant visit.",
        "即使去区中心的车票免费，老人也得先走到车站。希望Riuclinic保留最远的一站。",
      ],
      [
        "Хочу предложить «РИУКЛИНИК» передавать часы приёма по местному радио. Мобильная клиника может приехать точно по графику и не встретить тех, кто о нём не узнал.",
        "I’d like Riuclinic to announce clinic hours on local radio. A mobile clinic can arrive right on time and still miss patients who never heard the schedule.",
        "建议Riuclinic通过当地广播公布接诊时间。巡诊车准时到了，不知道时间的患者也可能错过。",
      ],
    ],
    reasons: [
      [
        "Самым пожилым пациентам трудно добраться даже до остановки по дороге к врачам «РИУКЛИНИК».",
        "For older patients even reaching a bus to the Riuclinic clinic can be difficult.",
        "高龄患者去Riuclinic看病，连走到车站都很困难。",
      ],
      [
        "На деньги за один дальний выезд «РИУКЛИНИК» можно организовать поездки на несколько дат.",
        "The cost of one distant trip by Riuclinic could cover patient travel on several dates.",
        "Riuclinic一次远程巡诊的费用可以安排患者分几天出行。",
      ],
    ],
    residents: [
      "Врачи добрались ещё до двух посёлков. Мы разнесли расписание пожилым соседям. Сохранится ли этот маршрут в следующем месяце?",
      "Doctors reached two more villages. We gave older neighbours the timetable. Will the route run next month too?",
      "医生又到了两个村。我们给老人送去了时间表。下个月还走这条路线吗？",
    ],
  },
  // Межостровная переправа
  17: {
    company: [
      "Сверяем расписание парома с первым автобусом от пристани.\n\nВремя отправления можно сдвинуть на несколько минут. Гораздо сложнее добавить ещё один рейс, если пассажиры пропустят пересадку.",
      "Checking ferry times against the first bus from the pier.\n\nWe can shift a departure by a few minutes. Adding another sailing for people who missed a connection is much harder.",
      "我们正在核对轮渡和码头首班公交的时间。\n\n发船时间可以微调几分钟。乘客错过换乘后再加一班船就难多了。",
    ],
    posts: [
      [
        "У компании «АРХИПЕЛАГ» прибавится рейсов в выходные. Что толку от раннего парома, если автобус уходит, пока с причала ещё выпускают пассажиров?",
        "Archipelago plans more weekend sailings. What good is an early ferry if the bus leaves while people are still coming off the pier?",
        "Archipelago要增加周末航班。如果乘客还没走出码头公交车就开走了，早班船有什么用？",
      ],
      [
        "Соседи ездят на соседний остров каждую неделю. Я бы оставил им часть билетов «АРХИПЕЛАГ» до вечера пятницы, а потом вернул остаток в общую продажу.",
        "My neighbours cross every week. I’d hold some Archipelago tickets for them until Friday evening, then release any left to everyone.",
        "邻居们每周都要去邻岛。我建议Archipelago为他们留一部分票到周五晚上，再把余票公开出售。",
      ],
      [
        "Если «АРХИПЕЛАГ» будет продавать билеты в порядке очереди, пусть заранее объявит время возврата свободных мест в кассу. Караулить весь день у окна могут немногие.",
        "If Archipelago sells tickets first come, first served, it should publish when returned seats go on sale. Few can wait at the window all day.",
        "如果Archipelago按先后顺序卖票，应提前公布退票重新开售的时间。很少有人能在窗口守一整天。",
      ],
    ],
    reasons: [
      [
        "У жителей островов поездки на паромах «АРХИПЕЛАГ» часто связаны с работой.",
        "Islanders frequently rely on Archipelago ferries to get to work.",
        "岛民经常要靠Archipelago的渡轮通勤。",
      ],
      [
        "Пусть «АРХИПЕЛАГ» сразу возвращает невостребованные билеты в продажу.",
        "Archipelago should release unused tickets immediately.",
        "Archipelago应立即重新出售未使用的船票。",
      ],
    ],
    residents: [
      "Тридцать билетов вернулись в кассы. На причале спрашивают, можно ли купить их через обычную очередь или надо записываться отдельно.",
      "Thirty tickets went back on sale. People at the pier want to know whether to join the usual queue or register separately.",
      "三十张票退回售票处了。码头上的人想知道，排普通队就能买还是要另行登记？",
    ],
  },
  // Опреснительная установка
  18: {
    company: [
      "Промываем мембраны перед пробным запуском. Воду из первой партии отправим на анализ.\n\nРасчётная мощность относится к полным суткам работы. Сколько воды дойдёт до домов в вечерний пик, будем проверять отдельно.",
      "Flushing membranes before the trial run. The first batch goes to the lab.\n\nRated output covers a full day of operation. We’ll check how much reaches homes at peak evening demand separately.",
      "试机前正在冲洗滤膜，首批水将送检。\n\n设计产量按全天运行计算。晚高峰有多少水能送到居民家中，我们会单独测量。",
    ],
    posts: [
      [
        "Цифра 900 кубометров в сутки у «ИТУВОДА» звучит внушительно. Я бы начал с проверки напора на верхних этажах в семь вечера.",
        "The Ituwater target of 900 cubic metres a day sounds impressive. I’d start with a pressure check on the top floors at seven in the evening.",
        "Ituwater提出日产九百立方米，数字很可观。我想先看看晚上七点顶楼的水压。",
      ],
      [
        "Прежде чем пускать воду с установки «ИТУВОДА» на полив гостиничных садов, давайте узнаем, хватает ли соседним домам воды вечером.",
        "Before sending water from Ituwater to hotel gardens, let’s find out if nearby homes have enough in the evening.",
        "用Ituwater的水浇酒店花园之前，先看看附近居民晚上用水够不够。",
      ],
      [
        "Жду от «ИТУВОДА» результатов первой пробы. Какая часть воды после промывки мембран годится для подачи в сеть?",
        "I’m waiting for the first test results from Ituwater. How much water after the membrane flush is fit to enter the mains?",
        "我在等Ituwater的首批检测结果。冲洗膜组件后，有多少水符合入网要求？",
      ],
    ],
    reasons: [
      [
        "Сначала надо обеспечить водой из установки «ИТУВОДА» жилые дома.",
        "Homes should have first claim on water from the Ituwater plant.",
        "Ituwater的淡化水应优先供给住宅。",
      ],
      [
        "Доход от повышенной ставки можно направить на обслуживание установки «ИТУВОДА».",
        "Extra revenue could help maintain the Ituwater plant.",
        "加收的费用可以用于维护Ituwater的设备。",
      ],
    ],
    residents: [
      "Установка снова даёт больше воды. Замерьте напор у нас на верхнем этаже вечером, когда весь дом возвращается с работы.",
      "The plant is producing more again. Please test pressure upstairs in the evening when everyone gets home.",
      "淡化设备产量回升了。请在傍晚大家下班回家后测测我们顶楼的水压。",
    ],
  },
  // Соляные бассейны
  19: {
    company: [
      "После дождя заново измерили глубину бассейнов. Кристаллы пока собираются только у кромки.\n\nДля небольших цехов можем объединять заявки в одну отгрузку. Тогда затраты на перевозку распределятся между покупателями.",
      "We measured the ponds again after rain. Crystals are forming only along the edges.\n\nWe can combine orders from small workshops into one shipment so buyers share the freight cost.",
      "雨后重新测量盐池深度，目前只有边缘结晶。\n\n小作坊的订单可以合并发货，运费由买家分摊。",
    ],
    posts: [
      [
        "Если «РИУСОЛЬ» отправит соль за рубеж по высокой цене, сколько останется для местных коптилен? Для них задержка поставки на день может стоить целого улова.",
        "If Riusalt sells salt abroad at a premium, how much will local smokehouses get? A day’s delay could cost them an entire catch.",
        "如果Riusalt高价出口海盐，当地熏鱼作坊还能分到多少？晚一天到货就可能损失一整批鱼。",
      ],
      [
        "Идея «РИУСОЛЬ» собрать мелкие заказы в одну машину мне близка. Кто возьмёт на себя хранение соли, пока последний цех собирает деньги?",
        "I like the Riusalt plan to pool small orders. Who will store the salt while the last workshop gathers the money?",
        "我赞成Riusalt把小订单拼成一车。最后一家作坊还在筹钱时，谁负责存放海盐？",
      ],
      [
        "После дождя кристаллы у «РИУСОЛЬ» пока видны только у края бассейна. На чём основаны сроки, которые артель называет покупателям?",
        "After the rain, Riusalt can see crystals only at the pool edges. What is the cooperative basing its delivery dates on?",
        "雨后Riusalt的盐池只有边缘结晶。合作社向买家承诺的交货期是怎么算出来的？",
      ],
    ],
    reasons: [
      [
        "Выручка поможет «РИУСОЛЬ» оплатить следующий сезон заготовки соли.",
        "The proceeds would help Riusalt finance the next salt harvest.",
        "这笔收入能帮助Riusalt筹备下一季采盐。",
      ],
      [
        "Местным цехам придётся останавливать засолку, если «РИУСОЛЬ» отправит весь запас за рубеж.",
        "Local processors would have to stop curing fish if Riusalt exports the entire stock.",
        "Riusalt若把库存全部出口，本地作坊就得停止腌鱼。",
      ],
    ],
    residents: [
      "Больше половины соли ушло за рубеж. Небольшие цеха собирают общий заказ. Сколько можно забрать со склада на этой неделе?",
      "Over half the salt went abroad. Small processors are pooling an order. How much can we collect this week?",
      "超过一半的盐出口了。几家小作坊正在拼单，这周还能从仓库提多少？",
    ],
  },
  // Кинохроника портов
  20: {
    company: [
      "В старой киноплёнке нашли кадры причала до перестройки. Ищем тех, кто узнает суда.\n\nКадры с узнаваемыми лицами пока отложим для отдельного просмотра с семьями. Остальную плёнку уже можно готовить к оцифровке.",
      "Old footage shows the pier before reconstruction. Can anyone identify the ships?\n\nWe’ll set aside scenes with recognisable faces for a screening with families. The rest can be prepared for digitisation now.",
      "老胶片记录了改建前的码头，有人认得这些船吗？\n\n能认出人脸的镜头先留给家属单独看。其余胶片可以开始准备数字化。",
    ],
    posts: [
      [
        "Полтора часа портовой хроники у «КАТКАДР». Узнать отца в старой записи и согласиться на публичный показ его лица — два разных решения. Я за отдельный просмотр для семей.",
        "Katframe has ninety minutes of port footage. Recognising your father and agreeing to show his face publicly are two separate decisions. I favour a family screening.",
        "Katframe有九十分钟的港口影像。认出父亲和同意公开他的面孔是两件事。我支持先给家属单独放映。",
      ],
      [
        "Можно ли у «КАТКАДР» скрыть лицо человека, сохранив в кадре старый причал? Очень не хочется потерять целую сцену из-за нескольких спорных секунд.",
        "Could Katframe obscure a face and keep the old pier in view? I’d hate to lose an entire scene over a few disputed seconds.",
        "Katframe能否遮住人脸，同时保留老码头的画面？我不希望因为几秒钟的争议删掉整场戏。",
      ],
      [
        "Для эфира о находке «КАТКАДР» ищу тех, кто помнит названия судов на старом причале. Подпись к кадру тоже стоит проверить до показа.",
        "For a broadcast on the Katframe discovery I’m looking for people who remember the ships at the old pier. Captions deserve a check before the screening too.",
        "为报道Katframe发现的影像，我在寻找还记得老码头船名的人。放映前也该核对一下字幕。",
      ],
    ],
    reasons: [
      [
        "Согласие передать плёнку в «КАТКАДР» ещё не означает согласия на публичный показ.",
        "Giving film to Katframe doesn’t imply consent to public screening.",
        "把胶片交给Katframe并不代表同意公开放映。",
      ],
      [
        "Так «КАТКАДР» сможет сохранить в кадре причал и суда, не раскрывая личности людей.",
        "That lets Katframe retain the pier and ships without identifying anyone.",
        "这样Katframe就能保留码头和船只画面，同时保护个人身份。",
      ],
    ],
    residents: [
      "Разрешение есть на час съёмок. Мы принесли семейные фотографии старого причала. Можно вместе посмотреть, кто попал в этот час?",
      "An hour of footage is cleared. We brought family photos of the old pier. Could we watch together to see who appears in that hour?",
      "有一小时的影像获准放映。我们带来了老码头的家庭照片，能一起看看这一小时里都有谁吗？",
    ],
  },
  // Энергоаудит складов
  21: {
    company: [
      "Ставим отдельный счётчик на холодильную секцию. Хотим увидеть расход во время разгрузки.\n\nПредлагаем сопоставлять смены с похожим объёмом разгрузки. Закрытая камера без груза всегда выиграет у той, где весь день принимают рыбу.",
      "We are metering the cold room separately to track power use during unloading.\n\nWe favour comparing shifts that handle similar tonnage. An idle cold room will always beat one taking fish all day.",
      "冷库单独装表，观察卸货时的耗电量。\n\n建议比较卸货量相近的班次。空着且一直关门的冷库总比整天收鱼的冷库省电。",
    ],
    posts: [
      [
        "Если «СЕЯХОЛОД» станет платить премию за низкий счёт, выгоднее всего будет принять меньше рыбы. Сколько киловатт-часов приходится на тонну при полной загрузке?",
        "If Seya Cold rewards a low bill, taking less fish is the easiest win. How many kilowatt-hours does a tonne take at full capacity?",
        "如果Seya Cold按电费低发奖金，最简单的办法就是少收鱼。满负荷时每吨耗电多少？",
      ],
      [
        "У «СЕЯХОЛОД» новый счётчик. Положите рядом журнал температуры. Прежде чем поздравлять смену с экономией, я хочу знать, как хранилась рыба.",
        "Seya Cold has a new meter. Put the temperature log beside it. Before congratulating the shift on savings I want to know how the fish was stored.",
        "Seya Cold装了新电表。请把温度记录放在旁边。表扬班组省电之前，我想知道鱼保存得怎么样。",
      ],
      [
        "Кладовщик открывает дверь, когда подходит машина. Почему его премия у «СЕЯХОЛОД» должна зависеть от того, приехали грузовики вместе или по одному?",
        "The storekeeper opens the door when a truck arrives. Why should the bonus at Seya Cold depend on whether the trucks arrive together or separately?",
        "车一到，库管就得开门。为什么Seya Cold的奖金要取决于卡车是一起到还是分开到？",
      ],
    ],
    reasons: [
      [
        "При меньшей загрузке у «СЕЯХОЛОД» счёт упадёт даже без улучшения работы холодильников.",
        "A lighter workload at Seya Cold cuts the bill even if efficiency stays flat.",
        "Seya Cold的货量减少时，即使制冷效率不变，电费也会下降。",
      ],
      [
        "Условия премии в «СЕЯХОЛОД» нельзя менять после окончания смены.",
        "Seya Cold shouldn’t change bonus terms after the shift ends.",
        "Seya Cold不能在班次结束后更改奖金条件。",
      ],
    ],
    residents: [
      "Премию отложили. В журнале у двери камеры есть и температура, и время разгрузки. Просим взять его на встречу со сменой.",
      "The bonus is on hold. The door log has temperatures and unloading times. Please bring it to the shift meeting.",
      "奖金暂缓发放。冷库门边的记录里有温度和卸货时间，请带到班组会上。",
    ],
  },
  // Местное радио
  22: {
    company: [
      "Проверяем слышимость на окраинах. Напишите, где сигнал пропадает по дороге домой.\n\nВ отведённый час должны поместиться представление участников и переходы между выступлениями. Время ведущего предлагаем учитывать отдельно.",
      "Testing reception on the outskirts. Where does the signal drop on your way home?\n\nThe hour includes introductions and handovers. We propose timing the host separately.",
      "正在测试郊区信号，回家途中哪里收不到广播？\n\n这一小时还包括介绍嘉宾和切换发言。我们建议主持人的时间单独计算。",
    ],
    posts: [
      [
        "Из часа на «ВЕСТЬ» я бы сначала вычла вступление и паузы. Готова ли станция показать слушателям, сколько минут в итоге получила каждая партия?",
        "I’d deduct introductions and breaks from the hour on Vest first. Will the station show listeners how many minutes each party actually got?",
        "我会先从Vest的一小时里扣掉开场和间歇。电台愿意公布各党实际发言的分钟数吗？",
      ],
      [
        "У пяти партий разные результаты выборов. Но в эфире «ВЕСТЬ» я хочу услышать ответы всех пятерых на один и тот же вопрос за одинаковое время.",
        "The five parties polled differently. On Vest I want to hear all five answer the same question with equal time.",
        "五个政党的得票率不同，但我希望在Vest听到五方用同样的时间回答同一个问题。",
      ],
      [
        "Равные минуты на «ВЕСТЬ» мало значат, если на окраине сигнал исчезает к середине передачи. Запишите, на какой фразе оборвался звук, и пришлите мне.",
        "Equal minutes on Vest mean little if reception fails halfway through on the outskirts. Please send me the last words you heard.",
        "如果郊区听到一半就断了信号，Vest平均分配时间也没多大用。请把中断前听到的最后一句发给我。",
      ],
    ],
    reasons: [
      [
        "Слушателям «ВЕСТЬ» нужно одинаковое время, чтобы сравнить ответы на один вопрос.",
        "Listeners to Vest need equal speaking slots to compare answers to the same question.",
        "Vest的听众需要各方用相同时长回答同一问题，便于比较。",
      ],
      [
        "В сетке «ВЕСТЬ» должен учитываться выбор самих избирателей.",
        "The schedule at Vest should reflect how listeners voted.",
        "Vest安排节目时应考虑听众的投票结果。",
      ],
    ],
    residents: [
      "У каждой партии было десять минут. Мы в это время работали. Повторите утром все пять выступлений в том же порядке.",
      "Each party had ten minutes. We were working then. Please replay all five speeches in the same order tomorrow morning.",
      "各党都有十分钟。当时我们正在上班。请早上按原顺序重播五场发言。",
    ],
  },
  // Выездная диагностика
  23: {
    company: [
      "Укладываем переносные приборы в дорожные кейсы. Для проб предусмотрен отдельный отсек.\n\nПри отмене записи хотим успеть вызвать следующего пациента. Для этого при записи важно уточнить, сколько времени займёт дорога до места осмотра.",
      "Packing portable instruments. Samples travel in a separate compartment.\n\nWhen a booking is cancelled we want to call the next patient in time. We need to know their journey time when they book.",
      "正在装箱便携仪器，样品另有专用隔层。\n\n预约取消后，我们希望来得及通知下一位患者。登记时需要了解对方到检查点要走多久。",
    ],
    posts: [
      [
        "Триста осмотров у «ИТУЛАБ» разойдутся быстро. Как записаться жителю деревни, если фельдшер привозит список только к вечеру?",
        "The 300 slots at Itulab could fill quickly. How can villagers book if their medic brings the list only in the evening?",
        "Itulab的三百个检查名额可能很快就满了。村医傍晚才能送到名单，村民怎么预约？",
      ],
      [
        "Поддержу общую очередь у «ИТУЛАБ» при одном условии. Пусть временем записи считают обращение к фельдшеру, а не прибытие списка в город.",
        "I’ll support a single queue at Itulab if the booking time is when a patient sees the village medic rather than when the list reaches town.",
        "我支持Itulab统一排队，前提是按村民向村医登记的时间排序，而不是按名单送到城里的时间。",
      ],
      [
        "Если место у «ИТУЛАБ» освободилось за полчаса до приёма, из дальней деревни уже не доехать. Сохранит ли человек свою очередь на следующий выезд?",
        "If a slot at Itulab opens half an hour beforehand, a distant patient can’t make it. Will they keep their place for the next visit?",
        "Itulab的名额若提前半小时才空出来，偏远村庄的患者根本赶不到。下次巡诊能保留顺位吗？",
      ],
    ],
    reasons: [
      [
        "Фельдшер из дальней деревни передаст заявки в «ИТУЛАБ» позже городского регистратора.",
        "A remote medic gets requests to Itulab later than a clerk in town.",
        "偏远村医交给Itulab的名单会比城里登记员的晚。",
      ],
      [
        "Пациентам «ИТУЛАБ» должно быть понятно, в какой очередности освободившиеся места переходят другим.",
        "Patients at Itulab should know how cancelled slots are reassigned.",
        "Itulab的患者应当知道空出的名额按什么顺序分配。",
      ],
    ],
    residents: [
      "Места из листа ожидания предложили в день осмотра. Сколько времени дают на дорогу тем, кого вызывают из деревни?",
      "The waiting list moved on the day of the exams. How much travel time do patients called from villages get?",
      "检查当天开始从候补名单叫人。给村里赶来的患者留了多少路程时间？",
    ],
  },
  // Школа ремёсел
  24: {
    company: [
      "Мастера принесли в класс образцы неудачного обжига. С них начнётся первое занятие.\n\nВ стоимость занятия входят глина и работа печи. Неудачную вещь ученик сможет разобрать с мастером, но материал на вторую попытку тоже нужно закупить.",
      "The potters brought examples of failed firings for the first class.\n\nClasses include clay and kiln time. A tutor can review a failed piece, but a second attempt still needs fresh supplies.",
      "陶艺老师带来了烧制失败的样品，第一课就从这里开始。\n\n学费包括陶土和烧窑。老师可以和学员一起分析失败的作品，第二次尝试仍要另备材料。",
    ],
    posts: [
      [
        "Мне нравится, что в «КАТКЕРАМИКА» начнут с треснувших изделий. А сколько попыток обжига входит в плату за курс? Новичку эта цифра важнее фотографии готовой вазы.",
        "I like that Katceramics starts with cracked pieces. How many firings does tuition cover? A beginner needs that figure more than a photo of a finished vase.",
        "我喜欢Katceramics从开裂的作品讲起。学费含几次烧制？对新手来说，这比成品花瓶的照片更重要。",
      ],
      [
        "Место за гончарным кругом есть, денег на глину нет. Может ли «КАТКЕРАМИКА» отдельно указать стоимость материалов, чтобы спонсор оплатил её напрямую?",
        "A wheel is available but the clay is unaffordable. Could Katceramics list materials separately so a sponsor can pay for them directly?",
        "有陶轮可用却买不起陶土。Katceramics能否单列材料费，方便资助人直接支付？",
      ],
      [
        "Перед набором в «КАТКЕРАМИКА» хочу увидеть расписание мастерской. Сколько часов ученик работает за кругом сам, пока остальные ждут своей очереди?",
        "Before enrolment at Katceramics I’d like the workshop timetable. How many hours does each student actually spend at the wheel while others wait?",
        "Katceramics招生前能公布工坊排班表吗？其他人等候时，每个学员实际能操作陶轮几小时？",
      ],
    ],
    reasons: [
      [
        "Нынешние ученики «КАТКЕРАМИКА» уже рассчитали свои расходы на глину и обжиг.",
        "Current students at Katceramics have already budgeted for clay and firing.",
        "Katceramics本期学员已经安排好了陶土和烧制预算。",
      ],
      [
        "Повышение платы в «КАТКЕРАМИКА» перенесёт ту же проблему на следующую группу.",
        "Raising fees at Katceramics passes the same problem to the next class.",
        "Katceramics涨学费只会把问题留给下一届。",
      ],
    ],
    residents: [
      "За шестерых помог заплатить меценат. Двое ещё ждут решения. Можно ли им пока заниматься в свободную смену со своей глиной?",
      "A donor helped six students. Two are still waiting. Could they bring their own clay and use an open shift meanwhile?",
      "资助人帮助了六名学员，还有两人在等消息。他们能否先自带陶土，利用空班学习？",
    ],
  },
  // Островные авиарейсы
  25: {
    company: [
      "Изучаем стыковки островных рейсов с вечерними паромами.\n\nПо маршрутам с паромной переправой пассажирам важно успеть на последний катер. Для островов без переправы придётся отдельно оценить спрос на запасной рейс.",
      "Looking at connections between island flights and evening ferries.\n\nWhere ferries run, passengers need to catch the last boat. Elsewhere we’ll have to gauge demand for a backup flight separately.",
      "正在研究岛际航班与晚间轮渡的衔接。\n\n有渡轮的航线需要让旅客赶上末班船。没有渡轮的岛屿则要单独评估备用航班的需求。",
    ],
    posts: [
      [
        "Двадцать рейсов «РИУАЭРО» за неделю могут выглядеть убедительно. На каких островах отмена одного самолёта оставит людей без дороги домой до следующей недели?",
        "Twenty weekly flights by Riuaero sound substantial. Which islands would lose their only way home for the week if one flight were cancelled?",
        "Riuaero每周二十个航班听起来不少。哪些岛屿只要取消一班，就得等到下周才能回家？",
      ],
      [
        "На рейсе «РИУАЭРО» может быть мало пассажиров и ни одного свободного места на вечернем пароме. Как тогда считать, нужен ли острову самолёт?",
        "An Riuaero flight may carry few people while the evening ferry is sold out. How should we judge the island’s need for air service then?",
        "Riuaero的航班可能乘客很少，晚班渡轮却一票难求。该怎么判断岛上是否需要飞机？",
      ],
      [
        "Предлагаю «РИУАЭРО» проверить пересадку с багажом. Дойдёт ли семья от самолёта до причала за те минуты, которые стоят в расписании?",
        "I’d like Riuaero to test the transfer with luggage. Can a family get from the plane to the pier in the scheduled minutes?",
        "建议Riuaero带着行李实测换乘。全家人能在时刻表预留的几分钟里从飞机走到码头吗？",
      ],
    ],
    reasons: [
      [
        "Возврат денег за билет «РИУАЭРО» не поможет уехать с острова без морского сообщения.",
        "A ticket refund from Riuaero won’t get anyone off an island without a ferry.",
        "在没有渡轮的岛上，Riuaero退了票款也不能把人送回去。",
      ],
      [
        "Пусть «РИУАЭРО» покажет число пассажиров отдельно по каждому направлению.",
        "Riuaero should publish passenger numbers for each route.",
        "Riuaero应按航线公布客流量。",
      ],
    ],
    residents: [
      "За отменённый рейс деньги вернули. Мы всё ещё на пристани. Кто знает, есть ли сегодня попутный катер до нашего острова?",
      "We’ve been refunded for the cancelled flight. We’re still at the pier. Is a boat going our way today?",
      "取消航班的钱退了，我们还在码头。今天有顺路去我们岛的船吗？",
    ],
  },
  // Контроль утечек
  26: {
    company: [
      "Наносим на схему участки, где к трубе можно подойти только с воды.\n\nРазница между двумя расходомерами требует проверки самих приборов. Пока мы не сверили их показания, считать весь недостающий объём утечкой рано.",
      "Mapping pipeline sections accessible only by boat.\n\nA discrepancy between flow meters requires a check of both instruments. Until then it’s too early to call the whole shortfall a leak.",
      "正在标注只能乘船靠近的管段。\n\n两个流量计读数不一致，需要先校验仪表。在此之前就把全部差额算作泄漏还为时过早。",
    ],
    posts: [
      [
        "Сорок тонн за месяц у «АВЕНТА». Где стоят приборы, по которым посчитали эту разницу? Хочу увидеть на схеме обе точки замера каждой линии.",
        "Forty tonnes in a month at Aventa. Where are the meters behind that figure? I’d like both measuring points on each line marked on a map.",
        "Aventa一个月差了四十吨。得出这个数字的仪表装在哪里？我想在图上看到每条管线两端的计量点。",
      ],
      [
        "Согласен с компанией «АВЕНТА», что расхождение показаний ещё не доказывает утечку. Но пробы воды у берега я бы взял сейчас, пока идёт сверка приборов.",
        "I agree with Aventa that different readings alone don’t prove a leak. I’d still take shore samples now while the meters are being checked.",
        "我同意Aventa的看法，读数不一致本身不能证明泄漏。但我建议趁仪表还在校验时就到岸边采水样。",
      ],
      [
        "Если все три линии «АВЕНТА» проверит одна и та же бригада, кто независимо подтвердит результат? Жители бухты вправе увидеть исходные замеры.",
        "If one crew checks all three lines at Aventa, who independently verifies the result? Bay residents deserve the original readings.",
        "如果Aventa的三条管线都由同一组人检查，谁来独立复核？海湾居民有权看到原始数据。",
      ],
    ],
    reasons: [
      [
        "По одной линии «АВЕНТА» невозможно судить о точности учёта на двух остальных.",
        "One line at Aventa cannot establish the accuracy of the other two.",
        "只查Aventa的一条管线无法判断另外两条计量是否准确。",
      ],
      [
        "Если после замены прибора у «АВЕНТА» останется расхождение, вернёмся к вопросу о расширении проверки.",
        "If readings at Aventa still differ after replacement, we can revisit the scope of inspection.",
        "Aventa更换仪表后若仍有差额，再讨论扩大检查范围。",
      ],
    ],
    residents: [
      "После сверки расчёт потерь уменьшился. А что показала вода у берега? Хотим увидеть отдельно результаты проб из нашей бухты.",
      "The loss estimate came down after the checks. What did the shore samples show? We’d like the results for our bay separately.",
      "核对后损失估算下调了。岸边水样结果如何？希望能单独看到我们海湾的数据。",
    ],
  },
  // Архив островных карт
  27: {
    company: [
      "У старых карт загнуты края. Прежде чем сканировать, расправляем листы под стеклом.\n\nКрай листа снимаем целиком, даже если надпись едва заметна. Подписи, которые нельзя уверенно прочитать, предлагаем отмечать отдельно.",
      "We flatten the curled edges of old maps under glass before scanning.\n\nWe scan the entire margin even when writing is faint. We propose flagging labels that cannot be read with confidence.",
      "老地图边缘卷曲，扫描前先用玻璃压平。\n\n即使字迹很淡，我们也会扫描完整页边。难以辨认的标注应当单独标明。",
    ],
    posts: [
      [
        "Пятьсот карт для «РУВЕР» и сотни старых названий. Хочу показать в эфире, как одна бухта могла называться у рыбаков и на официальной карте. Пришлите семейные копии.",
        "Five hundred maps for Ruver and hundreds of old names. I want to explore on air how fishers and officials named the same bay. Please send family copies.",
        "Ruver要处理五百张地图和大量旧地名。我想在节目里比较渔民和官方地图对同一海湾的称呼，欢迎提供家藏地图。",
      ],
      [
        "Я бы разрешила «РУВЕР» показывать и плохо читаемые карты. Если пометить спорную подпись, краеведы смогут сверить её со своими экземплярами.",
        "I’d let Ruver show faint maps too. Mark disputed labels and local historians can check their copies.",
        "我支持Ruver展示字迹模糊的地图。标出有疑问的地名，地方史研究者就能用自己的藏本核对。",
      ],
      [
        "Одна догадка на карте «РУВЕР» рискует стать справочным названием для школьников. Пусть у каждой восстановленной подписи будет ссылка на источник.",
        "A guess on an Ruver map could become the place name children learn. Every restored label should cite its source.",
        "Ruver地图上的一个猜测可能变成学生记住的地名。每条复原的标注都应注明依据。",
      ],
    ],
    reasons: [
      [
        "У семей могут сохраниться подписи к тем же картам, которые сканирует «РУВЕР».",
        "Families may have labels for the same maps that Ruver is scanning.",
        "居民家中可能还保存着Ruver正在扫描的地图上的标注。",
      ],
      [
        "Ошибочное название из архива «РУВЕР» быстро разойдётся по учебным изданиям.",
        "A wrong name from the Ruver archive could spread quickly into textbooks.",
        "Ruver档案里的错误地名很快就可能传进教材。",
      ],
    ],
    residents: [
      "На семейных копиях карт ещё читаются подписи. Скажите, какие участки снять крупно и как передать снимки реставраторам.",
      "Labels are still legible on our family maps. Which areas need close-ups and how can we send them to the restorers?",
      "家藏地图上的字还能看清。哪些区域需要特写？照片怎样交给修复人员？",
    ],
  },
  // Учёт прибрежного улова
  28: {
    company: [
      "Проверяем форму учёта улова на мокрой палубе. Карандаш пока удобнее ручки.\n\nПредлагаем взвешивать тару отдельно при каждой отгрузке. Мокрый ящик тяжелее сухого, и разница растёт с каждой партией.",
      "Testing catch forms on a wet deck. Pencil beats pen so far.\n\nWe favour weighing containers separately for each shipment. Wet crates weigh more than dry ones, and the difference adds up.",
      "在湿甲板上试填渔获表，铅笔比钢笔好用。\n\n我们建议每次发货单独称量包装箱。湿箱比干箱重，批次越多差额越大。",
    ],
    posts: [
      [
        "У «ТЕФОС» проверяют, чем писать на мокрой палубе. Хотелось бы ещё узнать, кто расписывается под весом улова, когда рыбу перегружают в порту.",
        "Tefos is testing what writes on a wet deck. I’d also like to know who signs off the catch weight at the port transfer.",
        "Tefos正在测试湿甲板上用什么笔好写。我还想知道鱼在港口转运时，谁签字确认渔获重量。",
      ],
      [
        "Представьте, что один ящик взвесили сухим на берегу, а второй раз мокрым на судне. Как «ТЕФОС» учтёт эту разницу при расчёте с рыбаком?",
        "Imagine weighing a crate dry ashore and then wet on board. How will Tefos account for the difference when paying the fisher?",
        "假如同一只箱子在岸上干着称，在船上湿着称，Tefos和渔民结算时会怎样处理差额？",
      ],
      [
        "Я за то, чтобы покупатель мог узнать, с какого судна рыба. Прошу «ТЕФОС» показать путь одной партии от палубной записи до прилавка.",
        "Buyers should know which boat landed their fish. I’d like Tefos to trace one batch from the deck log to the counter.",
        "我赞成让买家知道鱼来自哪条船。希望Tefos展示一批鱼从甲板记录到柜台的全过程。",
      ],
    ],
    reasons: [
      [
        "Без подписи при передаче ящиков «ТЕФОС» не сможет установить, где изменился вес партии.",
        "Without signatures at handover, Tefos cannot tell where the weight changed.",
        "交接鱼箱时没有签字，Tefos就无法确认重量在哪一步发生了变化。",
      ],
      [
        "Проверка каждого ящика у «ТЕФОС» задержит разгрузку даже там, где вес совпадает.",
        "Checking every crate at Tefos would slow unloading even when weights match.",
        "Tefos逐箱检查会拖慢卸货，哪怕重量完全相符。",
      ],
    ],
    residents: [
      "Часть рыбы купили прямо с лодок. Где нам отметить эту продажу, чтобы на причале тот же улов не записали в недостачу?",
      "Some fish sold straight from the boats. Where do we record those sales so the pier doesn’t count them as missing catch?",
      "部分鱼直接在船上卖了。在哪里登记这笔交易，码头才不会把它算成短缺？",
    ],
  },
  // Реконструкция мостов
  29: {
    company: [
      "На мосту меняем порядок обследования опор под график приливов.\n\nЧтобы оставить одну полосу открытой, нам нужен точный график движения тяжёлых машин. Пропускать их одновременно с автобусами на узком участке не предлагаем.",
      "Adjusting the bridge pier inspection sequence to the tides.\n\nKeeping one lane open requires a firm truck schedule. We’d keep heavy vehicles and buses apart on the narrow section.",
      "按潮汐调整桥墩检查顺序。\n\n要留出一条车道，需要明确重型车辆时刻。我们建议货车和公交车在狭窄路段错时通行。",
    ],
    posts: [
      [
        "Если «КАТСТРОЙ» оставит полосу для автобусов, проверять её надо утром, когда дети едут в школу. Пустой мост днём мало скажет о времени в пути.",
        "If Katstroy reserves a bus lane, test it during the school run. An empty bridge at midday tells us little about journey times.",
        "如果Katstroy预留公交车道，就该在上学高峰测试。中午空桥上的用时说明不了多少问题。",
      ],
      [
        "Как «КАТСТРОЙ» разведёт грузовики и рейсовые автобусы, если из-за прилива бригада задержится на опоре? Нужен порядок проезда и на такой случай.",
        "How will Katstroy separate trucks and buses if the tide delays work on a pier? We need a crossing order for that situation too.",
        "如果潮水耽误了桥墩作业，Katstroy会怎样安排货车和公交车通行？这种情况也需要明确顺序。",
      ],
      [
        "Платное окно на мосту удобно перевозчику с точным графиком. Кто вернёт деньги, если «КАТСТРОЙ» закроет пролёт раньше из-за воды?",
        "A paid crossing slot suits a haulier with a fixed timetable. Who refunds the fee if Katstroy closes the span early because of the tide?",
        "收费通行时段适合班次固定的货运商。如果Katstroy因潮水提前封闭桥跨，谁来退款？",
      ],
    ],
    reasons: [
      [
        "Утренний график «КАТСТРОЙ» должен позволять детям приехать к первому уроку.",
        "The morning timetable at Katstroy must get children to their first lesson.",
        "Katstroy的早间安排要保证孩子能赶上第一节课。",
      ],
      [
        "Пропуск грузовиков между рейсами позволит «КАТСТРОЙ» сохранить движение без отдельного объезда.",
        "Truck slots between services would let Katstroy keep traffic moving without a separate detour.",
        "让货车在公交班次之间通过，Katstroy就能维持通行，避免另设绕行路线。",
      ],
    ],
    residents: [
      "На пробном рейсе выиграли одиннадцать минут. Повторите замер утром на школьном автобусе, когда у моста собираются машины.",
      "The trial saved eleven minutes. Please repeat it on the school bus in morning traffic.",
      "试行节省了十一分钟。请在早高峰桥头车多的时候用校车再测一次。",
    ],
  },
  // Сельские отделения
  30: {
    company: [
      "Собираем пожелания по часам приёма в сельских отделениях.\n\nЧисло операций покажет, сколько кассиров нужно в смену. Для выбора адреса хотим также знать, откуда клиентам приходится ехать с пересадкой.",
      "Tell us which hours would work for rural branches.\n\nTransaction counts tell us how many tellers to schedule. For the location, we also want to know which customers have to change buses.",
      "正在征集乡村网点营业时间建议。\n\n业务量决定每班需要几名柜员。选址时，我们还想了解哪些村的客户需要转车。",
    ],
    posts: [
      [
        "Пять деревень и всего два отделения «ГАРСОН». Я бы начал с поездки по самому длинному маршруту туда и обратно, включая ожидание автобуса.",
        "Five villages and just two branches of Garson. I’d start by making the longest round trip, including the wait for the bus.",
        "五个村只有两家Garson网点。我会先走一趟耗时最长的往返路线，把等车时间也算进去。",
      ],
      [
        "Если «ГАРСОН» откроет кассу у самой загруженной остановки, в ней точно будет очередь. Появится ли от этого доступ к банку у соседей без прямого рейса?",
        "A branch of Garson at the busiest stop is sure to draw a queue. Would that help neighbours without a direct bus reach the bank?",
        "Garson在最忙的车站开网点肯定有人排队。没有直达车的邻村居民会因此更方便吗？",
      ],
      [
        "Для посетителей «ГАРСОН» важны две отметки в расписании. Когда откроется касса и когда уйдёт последний автобус домой? Прошу опубликовать их рядом.",
        "Customers of Garson need two times side by side. When does the teller open and when does the last bus home leave?",
        "Garson的客户要看两个时间。柜台几点开门，回家的末班车几点走？请把它们列在一起。",
      ],
    ],
    reasons: [
      [
        "Одно отделение «ГАРСОН» может избавить несколько деревень от пересадки в районном центре.",
        "A single branch of Garson could spare several villages a transfer in the district centre.",
        "Garson的一家网点就可能让几个村的居民不用再到区中心换车。",
      ],
      [
        "Две кассы «ГАРСОН» должны обслужить как можно больше клиентов за рабочий день.",
        "The two branches of Garson should serve as many customers as possible each day.",
        "Garson的两个网点每天应尽量服务更多客户。",
      ],
    ],
    residents: [
      "До новой кассы теперь ближе. Успеет ли кассир принять тех, кто приезжает последним автобусом из соседнего села?",
      "The new branch is closer. Will the teller still be open for people on the last bus from the next village?",
      "新网点近了。邻村最后一班车到站时，柜台还来得及办理业务吗？",
    ],
  },
  // Транзит медикаментов
  31: {
    company: [
      "Для контейнеров с лекарствами проверяем запас питания термодатчиков.\n\nМесто для срочной партии можно отдать другому грузу только после подтверждения от больницы. До этого предлагаем держать резерв за ней.",
      "Checking battery life on medicine container temperature sensors.\n\nA priority slot should go to another shipment only after the hospital confirms it’s free. Until then we’d hold it.",
      "检查药品集装箱温度传感器的电池续航。\n\n医院确认不再使用后，紧急舱位才能让给其他货物。在此之前我们建议保留。",
    ],
    posts: [
      [
        "У «РИУТРАНС» шестьдесят контейнеров с лекарствами. Если батарея датчика разрядится в очереди, какие данные получит больница вместе с грузом?",
        "Riutrans is handling sixty medicine containers. If a sensor battery dies in the queue, what records will reach the hospital with the shipment?",
        "Riutrans要运六十个药品集装箱。若传感器排队时就没电了，医院收货时还能拿到哪些记录？",
      ],
      [
        "Хочу пригласить в эфир диспетчера «РИУТРАНС» и фармацевта районной больницы. В какой момент оба считают срочную поставку выполненной?",
        "I’d like to bring an Riutrans dispatcher and a district hospital pharmacist on air. At what point does each consider an urgent delivery complete?",
        "我想请Riutrans的调度员和区医院药剂师上节目。对他们各自而言，紧急配送在哪一刻才算完成？",
      ],
      [
        "Если у «РИУТРАНС» появится доплата за срочность, из какой статьи больница её покроет? У маленького отделения и так мало возможностей менять сроки выдачи лекарств.",
        "If Riutrans adds a priority fee, which hospital budget will cover it? Small wards already have little flexibility over dispensing dates.",
        "如果Riutrans收取加急费，医院从哪项预算支付？小科室本就很难调整发药日期。",
      ],
    ],
    reasons: [
      [
        "Сначала компания «РИУТРАНС» должна подтвердить отправку всех срочных грузов для больниц.",
        "Riutrans must first confirm dispatch of all urgent hospital cargo.",
        "Riutrans必须先确认所有医院急件均已发出。",
      ],
      [
        "Срок доставки лекарства через «РИУТРАНС» не должен зависеть от бюджета конкретной больницы.",
        "Delivery times at Riutrans shouldn’t depend on an individual hospital’s budget.",
        "Riutrans的药品配送时效不应取决于某家医院的预算。",
      ],
    ],
    residents: [
      "В порту сообщили об отправке срочных лекарств. В больнице пока ждём подтверждения прибытия, чтобы назвать пациентам день выдачи.",
      "The port confirmed dispatch of urgent medicines. At the hospital we need arrival confirmed before giving patients a collection date.",
      "港口确认急需药品已发出。医院还要等到货确认，才能通知患者取药日期。",
    ],
  },
  // Островные аптеки
  32: {
    company: [
      "Сравниваем аптечные заявки с расписанием доставки на острова.\n\nПервую смену предлагаем начинать после прибытия груза. Без времени на приёмку товара продавцу придётся закрыть кассу в самый разгар торговли.",
      "Matching pharmacy orders to island deliveries.\n\nWe’d start the first shift after delivery. Without time to check stock, staff may have to close the till at the busiest hour.",
      "正在核对药店订单和岛际配送班次。\n\n我们建议首班安排在到货之后。若没留出验收时间，药店可能在最忙时暂停收银。",
    ],
    posts: [
      [
        "У трёх аптек «РИУФАРМ» могут быть одинаковые вывески с часами работы. Только паромы на каждом острове приходят в разное время. Как успеть на обратный?",
        "The three Riufarm pharmacies could display identical hours. Ferries arrive at different times on each island. How do you catch the return boat?",
        "Riufarm的三家药店可以挂一样的营业时间，但三个岛的渡轮到达时间不同。顾客怎么赶上返程船？",
      ],
      [
        "В аптеке на малом острове покупок будет меньше. Если «РИУФАРМ» сократит там смену, сколько часов придётся ждать следующей возможности забрать рецепт?",
        "The smaller island will see fewer sales. If Riufarm shortens the shift there, how many hours until the next chance to collect a prescription?",
        "小岛上的药店交易量会少些。若Riufarm缩短班次，患者还要等多少小时才能凭处方取药？",
      ],
      [
        "Хорошо, что «РИУФАРМ» сверяет заявки с доставкой. Повесьте у причала и время, когда после разгрузки лекарство уже можно купить.",
        "I’m glad Riufarm checks orders against deliveries. Please post at the pier when medicines will actually be on sale after unloading.",
        "很高兴Riufarm在核对订单和船期。也请在码头写明卸货后几点可以买到药。",
      ],
    ],
    reasons: [
      [
        "Пассажиру удобнее помнить одно расписание аптек «РИУФАРМ» на всех трёх островах.",
        "Passengers can remember one timetable for all three island pharmacies run by Riufarm.",
        "Riufarm在三座岛上的药店采用统一营业时间，乘客更容易记住。",
      ],
      [
        "Иначе при одинаковых расходах «РИУФАРМ» на одном острове будет очередь, а на другом касса останется пустой.",
        "With identical spending by Riufarm, one island could have queues and another an idle till.",
        "Riufarm投入相同费用，可能一座岛排长队，另一座岛柜台却空着。",
      ],
    ],
    residents: [
      "Все три аптеки остаются. Повесьте у паромной кассы часы работы каждой, чтобы мы успели вернуться тем же днём.",
      "All three pharmacies are staying open. Please post their hours at the ferry booth so we can plan a same-day return.",
      "三家药店都会继续营业。请在船票窗口贴出各店营业时间，方便当天往返。",
    ],
  },
  // Радиосвязь на перевалах
  33: {
    company: [
      "На перевале дежурная машина проверяет связь после каждого поворота.\n\nОдного удачного звонка на вершине мало. Проверим, как долго машина остаётся без связи на каждом участке подъёма и спуска.",
      "Our vehicle checks radio contact after each bend on the pass.\n\nOne call from the summit proves little. We’ll time each gap in coverage on the ascent and descent.",
      "巡逻车每过一个弯便测试无线电通信。\n\n在山顶打通一次电话还不够。我们会记录上下山每一段失联的时长。",
    ],
    posts: [
      [
        "На трёх перевалах «ТЕЛАНТО» ищет места без сигнала. Предлагаю пройти тот же путь пешком с проводником. Из машины и с тропы до базы дозвониться одинаково легко?",
        "Telanto is mapping dead zones on three passes. Let’s walk the route with a guide. Is it as easy to call base from the trail as from the car?",
        "Telanto在三个山口排查盲区。我建议跟向导再走一遍。从小路和车上联系基地一样容易吗？",
      ],
      [
        "У туристических баз есть интерес в связи на перевалах. Если они помогут «ТЕЛАНТО» с оплатой, останется ли вызов доступен тем, кто идёт самостоятельно?",
        "Lodges have a stake in mountain coverage. If they help fund Telanto, will independent hikers still be able to call?",
        "旅游营地也需要山口通信。如果营地给Telanto出资，独自徒步的人还能打电话吗？",
      ],
      [
        "Хочу получить от «ТЕЛАНТО» запись поездки с отметками времени. Две минуты тишины при вызове помощи и две минуты без музыки в дороге ощущаются по-разному.",
        "I’d like a time-stamped trip log from Telanto. Two minutes of silence during a call for help feel very different from two minutes without music.",
        "我想看Telanto带时间标记的行车记录。求助时失联两分钟，和路上两分钟听不到音乐，感受可完全不同。",
      ],
    ],
    reasons: [
      [
        "Вызов помощи через сеть «ТЕЛАНТО» нужен и тем, кто не пользуется услугами турбаз.",
        "People who don’t stay at lodges also need the Telanto network to call for help.",
        "不住营地的人也需要通过Telanto的网络求助。",
      ],
      [
        "Турбазы будут пользоваться связью «ТЕЛАНТО» ежедневно и смогут разделить расходы на обслуживание.",
        "Lodges will use the Telanto network daily and could share upkeep costs.",
        "营地每天都要使用Telanto的网络，可以分担维护费。",
      ],
    ],
    residents: [
      "На одном перевале связь так и не появилась. Проводники отмечают последние точки дозвона до подъёма. Возьмите копию карты на базе.",
      "One pass still lacks coverage. Guides are marking the last places to call before the climb. Pick up a map at base.",
      "还有一个山口没有信号。向导标出了上坡前最后能打通电话的位置，出发前到基地拿张图。",
    ],
  },
  // История мирного договора
  34: {
    company: [
      "Записываем воспоминания семей, живших у места подписания договора.\n\nДля начала хотим открыть маршруты, на которые уже собираются группы. Записи из других провинций предлагаем давать послушать на этих же экскурсиях.",
      "Recording memories from families who lived near the treaty site.\n\nWe’d start with routes already attracting groups and play recordings from other provinces on those tours too.",
      "正在记录条约签署地附近居民的回忆。\n\n我们想先开通已经有团队报名的路线，并在这些行程中播放其他省份的口述记录。",
    ],
    posts: [
      [
        "Если «ТУРИУМ» отдаст все удобные часы самым популярным маршрутам, когда мы услышим южные семьи? Их письма о переговорах я бы поставила в начало экскурсии.",
        "If Turium gives the best times to popular routes, when will we hear southern families? I’d open a tour with their letters about the talks.",
        "如果Turium把黄金时段都给热门路线，什么时候才能听到南方家庭的讲述？我想用他们谈及谈判的信件为参观开场。",
      ],
      [
        "У «ТУРИУМ» десять маршрутов о мирном договоре. Хочу пройти два из них с разными экскурсоводами и послушать, как они описывают один день переговоров.",
        "Turium has ten peace treaty routes. I’d like to take two with different guides and compare how they describe the same day of talks.",
        "Turium设计了十条和平条约路线。我想跟两位导游各走一条，听听他们怎样讲述同一天的谈判。",
      ],
      [
        "Голос человека, который жил рядом с местом подписания, может изменить всю экскурсию. Прошу «ТУРИУМ» указывать, когда записано каждое воспоминание.",
        "A neighbour’s voice can change the whole tour. I’d like Turium to give the recording date for each recollection.",
        "签约地点附近居民的声音能改变整段讲解。希望Turium注明每段回忆的录制日期。",
      ],
    ],
    reasons: [
      [
        "Иначе в программе «ТУРИУМ» почти не останется места для рассказов семей из малых поселений.",
        "Otherwise the Turium programme leaves little room for families from smaller settlements.",
        "否则Turium的行程里几乎没有小村镇居民讲述的空间。",
      ],
      [
        "Пустые автобусы у «ТУРИУМ» отнимут деньги у тех маршрутов, на которые уже есть спрос.",
        "Empty coaches at Turium would divert money from routes with bookings.",
        "Turium的空车会占用已有游客预约线路的经费。",
      ],
    ],
    residents: [
      "Билеты уже в продаже. В каком описании маршрута искать остановку, где южные гиды показывают письма участников переговоров?",
      "Tickets are on sale. Which route description includes the stop where southern guides show letters from the talks?",
      "门票开卖了。哪条线路会停下来听南方导游介绍谈判参与者的信件？",
    ],
  },
  // Расчистка каналов
  35: {
    company: [
      "Перед расчисткой каналов отмечаем на карте места нереста.\n\nНа участках вдали от мелководья вода должна уйти быстрее. Предлагаем начать с них, а к спорным местам вернуться вместе с рыбаками.",
      "Marking spawning grounds before canal clearance.\n\nWe propose opening the channels away from the shallows first to drain water faster, then revisiting disputed spots with fishers.",
      "清理渠道前先标记产卵区。\n\n我们建议先疏通远离浅滩的渠段加快退水，再和渔民一起查看有争议的地方。",
    ],
    posts: [
      [
        "Двенадцать километров каналов у «СЕЯ». Если запретить работы везде, какие поля останутся под водой? Нужна карта с обеими границами — разлива и нереста.",
        "Seya faces twelve kilometres of clogged channels. Which fields stay flooded if all work stops? I’d map both floodwater and spawning areas.",
        "Seya要处理十二公里堵塞的水渠。若全面停工，哪些田地会继续泡水？我想在一张图上看积水区和产卵区。",
      ],
      [
        "Прежде чем «СЕЯ» заведёт технику к воде, я бы прошёл берег с рыбаками. Молодь на мелководье с дороги не увидишь.",
        "Before Seya brings machinery to the water I’d walk the bank with fishers. You can’t see fry in the shallows from the road.",
        "Seya把机械开到水边之前，我想先和渔民沿岸走一遍。从路上看不见浅滩里的鱼苗。",
      ],
      [
        "Ручная расчистка звучит бережно. Кто заплатит работникам «СЕЯ», если канал обслуживает сразу несколько хозяйств разного размера?",
        "Clearing by hand sounds gentle. Who pays the Seya crew when one channel serves several farms of different sizes?",
        "人工疏浚听起来影响较小。若一条渠道服务于多家规模不同的农场，谁来支付Seya工人的工资？",
      ],
    ],
    reasons: [
      [
        "Работа техники «СЕЯ» у мелководья может повредить участки, где держится молодь.",
        "Machinery from Seya near the shallows could damage nursery areas.",
        "Seya的机械靠近浅滩可能破坏幼鱼栖息地。",
      ],
      [
        "Если ждать, пока «СЕЯ» сможет вернуть технику, хозяйства рискуют потерять посевы.",
        "Waiting until Seya can bring machines back puts crops at risk.",
        "等到Seya能重新进场动用机械，庄稼可能已经受损。",
      ],
    ],
    residents: [
      "У нерестилищ расчистку отложили. Мы показали рабочим мелководья. Когда вернётесь к каналу, позовите нас ещё раз пройти границу участка.",
      "Work near the spawning grounds is postponed. We showed crews the shallows. Call us to walk the boundary again when work resumes.",
      "产卵区附近的清淤推迟了。我们给工人指过浅滩，复工时请再叫我们一起确认边界。",
    ],
  },
  // Система оповещения
  36: {
    company: [
      "Пробный сигнал запишем с берега и с борта катера.\n\nДля каждого квартала хотим получить отдельные записи с улицы и из помещения. Услышать начало сигнала за стеной может быть труднее, чем его продолжение.",
      "We will record the test alert from shore and from a boat.\n\nWe want outdoor and indoor recordings for each block. Behind a wall the start of the signal may be harder to hear than the rest.",
      "岸上和船上将同时录制测试警报。\n\n每个街区都要分别录下室内外的声音。隔着墙，警报开头可能比后半段更难听清。",
    ],
    posts: [
      [
        "Если слышите сирену «МАЯК ИТУГУМА» из квартиры, запишите, сколько раз она прозвучала. Для эфира мне важно понять, удаётся ли различить отдельные сигналы за закрытым окном.",
        "If you hear the Itugum Beacon siren indoors, count the blasts. For my broadcast I want to know whether listeners can distinguish them through a closed window.",
        "如果在家听见Itugum Beacon的警报，请记下响了几次。我想在节目中了解关窗后能否分清每一声。",
      ],
      [
        "У «МАЯК ИТУГУМА» в списке двадцать пять кварталов. Сколько контрольных точек окажется на нижних этажах со стороны двора? Там звук идёт совсем иначе.",
        "Itugum Beacon lists twenty-five blocks. How many listening points will be on lower floors facing courtyards? Sound travels differently there.",
        "Itugum Beacon列出了二十五个街区。有多少测试点设在朝向院子的低楼层？那里的声音传播很不一样。",
      ],
      [
        "С берега и с катера «МАЯК ИТУГУМА» получит две записи одного испытания. Я бы добавила третью из дома человека, который не пользуется телефоном. На что он сможет рассчитывать?",
        "Itugum Beacon will have recordings from shore and boat. I’d add a third from the home of someone without a phone. What warning can they rely on?",
        "Itugum Beacon会拿到岸上和船上的两段录音。我想再到不用手机的居民家里录一段。他们能靠什么收到警报？",
      ],
    ],
    reasons: [
      [
        "Даже громкий сигнал «МАЯК ИТУГУМА» можно пропустить за закрытым окном.",
        "Even a loud siren from Itugum Beacon can go unheard behind a closed window.",
        "隔着关闭的窗户，即便Itugum Beacon的警报很响也可能听不到。",
      ],
      [
        "Проверку у «МАЯК ИТУГУМА» должны пройти и квартиры жителей, у которых нет мобильного телефона.",
        "The test by Itugum Beacon must include homes of people without mobile phones.",
        "Itugum Beacon的测试也要覆盖没有手机的居民家中。",
      ],
    ],
    residents: [
      "Спасибо, что ответы из квартир записали отдельно. В следующий раз давайте укажем ещё этаж и были ли закрыты окна.",
      "Thanks for recording indoor reports separately. Next time let’s note the floor and whether the windows were shut too.",
      "谢谢你们单独统计室内反馈。下次请再记下楼层和窗户是否关闭。",
    ],
  },
  // Экспорт льна
  37: {
    company: [
      "Для пробной отправки льна подбираем влагостойкую упаковку.\n\nВ экспортную партию войдёт волокно согласованной длины. Оставшиеся образцы готовы показать местным ткачам до того, как они назовут свою цену.",
      "Choosing moisture-resistant packaging for the trial flax shipment.\n\nThe export lot will use fibre of the agreed length. Local weavers can inspect the remaining samples before naming a price.",
      "正在为首批试运亚麻挑选防潮包装。\n\n出口批次将选用约定长度的纤维。当地织工可以先查看余料样品，再报价。",
    ],
    posts: [
      [
        "Заказ на сто тонн льна у «РИУТЕКС» впечатляет. А сможет ли мастерская купить у них один тюк того же качества, когда заказ уйдёт за море?",
        "A hundred-tonne flax order at Riutex is impressive. Can a workshop buy one bale of the same quality once that shipment sails?",
        "Riutex接到了一百吨亚麻订单。货物出海后，小作坊还能买到一包同样品质的亚麻吗？",
      ],
      [
        "До торгов я бы попросил «РИУТЕКС» выложить рядом два образца льна. Цена за килограмм мало говорит о том, сколько пряжи получится из каждого.",
        "Before bidding I’d ask Riutex to display two flax samples side by side. Price per kilo tells us little about yarn yield.",
        "竞价前我想请Riutex并排展示两份亚麻样品。只看每公斤价格，很难知道能纺出多少纱。",
      ],
      [
        "Влагостойкую упаковку «РИУТЕКС» испытывает для экспорта. Кто оплатит такую же защиту для тюков, которые останутся на складе ждать местных покупателей?",
        "Riutex is testing moisture protection for exports. Who pays to protect the bales left in storage for local buyers?",
        "Riutex正在测试出口防潮包装。留在仓库等待本地买家的亚麻包由谁出钱防潮？",
      ],
    ],
    reasons: [
      [
        "Пусть «РИУТЕКС» заранее покажет участникам качество каждой партии волокна.",
        "Riutex should let bidders inspect the quality of each lot in advance.",
        "Riutex应提前让竞买人查看每批纤维的质量。",
      ],
      [
        "Малой мастерской трудно перебить ставку крупного покупателя на торгах у «РИУТЕКС».",
        "A small workshop can hardly outbid a bulk buyer at an Riutex auction.",
        "小作坊很难在Riutex的拍卖会上胜过大买家。",
      ],
    ],
    residents: [
      "Остаток льна предложили нашим мастерским. Хотим спрясть по одной нити из каждого образца до того, как договоримся о цене.",
      "Our workshops were offered the remaining flax. We’d like to spin a thread from each sample before settling a price.",
      "剩余亚麻留给了本地作坊。谈价格前我们想用每份样品各纺一根线。",
    ],
  },
  // Резервные батареи
  38: {
    company: [
      "Испытываем батареи при резком падении скорости ветра.\n\nЧасть резерва предлагаем хранить там, откуда её легче развезти по подстанциям. В расчёт надо включить время доставки и подключения.",
      "Testing batteries during sudden wind drops.\n\nWe favour storing part of the reserve at a distribution point. Delivery and connection time must count in the calculation.",
      "测试风速骤降时的电池表现。\n\n我们建议将部分备用电池集中在方便配送的地点，并把运输和接入时间算在内。",
    ],
    posts: [
      [
        "На складе «КАТВЕТЕР» может стоять полный комплект батарей. Сколько из них сегодня заряжено и готово к подключению? Мне бы хотелось увидеть обе цифры.",
        "The Katwind store may hold a full set of batteries. How many are charged and ready today? I’d like to see both counts.",
        "Katwind库房里也许备齐了电池。今天有多少充足电、可以马上接入？我想同时看到这两个数字。",
      ],
      [
        "При штиле две подстанции «КАТВЕТЕР» могут попросить резерв одновременно. Куда поедет первая машина с общего склада?",
        "Two Katwind substations may need backup at the same time in a lull. Where will the first truck from a shared depot go?",
        "风停时，Katwind的两座变电站可能同时申请备用电池。共用仓库的第一辆车会开往哪里？",
      ],
      [
        "Я готов поддержать общий склад «КАТВЕТЕР», если батареи довезут и подключат раньше, чем иссякнет местный запас. Проведите такой заезд на испытаниях.",
        "I’d support a shared Katwind depot if replacement batteries arrive and connect before local power runs out. Try that during testing.",
        "只要在本地储能耗尽前送达并接好电池，我就支持Katwind共用仓库。试验时不妨实际跑一趟。",
      ],
    ],
    reasons: [
      [
        "На складе «КАТВЕТЕР» можно по очереди заряжать резерв и выдавать готовые комплекты.",
        "A depot at Katwind can rotate charging and issue ready sets.",
        "Katwind的仓库可以轮流充电并发放已充好的成套电池。",
      ],
      [
        "Ветер может стихнуть сразу на нескольких площадках «КАТВЕТЕР».",
        "The wind can drop at several Katwind sites at once.",
        "Katwind的多个站点可能同时遇到风速骤降。",
      ],
    ],
    residents: [
      "Новые батареи заказали. Пока ждём доставку, в мастерских распределяем время зарядки исправных комплектов. У кого остался свободный час?",
      "New batteries are on order. While we wait, workshops are scheduling charging time for working sets. Who has an hour free?",
      "新电池已订购。等待期间各车间正在给可用电池组排充电时间。谁还有一小时空档？",
    ],
  },
  // Анализ почвы
  39: {
    company: [
      "Пробы почвы берём на разной глубине. Пакеты маркируем прямо на поле.\n\nСмешивать образцы с разной глубины не будем. Если результаты разойдутся, агроном сможет указать, какой слой нужно проверить ещё раз.",
      "Taking soil samples at several depths and labelling bags in the field.\n\nWe’ll keep samples from different depths separate. If results diverge the agronomist can identify which layer needs another test.",
      "在不同深度取土样，现场标记样品袋。\n\n不同深度的土样将分开保存。若结果不一致，农艺师就能指出需要复检的土层。",
    ],
    posts: [
      [
        "Шестьдесят полей в программе «ГИЦЕМ». Я бы попросила агронома показать на карте самое маленькое из них. Сколько проб возьмут там и сколько на соседнем большом поле?",
        "Gitsem plans to test sixty fields. I’d ask the agronomist to point out the smallest on a map. How many samples there and on the larger field next door?",
        "Gitsem计划检测六十块田。我想请农艺师在图上指出最小的一块。那里和相邻的大田各取几份样？",
      ],
      [
        "Если два пакета с одного поля дадут разные результаты, фермеру придётся платить «ГИЦЕМ» ещё раз? Хотелось бы знать условия до отбора проб.",
        "If two bags from the same field give different results, must the farmer pay Gitsem again? I’d like the terms before sampling begins.",
        "同一块田的两袋土样若结果不同，农户还要再付钱给Gitsem吗？希望采样前就说清楚。",
      ],
      [
        "У «ГИЦЕМ» образцы подписывают на месте. Предлагаю оставить хозяину поля копию номера и глубины отбора, чтобы он мог узнать свою пробу в отчёте.",
        "Gitsem labels samples in the field. Give the farmer a copy of the number and depth so they can identify their sample in the report.",
        "Gitsem在田里给样品编号。建议把编号和采样深度也留给农户，方便他们在报告中找到自己的样品。",
      ],
    ],
    reasons: [
      [
        "Для небольшого поля второй счёт от «ГИЦЕМ» может оказаться дороже всей обработки почвы.",
        "For a small plot a second bill from Gitsem may exceed the cost of tilling it.",
        "小块田地第二次支付给Gitsem的检测费可能超过整块地的耕作费用。",
      ],
      [
        "У «ГИЦЕМ» ограничено время лаборатории, а часть полей ещё ждёт первого заключения.",
        "Lab time at Gitsem is limited and some fields still await their first report.",
        "Gitsem的实验室时间有限，有些田地还在等首份报告。",
      ],
    ],
    residents: [
      "В сельсовете выдавали результаты по участкам. Где заказать вторую пробу, если на наших двух полях по разные стороны дороги цифры сильно отличаются?",
      "We collected plot results at the village office. Where can we request a retest if our fields across the road from each other show very different readings?",
      "村里发了各块田的结果。隔路相望的两块田读数差很多，到哪里申请复检？",
    ],
  },
  // Переводы хроник
  40: {
    company: [
      "Сверяем старые названия островов в двух переводах хроники.\n\nПри разночтениях предлагаем оставить одно название в основном тексте и привести второе в примечании. Так читатель сможет найти остров по обоим вариантам.",
      "Checking historical island names across two translations of the chronicle.\n\nWhere names differ we favour one in the text and the other in a note. Readers could then find the island under either name.",
      "核对两版编年史译本中的岛屿旧名。\n\n地名有异时，我们建议正文用一种译名，另一种列在注释中。读者用两种名字都能找到该岛。",
    ],
    posts: [
      [
        "Уже вышло 1200 экземпляров хроники «КАТЛИСТ». Как читатель, купивший книгу в первый день, узнает об исправленной подписи, если книгу в библиотеку не понесёт?",
        "There are already 1,200 copies of the Katlist chronicle. How will a first-day buyer who never visits a library hear about a corrected name?",
        "Katlist的编年史已经印了一千二百册。首日买书又不去图书馆的人怎样得知译名更正？",
      ],
      [
        "Хочу прочитать в эфире один абзац хроники «КАТЛИСТ» в обоих переводах. Где переводчики увидели разные острова, а где просто выбрали разное написание?",
        "I want to read one passage from the Katlist chronicle on air in both translations. Where did translators identify different islands and where did they simply spell names differently?",
        "我想在节目中朗读Katlist编年史同一段的两种译文。哪些地方译者指的是不同岛屿，哪些只是写法不同？",
      ],
      [
        "Вариант с примечаниями у «КАТЛИСТ» мне нравится. Добавьте к каждому старому названию год карты, на которой оно встречается. Тогда можно будет проверить источник.",
        "I like the notes proposed by Katlist. Add the date of the map where each old name appears so readers can check the source.",
        "我喜欢Katlist加注释的办法。请为每个旧名注明所据地图的年代，方便读者核实。",
      ],
    ],
    reasons: [
      [
        "Читатель «КАТЛИСТ» должен видеть, откуда взялись два названия одного острова.",
        "Readers of Katlist should see why one island has two names.",
        "Katlist的读者应当知道同一座岛为何有两个名称。",
      ],
      [
        "Библиотекам нужна единая версия исправлений от «КАТЛИСТ» для всего тиража.",
        "Libraries need one set of corrections from Katlist for the entire print run.",
        "图书馆需要Katlist为整批书提供统一勘误。",
      ],
    ],
    residents: [
      "В библиотечные книги вкладываем лист исправлений. Тем, кто купил хронику сам, можно дать копию того же листа?",
      "We’re inserting corrections in library copies. May we give the same sheet to readers who bought their own books?",
      "我们在馆藏书中夹入勘误表。自己买书的读者能否也领一份？",
    ],
  },
  // Морская амбулатория
  41: {
    company: [
      "Закрепляем шкафы в судовой амбулатории перед выходом в море.\n\nОдну стоянку могут использовать жители двух бухт. Заранее уточним, откуда пациенты будут добираться до трапа и когда им нужно возвращаться.",
      "Securing cabinets in the ship clinic before departure.\n\nOne stop can serve two bays. We’ll check how patients will reach the gangway and when they need to get home.",
      "出海前固定船上诊所的药柜。\n\n一个停靠点可以服务两个海湾。我们会提前了解患者怎样到达舷梯、何时需要返程。",
    ],
    posts: [
      [
        "У плавучей амбулатории «РИУКЛИНИК» восемь остановок. Если до врача ещё нужно нанимать лодку, можно ли считать, что посёлок обеспечен приёмом?",
        "The floating clinic run by Riuclinic lists eight stops. If patients must hire a boat to see a doctor, does that count as serving their village?",
        "Riuclinic的水上诊所计划停靠八站。村民若还得租船看病，能算这个村已获得服务吗？",
      ],
      [
        "Мне хочется услышать тех, кому предстоит пересадка на катер. Оставляет ли расписание «РИУКЛИНИК» время на обратный путь после последнего приёма?",
        "I’d like to hear from patients changing boats. Does the Riuclinic timetable leave time to get home after the last appointment?",
        "我想听听需要换船的患者怎么说。按Riuclinic的时刻表，最后一位看完病还能赶上回程吗？",
      ],
      [
        "Один заход «РИУКЛИНИК» может помочь сразу двум бухтам. Предлагаю считать и тех, кто добрался из соседнего посёлка, с отдельной отметкой о расходах на дорогу.",
        "One call by Riuclinic can help two bays. Count those arriving from nearby villages too, and record their travel costs separately.",
        "Riuclinic停靠一次可以服务两个海湾。建议也统计邻村赶来的患者，并单独记录路费。",
      ],
    ],
    reasons: [
      [
        "Если врачи «РИУКЛИНИК» приняли людей из двух бухт на одной стоянке, это должно попасть в расчёт.",
        "When doctors from Riuclinic see patients from two bays at one stop, both should count.",
        "Riuclinic的医生在一站接诊两个海湾的患者，两个地方都应计入。",
      ],
      [
        "Иначе «РИУКЛИНИК» получит плату за дорогу, которую пациенты проделали за свой счёт.",
        "Otherwise Riuclinic gets paid for travel patients covered themselves.",
        "否则患者自费走完的路程却由Riuclinic收取补贴。",
      ],
    ],
    residents: [
      "Нас из соседней бухты доставили к врачам на катере. Кто ещё едет обратно после приёма? Давайте разделим стоимость дороги.",
      "We came by boat from the next bay to see the doctors. Anyone else heading back after their appointment? Let’s share the fare.",
      "我们从邻湾坐船来看病。还有谁看完要回去？一起分摊船费吧。",
    ],
  },
  // Грузовой причал
  42: {
    company: [
      "На грузовом причале размечаем отдельный проход для пеших бригад.\n\nВосемнадцать судов за неделю — предел при соблюдении графика. Если одно судно задержится у стенки, соседнему придётся ждать свободного окна.",
      "Marking a separate walkway for crews at the cargo pier.\n\nEighteen calls a week is the limit if vessels keep to schedule. One overstay at the quay delays the next ship.",
      "货码头正在划设员工步行通道。\n\n每周十八艘是准点作业时的上限。一艘船占用泊位超时，下一艘就得等。",
    ],
    posts: [
      [
        "Восемнадцать мест у причала «АРХИПЕЛАГ». Если их разберут те, кто больше заплатит, как небольшому местному перевозчику обещать заказчику дату отправки?",
        "There are eighteen slots at the Archipelago quay. If the highest bidders take them all, how can a small local carrier promise a sailing date?",
        "Archipelago码头有十八个时段。如果全让出价高的拿走，本地小承运商怎么向客户承诺发货日期？",
      ],
      [
        "Я бы дал местным судам время подтвердить бронь у «АРХИПЕЛАГ». Через сколько часов свободное место можно передать следующему перевозчику?",
        "I’d give local ships time to confirm a booking with Archipelago. After how many hours should an unused slot pass to the next carrier?",
        "我建议给本地船只留出向Archipelago确认预约的时间。过多少小时可以把空位让给下一家？",
      ],
      [
        "У «АРХИПЕЛАГ» размечают проход для пеших бригад. Пройдите по нему в момент смены двух судов, когда к причалу одновременно идут люди и машины.",
        "Archipelago is marking out a walkway. Test it during a changeover when crews and trucks approach the quay together.",
        "Archipelago在划人行通道。请在两艘船交接、人车同时涌向码头时走一遍。",
      ],
    ],
    reasons: [
      [
        "Если «АРХИПЕЛАГ» отдаст весь причал крупным заказчикам, островные перевозчики не смогут назвать срок поставки.",
        "If Archipelago gives every slot to large clients, island carriers cannot promise delivery dates.",
        "如果Archipelago把泊位全给大客户，岛上承运商就无法承诺交货日期。",
      ],
      [
        "Часть сборов «АРХИПЕЛАГ» можно направить на обслуживание грузового причала.",
        "Part of the fees collected by Archipelago could fund quay maintenance.",
        "Archipelago收取的部分费用可用于维护货运码头。",
      ],
    ],
    residents: [
      "Местные суда получили больше половины мест. Сообщайте о переносе швартовки до выезда машин со склада, иначе водители ждут у ворот.",
      "Local ships got over half the slots. Please report changes before trucks leave the warehouse or drivers wait at the gate.",
      "本地船拿到了一半以上的泊位。请在货车离开仓库前通知靠泊变更，免得司机在门口等。",
    ],
  },
  // Ремонт водовода
  43: {
    company: [
      "Ищем место для временного подвоза воды на время ремонта.\n\nОдновременное отключение позволит работать с двух концов водовода. При поочерёдном ремонте часть времени уйдёт на повторное переключение подачи.",
      "Looking for a temporary water delivery point during repairs.\n\nA joint shutdown lets crews work from both ends. Staggered repairs take extra time to switch the supply again.",
      "维修期间需要设置临时供水点。\n\n同时停水可以从管道两端施工。分区轮流维修需要额外时间切换供水。",
    ],
    posts: [
      [
        "Если «ИТУВОДА» отключит оба района сразу, в каком дворе появится первая цистерна? Хотелось бы увидеть маршрут до начала ремонта.",
        "If Ituwater cuts off both districts together, which courtyard gets the first tanker? I’d like to see the route before repairs begin.",
        "如果Ituwater让两区同时停水，第一辆水车会到哪个院子？希望开工前能看到路线。",
      ],
      [
        "Короткое общее отключение у «ИТУВОДА» меня устроит, если воду успеют подвезти в оба района. Сколько раз машина сможет вернуться за новой партией?",
        "I can accept a short joint shutdown by Ituwater if both districts get deliveries. How many refills can a tanker make in that time?",
        "如果两区都能及时收到送水，我可以接受Ituwater短时同时停水。这段时间水车能往返补水几次？",
      ],
      [
        "Для тех, кто не может спуститься во двор с ведром, соседний дом с водой лучше далёкой цистерны. Я за то, чтобы компания «ИТУВОДА» ремонтировала водовод по очереди в каждом районе.",
        "For anyone unable to carry a bucket downstairs, a nearby building with water beats a distant tanker. I favour staggered repairs by Ituwater.",
        "对提不了水桶下楼的人来说，隔壁楼有水比远处有水车更有用。我支持Ituwater分区轮流维修。",
      ],
    ],
    reasons: [
      [
        "Пока «ИТУВОДА» ремонтирует один участок, жители смогут набрать воду в соседнем районе.",
        "While Ituwater repairs one section, residents can get water in the other district.",
        "Ituwater维修一个区段时，居民可以到邻区取水。",
      ],
      [
        "Повторное переключение водовода у «ИТУВОДА» отнимет время у самой ремонтной бригады.",
        "Switching the main twice costs the Ituwater repair crew time.",
        "Ituwater反复切换管线会占用维修时间。",
      ],
    ],
    residents: [
      "Вода вернулась через шесть часов. Пока стояли цистерны, носили вёдра соседям наверх. При следующем ремонте соберём заявки на помощь заранее.",
      "Water returned after six hours. We carried buckets upstairs for neighbours while the tankers were here. Next time we’ll collect requests in advance.",
      "六小时后来水了。水车在的时候我们帮邻居提水上楼。下次维修前会提前登记求助需求。",
    ],
  },
  // Мониторинг солёности
  44: {
    company: [
      "Сверяем ручные пробы с датчиками солёности у входа в бассейны.\n\nПоказания у бассейнов важно сравнить с пробами в открытой части залива при той же фазе прилива. Одного замера у выпуска для вывода об источнике мало.",
      "Comparing hand samples with salinity sensors at the pond inlet.\n\nWe need samples from the open bay at the same tide as the pond readings. One reading at the outlet cannot identify the source.",
      "池口人工取样结果正与盐度传感器核对。\n\n池边读数需要和同一潮位下海湾开阔处的样品比较。单测排放口无法确定来源。",
    ],
    posts: [
      [
        "Раз компания «РИУСОЛЬ» сама сверяет пробы со своими датчиками, я бы разделила одну пробу между двумя лабораториями. Совпадут ли результаты?",
        "Since Riusalt checks samples against its own sensors, I’d split one sample between two labs. Would the results agree?",
        "既然Riusalt用自己的传感器核对水样，我建议把同一份样品分送两家实验室。结果会一致吗？",
      ],
      [
        "Хочу пригласить в эфир рыбаков и лаборанта «РИУСОЛЬ». В какое время они берут воду у устья? На отливе и приливе в одной точке можно получить разные цифры.",
        "I’d invite fishers and a lab technician from Riusalt on air. When do they sample the river mouth? Readings at one spot can differ as the tide turns.",
        "我想请渔民和Riusalt的化验员上节目。他们几点在河口取水？同一地点涨潮和退潮时读数可能不同。",
      ],
      [
        "Пока источник соли выясняют, я бы попросила «РИУСОЛЬ» сократить сброс и продолжить замеры. По каким признакам можно будет безопасно вернуться к обычному режиму?",
        "While the source is investigated I’d ask Riusalt to reduce discharge and keep testing. What signs would justify a safe return to normal operations?",
        "调查盐分来源期间，我建议Riusalt减少排放并继续监测。满足哪些条件才能安全恢复正常运行？",
      ],
    ],
    reasons: [
      [
        "Пока «РИУСОЛЬ» сверяет приборы, нужны пробы из залива, отобранные другой лабораторией.",
        "While Riusalt checks its meters, another lab should collect samples from the bay.",
        "Riusalt校验仪表期间，应由另一家实验室到海湾取样。",
      ],
      [
        "Повышенная солёность у бассейнов «РИУСОЛЬ» сама по себе не объясняет, откуда пришла соль.",
        "High salinity near the ponds at Riusalt alone cannot tell us where the salt came from.",
        "仅凭Riusalt盐池附近盐度偏高，还不能判断盐分的来源。",
      ],
    ],
    residents: [
      "Когда брали вторую пробу, течение уже сменилось. Мы готовы показать у устья место, где можно повторить замер на отливе.",
      "The current had turned by the second sample. We can show the team a spot at the river mouth to retest at low tide.",
      "第二次取样时水流已转向。我们可以在河口指出一个退潮时复测的位置。",
    ],
  },
  // Архив устной истории
  45: {
    company: [
      "В первых записях слышен гудок старого парома. Сохраним и исходную дорожку.\n\nХраним исходник отдельно от монтажной версии. Участникам предлагаем согласовать, где можно слушать полную беседу и какие отрывки допустимы в платном выпуске.",
      "The old ferry horn is audible on the first recordings. We will keep the original track too.\n\nWe keep the original apart from the edited track. Contributors should agree where the full interview can be heard and which clips may appear in a paid edition.",
      "首批录音中能听见老轮渡的汽笛声，我们也会保留原音轨。\n\n我们将原始录音与剪辑版分开保存，并请受访者确认完整访谈能在哪里收听、哪些片段可以用于付费版本。",
    ],
    posts: [
      [
        "Сто голосов в архиве «КАТКАДР». Если часть записей уйдёт в платный выпуск, смогут ли семьи по-прежнему услышать родных в библиотеке?",
        "The Katframe archive holds a hundred voices. If some recordings go into a paid edition, will families still be able to hear relatives at the library?",
        "Katframe的档案里有一百个人的声音。如果部分录音进入付费版本，家属还能在图书馆听到亲人的声音吗？",
      ],
      [
        "В записи «КАТКАДР» слышен старый паром. Для звукорежиссёра это может быть помеха, а для докера — способ узнать свою смену. Я бы оставила обе дорожки доступными.",
        "An old ferry is audible in the Katframe recording. An engineer may hear noise where a dockworker recognises a shift. I’d keep both tracks available.",
        "Katframe的录音里能听见老渡轮。录音师听到的或许是杂音，码头工人却能凭它认出自己的班次。我希望两个版本都能听到。",
      ],
      [
        "Не возражаю против гонорара за издание архива «КАТКАДР». Но согласие на запись беседы ещё не даёт права закрыть к ней доступ. Что об этом сказали сами рассказчики?",
        "I welcome payment for publishing the Katframe archive. Consent to an interview hardly grants the right to restrict access. What did the speakers themselves agree to?",
        "我赞成出版Katframe档案时支付报酬。但同意录音不等于同意限制收听。讲述者本人究竟同意了什么？",
      ],
    ],
    reasons: [
      [
        "Семьи, передавшие записи в «КАТКАДР», должны иметь возможность слушать их без подписки.",
        "Families who gave recordings to Katframe should be able to listen without a subscription.",
        "把录音交给Katframe的家属应当可以免订阅收听。",
      ],
      [
        "Пусть «КАТКАДР» отдельно согласует с каждым участником срок передачи прав и размер выплаты.",
        "Katframe should agree the term and payment separately with each contributor.",
        "Katframe应与每位受访者分别商定授权期限和报酬。",
      ],
    ],
    residents: [
      "Давайте послушаем в библиотеке те записи, которые семьи разрешили открыть бесплатно. Принесём фотографии докеров, чтобы дети узнали голоса родных.",
      "Let’s play the recordings cleared for free access at the library. We’ll bring dockworkers’ photos to help children recognise family voices.",
      "我们想在图书馆一起听获准免费开放的录音，带上码头工人的照片，帮孩子认出亲人的声音。",
    ],
  },
};
