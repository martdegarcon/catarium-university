import { baseCourse, type Pilot } from "./course-data";
// One headline per published event ID, with the same facts across locales.
const titles = `
Порт ищет способ ускорить оформление грузов|Port looks to cut cargo paperwork time|港口寻求加快货运手续办理
Дневная смена первой опробовала электронный реестр|Day crew tests digital cargo register|白班率先试用电子货运登记系统
Ночью порт продолжит принимать документы на бумаге|Paper forms stay for night crews|港口夜班继续受理纸质单据
На оформление груза днём уходит меньше получаса|Daytime cargo clearance takes under half an hour|白天办理货运手续平均不到半小时
Где в бухте разместить фермы мидий, решат на слушаниях|Hearing to consider sites for mussel farms|贻贝养殖选址将举行听证会
Рыбаки опасаются потерять привычные пути к берегу|Fishers fear losing familiar routes ashore|渔民担心惯用返岸航道受阻
Экологи вступились за свободный проход к причалу|Environmental officials seek open access to pier|环保部门要求保留码头通道
Под выращивание мидий отвели половину предложенных участков|Half of proposed mussel sites approved|贻贝养殖候选水域半数获批
Из-за береговых работ набережную могут закрыть на месяц|Waterfront faces a month of closures for shore protection|护岸工程或导致滨水路封闭一个月
Торговцам нужен подъезд к рынку по утрам|Market traders seek morning deliveries|商户希望保留早市进货通道
Спасатели просят оставить проезд вдоль берега даже ночью|Rescue crews seek overnight access to shoreline|救援部门要求夜间也能通行滨水路
Укрепление берега растянется на шесть недель|Shore works extended to six weeks|护岸工期延长至六周
Рыбацким артелям предложили кредиты на обновление флота|Bank offers fishing cooperatives fleet loans|银行拟为渔业合作社更新船队提供贷款
За деньгами на новые суда обратились восемь артелей|Eight cooperatives seek funding for boats|八家合作社申请购船资金
Что смогут оставить в залог небольшие рыбацкие артели?|What can small fishing cooperatives offer as collateral?|小型渔业合作社可用什么抵押？
Банк одобрил больше половины заявок рыбаков|Bank approves over half of fishers’ loan applications|渔民贷款申请过半获批
Грузовые суда смогут разгружаться после заката|Port considers unloading ships after dark|港口考虑夜间卸货
Жители хотят знать, насколько шумно ночью у терминала|Neighbours seek night noise readings at terminal|码头居民要求夜间测噪
Комиссия предлагает повременить с расширением ночных рейсов|Panel urges caution on more night calls|委员会建议暂缓增加夜航班次
Порт испытает ночной график в течение месяца|Port to trial night schedule for a month|港口夜间作业试行一个月
Аптеки готовятся принять крупную поставку лекарств|Pharmacies await large medicine shipment|药房准备接收大批药品
При сверке документов на лекарства не совпали номера серий|Drug batch numbers clash on delivery records|药品交货单批号不符
Клиники не хотят ждать проверки всей поставки|Clinics seek early release of cleared medicines|诊所希望先放行已查验药品
Две партии медикаментов задержали для повторной проверки|Two medicine batches held for further checks|两批药品暂缓放行待复检
Острова свяжет подводная линия на двадцать каналов|Subsea link brings twenty channels to islands|岛际海底线路可提供二十条信道
Оператор претендует на большую часть ёмкости новой линии|Operator bids for most of new cable capacity|运营商拟租用新线路的大部分容量
Школам и больницам понадобились каналы островной связи|Schools and hospitals seek island connections|学校和医院申请岛际通信信道
На подводной линии оставили резерв для новых подключений|Subsea line keeps spare capacity for new users|海底线路预留接入容量
На тропе Итугума ограничат число посетителей|Itugum trail sets daily visitor limit|伊图古姆步道将限制每日客流
Турфирмы просят три четверти мест на тропе|Tour firms seek three quarters of trail passes|旅行社申请步道四分之三的名额
Сельчане опасаются, что за водой придётся идти по билету|Residents fear needing a ticket to reach spring|居民担心取泉水也要买票
К источнику можно будет пройти в обход турникета|Path to spring will bypass ticket gate|前往泉眼可绕过闸机
За уровнем Сеи будет следить сеть датчиков|Sensor network to monitor water levels on the Seya|塞亚河启用水位监测网
После паводка замолчали три станции наблюдения|Three gauges fall silent after flood|洪水过后三座监测站中断传输
В низовьях Сеи воду снова измеряют вручную|Manual readings return to lower Seya|塞亚河下游恢复人工测量
Ремонтникам на Сее не хватает одного датчика|Seya repair crew awaits one last sensor|塞亚河维修队还缺一个传感器
Береговые маяки переходят на удалённое управление|Coastal beacons switch to remote control|沿岸灯塔改用远程控制
В густом тумане маяк почти час не выходил на связь|Lighthouse loses contact for nearly an hour in fog|大雾中灯塔失联近一小时
Два судна задержались у причала из-за сбоя связи|Communications failure delays two departures|通信故障导致两艘船推迟离港
У маяка ещё неделю будет дежурить аварийная бригада|Emergency crew to stay at beacon for another week|灯塔应急人员将继续值守一周
Верфь ищет поставщиков ткани для парусов|Shipyard seeks sailcloth suppliers|船厂寻找帆布供应商
Местным ткачам по силам две трети заказа верфи|Local weavers can fill two thirds of shipyard order|本地织户可按时完成船厂三分之二的订单
Заказ на парусину привлёк более дешёвого поставщика|Outside supplier undercuts local sailcloth prices|外地供应商给出更低帆布报价
Верфь получила парусину от местных и внешних поставщиков|Shipyard takes delivery of full sailcloth order|船厂所订帆布全部到货
На северном побережье испытывают ветропарк|Wind farm trials begin on north coast|北岸风电场开始试运行
Две турбины оказались на пути перелётных птиц|Two turbines lie on bird migration route|两台风机位于候鸟迁徙路线上
Энергетики попробовали останавливать ветряки на ночь|Engineers test overnight turbine shutdowns|工程人员试行夜间停机
Северные турбины немного не дотянули до плана поставок|Northern turbines fall short of delivery target|北部风机供电量略低于计划
Восемь хозяйств вырастят рис из общей рассады|Eight farms to share a rice nursery|八家农场共用水稻育秧场
Солёная вода повредила четверть рисовых гряд|Salt water damages a quarter of rice beds|盐水损伤四分之一稻苗床
Три хозяйства остались без запасной рассады|Three farms lack backup seedlings|三家农场没有备用秧苗
Рисовую рассаду развезут в два приёма|Rice seedlings to arrive in two rounds|水稻秧苗将分两批配送
В школы поступят новые атласы Итугума|Schools order new Itugum atlases|学校订购新版伊图古姆地图册
С печатных карт исчезли два острова|Two islands missing from printed maps|印刷地图漏掉两座岛屿
Педагоги придумали, как исправить атласы без перепечатки|Teachers suggest a map fix without reprinting|教师提出免重印的地图纠错办法
Часть школьников получит карту на отдельном листе|Some pupils to receive a separate map sheet|部分学生将收到单页补充地图
Врачи готовятся к поездке по девяти посёлкам|Medical team plans nine village visits|巡诊队计划走访九个村镇
Горные дороги оказались препятствием для мобильной клиники|Mountain roads pose challenge for mobile clinic|山路限制巡诊车通行
В первый маршрут врачей вошли не все посёлки|First clinic route leaves some villages out|首轮巡诊未覆盖所有村镇
Переоборудованная машина помогла врачам добраться ещё до двух посёлков|Converted van brings doctors to two more villages|改装车辆让医生多到访两个村镇
По выходным между островами будет больше паромов|Islands gain weekend ferry sailings|岛际渡轮周末增班
Гостиницы заняли три четверти новых мест на паромах|Hotels reserve three quarters of new ferry seats|酒店预订四分之三新增船位
Островитяне просят оставить им билеты на выходные|Islanders seek reserved weekend tickets|岛民希望预留周末船票
В кассы вернулись три десятка билетов на паром|Thirty ferry tickets back on sale|三十张渡轮票重新开售
У побережья рассчитывают получать до 900 кубометров пресной воды в сутки|Coastal plant designed for 900 cubic metres of fresh water daily|沿岸淡化装置设计日产淡水九百立方米
Забитые фильтры сократили выпуск пресной воды на треть|Clogged filters cut fresh water output by a third|滤芯堵塞使淡水产量下降三分之一
Отели опасаются перебоев с водой в высокий сезон|Hotels fear peak season water shortages|酒店担忧旺季供水中断
Опреснителю вернули большую часть мощности|Desalination plant regains most of its capacity|淡化装置恢复大部分产能
Артель выставила на продажу морскую соль|Cooperative offers sea salt for sale|合作社出售海盐
Заказов на соль поступило больше, чем есть на складе|Salt orders exceed stock|海盐订单超过库存
Местным цехам грозит простой из-за нехватки соли|Local processors face stoppages over salt shortage|本地加工厂面临缺盐停工风险
Больше половины запаса морской соли отправили за рубеж|Over half of sea salt stock shipped abroad|逾半海盐库存出口
В архиве обнаружили полтора часа портовой кинохроники|Archive uncovers ninety minutes of harbour footage|档案馆发现九十分钟港口旧影像
В кадр старой хроники попали семьи портовиков|Dockworkers’ families appear in historic footage|港口工人家属现身旧影像
Родственники портовиков хотят обсудить публичный показ плёнки|Dock families seek a say in public screening|码头工人家属希望协商公开放映
Студия получила права на час портовой хроники|Studio licenses an hour of port footage|制片厂获一小时港口影像授权
Сколько электричества уходит на холодильные склады?|How much electricity do cold stores use?|冷库每月用电多少？
После наладки холодильников счётчики стали крутиться медленнее|Cold store power use falls after adjustments|设备调整后冷库用电下降
Холодильные склады стали хранить на пятую часть меньше товаров|Cold stores hold a fifth less cargo|冷库存货量减少五分之一
С премией за экономию энергии на складах решили подождать|Cold storage efficiency bonus put on hold|冷库节能奖金暂缓发放
Радиостанция выделит час для вечерних выступлений|Local radio sets aside an hour for evening speakers|地方电台划出一小时晚间发言时段
Заявки партий не помещаются в часовой эфир|Parties ask for more airtime than available|政党申请的时长超出节目容量
Радио оставляет часть вечера на проверку фактов|Radio reserves evening slot for fact checking|电台预留晚间事实核查时间
Пять партий поделили пятьдесят минут эфира поровну|Five parties split fifty minutes equally|五个政党平分五十分钟播出时间
Выездным врачам заказали триста осмотров|Mobile team contracted for three hundred checkups|巡诊团队签约提供三百次体检
Желающих пройти обследование оказалось больше, чем мест|Demand exceeds mobile clinic capacity|巡诊报名人数超过名额
На выездной приём не пришли 45 человек|Forty-five patients miss mobile appointments|四十五人未到巡诊点赴约
Врачи пригласили пациентов из листа ожидания|Mobile doctors turn to waiting list|巡诊医生通知候补患者就诊
Школа ремёсел объявила набор учеников|Craft school opens enrolment for 24 places|手艺学校招收二十四名学员
Плата за обучение ограничила набор в мастерские|Tuition costs limit workshop enrolment|学费影响工坊招生
Гончары готовы вести занятия бесплатно, если найдутся деньги на глину|Potters offer free lessons if materials are covered|陶艺师愿在材料费有着落后免费授课
Меценат помог шести ученикам начать обучение ремеслу|Patron helps six students learn a craft|捐助者帮助六名学员学习手艺
Островная авиация планирует двадцать рейсов в неделю|Island airlines plan twenty weekly flights|岛际航空计划每周飞行二十班
Туман сорвал четверть недельных вылетов|Fog cancels a quarter of weekly departures|大雾导致本周四分之一航班取消
На трёх направлениях пассажиры могут пересесть на паром|Ferries offer alternatives on three routes|三条航线可改乘渡轮
Пассажирам вернули деньги за отменённые рейсы|Passengers refunded for cancelled flights|取消航班的旅客获退款
При перекачке сырья за месяц теряется сорок тонн|Monthly pumping losses reach forty tonnes|原料输送月损耗达四十吨
Показания расходомеров разошлись на трёх линиях|Flow readings diverge on three pipelines|三条管线流量读数出现差异
Один из приборов учёта давал неверные показания|Faulty meter found on supply line|一条管线发现计量误差
После сверки оценка потерь при перекачке снизилась|Revised figures put pumping losses lower|复核后输送损耗估计下调
Архив переводит в цифровой формат пятьсот карт островов|Archive digitises five hundred island maps|档案馆着手数字化五百张岛屿地图
Сырость повредила десятки старых карт|Damp damages dozens of historic maps|数十张旧地图受潮
Реставраторам удалось спасти полсотни карт|Conservators save fifty maps|修复人员抢救五十张地图
Утраченные подписи помешали завершить копирование карт|Lost labels hinder map digitisation|标注缺失影响地图数字化进度
Прибрежные рыбаки отчитались об улове|Coastal fishers report their catch|沿海渔民申报渔获量
На весах у причалов оказалось меньше рыбы, чем в отчётах|Dockside catch weighs in below reported figure|码头称重低于申报渔获量
Часть улова ушла покупателям напрямую|Some fish went straight to buyers|部分渔获直接交付买家
Документы нашлись не на весь улов|Catch records still incomplete|部分渔获仍缺凭证
На мосту будут по очереди менять пролёты|Bridge spans to be replaced one at a time|桥梁将逐跨更换
Автобусы тратят почти двадцать минут на объезд моста|Bridge detour adds nearly twenty minutes to bus trips|公交绕桥多花近二十分钟
Перевозчики просят пустить автобусы по готовой полосе|Operators seek bus access to completed lane|运营方申请公交使用已完工车道
Пробный проезд по мосту сэкономил автобусам одиннадцать минут|Bridge trial saves buses eleven minutes|桥梁试通行让公交节省十一分钟
Пять деревень претендуют на два отделения банка|Five villages compete for two bank branches|五个村庄争取两个银行网点
У крупных деревень уже есть доступ к банкоматам|Larger villages already have cash machines|大村庄已有自动取款机
За наличными приходится ехать два часа|Remote residents face two-hour journey to bank counter|偏远居民到银行柜台需两小时
Одно из новых отделений банка заработало в глубинке|Bank opens one of its new branches in a remote village|银行在偏远村庄设立新网点
Через порт отправят шестьдесят контейнеров с лекарствами|Port to handle sixty containers of medicine|港口将转运六十个药品集装箱
За одну смену весь груз медикаментов отправить не удастся|Medicine shipment too large for one shift|一班无法运完全部药品
Больницы просят отправить срочные лекарства вне очереди|Hospitals seek priority for urgent medicines|医院要求优先运送急需药品
Порт отправил все срочные грузы для больниц|Port dispatches all urgent hospital supplies|港口已发出全部医院急件
На трёх островах появятся аптеки|New pharmacies for three islands|三座岛屿将开设药房
Одна островная аптека обошла по числу покупок две другие вместе|One island pharmacy records more sales than the other two combined|一家岛上药房交易笔数超过另两家之和
За лекарствами на соседний остров ездят и местные жители|Residents travel between islands for medicine|居民跨岛购药
Все три аптеки продолжат работу в следующем квартале|Three island pharmacies retained for another quarter|三家岛上药房将继续营业一个季度
На трёх перевалах пока нет устойчивой связи|Three mountain passes lack reliable reception|三处山口信号仍不稳定
Три района спорят о месте для нового ретранслятора|Three districts compete for a radio relay|三个地区争取新中继站
Связь сразу на двух перевалах потребует зимних выездов на высоту|Two-pass relay site would need winter maintenance at altitude|覆盖两座山口的高地站点需冬季维护
После установки ретранслятора без связи остался один перевал|New relay leaves just one pass without coverage|新中继站启用后仅一处山口仍无信号
Музей проложит десять маршрутов по истории мирного договора|Museum plans ten peace treaty tours|博物馆筹备十条和平条约主题路线
Большинство экскурсий о заключении мира начнётся в Катарии|Most peace treaty tours to start in Katariy|多数和平条约主题游从卡塔里出发
Гиды Риума хотят включить в экскурсии рассказы южан|Rium guides seek southern voices on tours|里乌姆导游希望加入南方居民的讲述
Музей открыл продажу билетов после пересмотра маршрутов|Museum opens ticket sales after rerouting tours|博物馆调整路线后开始售票
Ливни забили двенадцать километров каналов|Heavy rain clogs twelve kilometres of canals|暴雨造成十二公里渠道淤堵
До посевной успеют расчистить лишь часть каналов|Only part of canal network can be cleared before sowing|播种前只能疏通部分渠道
Участки каналов у нерестилищ оказались в зоне работ|Canal clearance area overlaps spawning grounds|渠道清淤区域涉及产卵场
Расчистку у нерестилищ отложили|Dredging near spawning grounds postponed|产卵场附近清淤推迟
В двадцати пяти кварталах проверят сирены|Warning sirens to be tested across 25 neighbourhoods|二十五个街区将测试警报器
На улицах пяти кварталов сирены не услышали|Five districts miss outdoor siren signal|五个街区户外未听到警报
В домах оповещение слышно хуже, чем на улице|Warning signal weaker indoors|室内警报覆盖不及室外
Комиссия разделила результаты проверки сирен в домах и на улицах|Panel separates indoor and outdoor siren results|委员会分列室内外警报测试结果
На экспорт заказали сто тонн льна|Export order placed for a hundred tonnes of flax|出口商预订百吨亚麻
Высшему сорту соответствует меньше трёх четвертей льна|Less than three quarters of flax makes top grade|优等亚麻占比不足四分之三
Покупатель согласен на лён второго сорта со скидкой|Buyer offers to take lower-grade flax at a discount|买家愿折价收购二等亚麻
Остатки экспортной партии предложили местным ткачам|Local weavers offered remaining flax|剩余亚麻转售本地织户
Сколько резервных батарей хранит подстанция?|Substation reports backup battery stock|变电站公布备用电池库存
Четверть аккумуляторов не прошла проверку|One in four backup batteries fails inspection|四分之一备用电池未通过检查
На складе подобрали пять батарей для замены|Warehouse finds five compatible batteries|仓库找到五块兼容电池
Подстанция заказала недостающие аккумуляторы|Substation orders remaining replacement batteries|变电站订购缺少的替换电池
Почву проверят на шестидесяти полях|Soil tests ordered for sixty fields|六十块农田将检测土壤
Половину проб почвы взяли в одном районе у моря|One coastal district supplies half the soil samples|一处沿海地区占土样总数的一半
В прибрежных пробах чаще находят избыток соли|High salinity more common in coastal samples|沿海土样较常出现盐分偏高
Агрономы воздержались от общей оценки почв провинции|Soil report stops short of province-wide conclusions|土壤报告未对全省作出总体评价
Перевод островной хроники вышел тиражом 1200 экземпляров|Island chronicle translation gets 1,200-copy print run|岛屿编年史译本印行一千二百册
Историки оспорили название границы в переводе хроники|Historians dispute border name in translated chronicle|史学家质疑编年史中的边界译名
Сотни экземпляров спорного перевода уже в библиотеках|Libraries already hold hundreds of disputed translations|数百册有争议的译本已送至图书馆
Для библиотечных экземпляров хроники выпустили лист исправлений|Libraries receive errata for island chronicle|图书馆版编年史配发勘误表
Плавучая амбулатория наметила восемь остановок|Floating clinic plans eight port calls|水上诊所计划停靠八处
Из-за волн врачи не смогли пристать к двум причалам|Rough seas prevent two medical stops|风浪导致医疗船无法停靠两处码头
Пациентов переправили к врачам на катере|Patients taken by boat to neighbouring clinic stop|快艇将患者送往邻近医疗船停靠点
За шесть заходов амбулатория охватила семь поселений|Clinic serves seven settlements in six calls|医疗船停靠六次服务七个村镇
Грузовой причал может принять до восемнадцати судов за неделю|Cargo pier sets weekly capacity at eighteen ships|货运码头每周可接纳十八艘船
Заявок на швартовку больше, чем мест у причала|Berthing requests outstrip pier capacity|靠泊申请超过码头容量
Транзитные перевозчики предложили платить вдвое больше|Transit carriers offer double docking fee|过境承运商愿付双倍靠泊费
Местные суда заняли больше половины мест у причала|Local ships take over half of berths|本地船舶使用过半泊位
Два района зависят от одного водовода|Two districts share a single water main|两个区共用一条输水管
Ради ремонта подачу воды могут прервать на восемь часов|Repairs could cut water supplies for eight hours|维修或导致停水八小时
Инженеры предложили отключать воду по районам|Engineers propose staggered water cuts|工程师建议分区轮流停水
В каждом доме вода вернулась через шесть часов|Water restored to each home after six hours|各户停水六小时后恢复供水
В заливе начали следить за солёностью воды|Salinity monitoring begins in bay|海湾开始监测盐度
У двух выпусков вода оказалась солонее обычного|Salinity above background near two outlets|两个排放口附近盐度高于背景值
При повторном отборе проб течение сменило направление|Tidal flow reverses during repeat sampling|复采水样时潮流反向
Причину повышенной солёности в заливе пока не установили|Cause of elevated bay salinity still unknown|海湾盐度升高原因未明
В архиве собрали сто голосов Итугума|Archive gathers a hundred voices from Itugum|档案馆收录一百位伊图古姆居民的声音
Большинство собеседников разрешили открыть доступ к интервью|Most interviewees agree to public access|多数受访者同意公开访谈
На коммерческое издание согласились сорок участников записей|Forty interviewees agree to commercial release|四十名受访者同意商业出版
Часть устных историй Итугума останется только в бесплатном доступе|Some Itugum oral histories to remain free-only|部分伊图古姆口述史仅限免费使用
`
  .trim()
  .split("\n")
  .map((row) => row.split("|"));

export function headline(id: number, lang: string, course: Pilot = baseCourse) {
  if (id <= 4)
    return course.News[id][lang === "en" || lang === "zh" ? lang : "ru"].title;
  const edited = course.rendered?.find(
    (r) => r.sheet === "News" && r.fields.id === String(id),
  );
  if (edited) return edited.fields["title_" + lang];
  return titles[id - 5][lang === "en" ? 1 : lang === "zh" ? 2 : 0];
}

// Remove the internal company/project slug from the source copy. Keep the
// company in the opening report so it can be traced to its own publications.
export function report(
  id: number,
  lang: string,
  source: string,
  course: Pilot = baseCourse,
) {
  const locale = lang === "en" || lang === "zh" ? lang : "ru";
  if (id <= 4) {
    const current = course.News[id][locale],
      original = baseCourse.News[id][locale];
    // Legacy archives can contain an earlier coverage text. An explicit override always wins.
    if (current.body !== original.body || source === current.raw)
      return current.body;
    if (source.startsWith(original.raw))
      return original.body + source.slice(original.raw.length);
  }
  const edited = course.rendered?.find(
    (r) => r.sheet === "News" && r.fields.id === String(id),
  );
  if (edited) return edited.fields["body_" + locale];
  const mark = source.indexOf(" · ");
  const end = source.indexOf(lang === "zh" ? "。" : ". ", mark + 3);
  if (mark < 0 || end < 0) return source;
  const company = source.slice(0, mark);
  const fact = source.slice(end + 1).trimStart();
  if (id % 4 !== 1) return fact;
  const credit =
    lang === "zh" ? company : lang === "en" ? company : `«${company}»`;
  return (
    fact +
    " " +
    openingContext[Math.floor(id / 4)][
      lang === "en" ? 1 : lang === "zh" ? 2 : 0
    ].replace("@", credit)
  );
}
// Details from the companies' same-day posts.
const openingContext = `
Бригада @ берёт с собой старые журналы замеров. На экране видны только последние показания.|The @ crew is taking old logs because the displays show only recent readings.|@团队将携带旧记录，因为屏幕只能显示最近的读数。
В @ пробуют управлять реестром одной рукой, пока вторая занята рацией.|At @, dispatchers are testing the register with a radio in one hand.|@正在测试调度员手持对讲机时能否单手操作系统。
Разметку лодочного прохода сотрудники @ собираются сверить с рыбаками.|@ plans to review the marked boat lane with fishers.|@准备与渔民核对航道标线。
Для замеров в @ взяли с рынка обычную тележку. Она оказалась шире, чем на плане.|A market cart used by @ to measure clearance turned out wider than the plan suggested.|@借来市场推车测量通道，发现车比图纸上更宽。
Вопрос о сезонных платежах артели уже подняли на переговорах с @.|Cooperatives have asked @ about seasonal repayments.|合作社已与@商谈按季还款。
Водители вместе со специалистами @ проверяют, видно ли разметку у ворот после заката.|Drivers and @ staff are checking gate markings after sunset.|司机与@人员正在检查日落后能否看清门口标线。
В лабораторию вместе с образцами поступят снимки пломб, сообщили в @.|Samples will reach the lab with photos of the seals, according to @.|@表示样品将连同封条照片送往实验室。
По снимкам водолазов в @ уточняют, где кабель пройдёт рядом с якорными стоянками.|@ is checking dive photos for anchorages near the cable route.|@正根据潜水员拍摄的照片核对电缆与锚地的位置。
На обратном пути сотрудники @ заметили указатель, который за поворотом закрывают ветки.|Walking back, the @ team spotted a sign hidden by branches on a bend.|@团队返程时发现转弯处的路牌被树枝遮挡。
У шлюза @ установила мерную рейку для сверки показаний с берега.|@ put a gauge by the lock for comparisons from shore.|@在船闸旁安装水尺，方便在岸上核对读数。
Капитанов попросили прислать в @ фотографии с разных курсов. Издали огни посёлка сливаются с маяком.|@ asked captains for photos from different bearings as village lights blend with the beacon.|远处村灯与灯塔光混在一起，@请船长提供不同航向的照片。
Первый образец в @ уже намочили морской водой и ждут, когда ткань высохнет.|@ is waiting for the first sample to dry after soaking it in seawater.|@已用海水浸泡第一块样布，正在等待晾干。
Пока в @ проверяют, удастся ли провести лопасти по извилистой северной дороге.|@ is checking whether blades can travel the winding northern road.|@正在确认叶片能否运过北部弯道。
В журнале @ для температуры воды в этом сезоне отвели отдельную графу.|This season @ keeps a separate log column for water temperature.|本季@单独记录水温。
Учителя, которым @ передала пробный оттиск, заметили путаницу в названиях бухт.|Teachers reviewing a proof from @ spotted a mix-up in bay names.|教师审阅@的样张时发现海湾名称混淆。
На сельской площади машине нужен свободный подъезд сбоку, выяснили в @.|The @ team found the van needs side access on village squares.|@发现巡诊车在村广场需要侧面通道。
В @ сверяют время прибытия судов с первым автобусом от пристани.|@ is matching arrivals to the first bus from the pier.|@正在核对到港时间与首班公交的衔接。
Первую пробу воды @ направит в лабораторию.|@ will send the first water sample to a lab.|@将首批水样送检。
После дождя сотрудники @ повторно измерили глубину бассейнов.|@ measured the salt ponds again after rain.|雨后@重新测量盐池深度。
На плёнке виден причал до перестройки. В @ ищут тех, кто узнает суда.|The film shows the old pier before reconstruction. @ is looking for people who recognise the ships.|影片中有改建前的码头，@正在寻找认得这些船只的人。
Отдельный счётчик поможет @ измерить расход во время разгрузки.|A separate meter will let @ track power use during unloading.|独立电表将帮助@记录卸货期间的用电量。
Слушателей на окраинах @ просит сообщать, где пропадает сигнал.|@ asks listeners on the outskirts to report reception gaps.|@请郊区听众反馈信号中断地点。
Для проб в дорожных кейсах @ предусмотрели отдельный отсек.|The travel cases used by @ have a separate specimen compartment.|@的便携箱为样本设置了独立隔层。
Первое занятие в @ начнут с разбора неудачного обжига.|The first class at @ will examine failed firings.|@的第一课将分析烧制失败的样品。
Удастся ли пассажирам попасть на вечерний паром, сейчас проверяют в @.|@ is checking connections to evening ferries.|@正在核对旅客能否赶上晚班渡轮。
На схеме @ отмечает участки, доступные только с воды.|@ is mapping stretches accessible only by boat.|@正在标注只能从水上到达的管段。
Перед сканированием специалисты @ расправляют загнутые края под стеклом.|The team at @ flattens curled edges under glass before scanning.|扫描前@团队用玻璃压平卷边。
Журнал @ испытывают прямо на палубе. По мокрой бумаге удобнее писать карандашом.|@ is testing log sheets on deck. Pencil works better on wet paper.|@正在甲板上试用日志，湿纸上用铅笔更方便。
Очередность осмотра опор в @ подстраивают под приливы.|@ schedules pier inspections around the tides.|@根据潮汐调整桥墩检查顺序。
Сельчане могут передать @ пожелания по часам работы.|Villagers can tell @ which opening hours suit them.|村民可向@提出营业时间建议。
Перед отправкой в @ проверяют заряд батарей у температурных датчиков.|Before dispatch @ checks the batteries in temperature sensors.|发货前@检查温度传感器电量。
Заявки аптек поступили в @ для сверки с графиком доставки.|@ is comparing pharmacy orders with the delivery timetable.|@正在将药房订单与配送时间表核对。
Экипаж @ выходит на связь после каждого поворота.|The @ crew checks in after each bend.|@巡逻车每过一个弯就测试通信。
Для экскурсий @ записывает воспоминания семей, живших рядом с местом подписания.|@ is recording families who lived near the signing site for the tours.|@正在为导览记录签约地附近居民的回忆。
На рабочей карте @ отмечены места нереста.|The working map at @ shows spawning grounds.|@已在作业图上标出产卵场。
Сотрудники @ запишут звук на берегу и на катере.|@ will record the signal ashore and aboard a boat.|@将在岸上和船上录下警报声。
Для пробной отправки в @ подбирают влагостойкую упаковку.|@ is selecting moisture-resistant wrapping for a trial shipment.|@正在为试运挑选防潮包装。
На испытаниях @ проверяет, как батареи реагируют на резкое ослабление ветра.|@ is testing battery response to sudden drops in wind speed.|@正在测试风速骤降时的电池反应。
Сотрудники @ подписывают пакеты прямо в поле, чтобы различать пробы с разной глубины.|@ labels bags in the field to distinguish sampling depths.|@在田间标注样品袋以区分取样深度。
В @ сверяют старые названия островов по двум переводам.|@ is comparing island names in two translations.|@正在比对两个译本中的岛屿旧称。
Перед выходом в море команда @ закрепляет шкафы в кабинете.|The @ crew is securing cabinets before sailing.|出航前@团队正在固定诊室的柜子。
Для пеших бригад @ размечает отдельный проход.|@ is marking a separate path for crews on foot.|@正在为步行人员划出专用通道。
На время ремонта @ ищет место для подвоза воды.|@ is looking for a water delivery point during repairs.|@正在寻找维修期间的临时送水点。
У входа в бассейн @ сверяет показания датчиков с ручными пробами.|@ is checking sensors against hand samples at the basin inlet.|@正在池口对照人工水样与传感器读数。
На первых записях слышен гудок старого парома. В @ решили сохранить исходную дорожку.|The old ferry horn can be heard on early recordings. @ will keep the original track.|早期录音中可听到旧渡轮的汽笛声，@将保留原始音轨。
`
  .trim()
  .split("\n")
  .map((row) => row.split("|"));
