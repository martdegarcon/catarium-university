-- Authored simulation amounts in KAT. Closing a project never implies a hire.
create table if not exists campus.effects (
 story integer primary key check(story between 1 and 45),
 profit_delta integer not null, pay_delta integer not null,
 reason text not null, reason_en text not null, reason_zh text not null
);
insert into campus.effects values
(1,-48000,40,'Повторная диагностика двух платформ и надбавка за выезды','Two repeat inspections and field allowances','两座平台复检及外勤津贴'),
(2,64000,75,'Премия за сокращение времени обработки заявок','Bonus for faster processing','缩短处理时间奖励'),
(3,-22000,0,'Перенос двух участков после слушаний','Relocation studies for two plots','听证后两个地块的迁址研究'),
(4,-36000,60,'Две дополнительные недели аренды и доплаты за смены','Two extra weeks of rent and shift premiums','额外两周租金和轮班津贴'),
(5,18500,0,'Комиссии за экспертизу пяти одобренных проектов','Review fees for five approved projects','五个获批项目的评审费'),
(6,27000,55,'Оплата ночной обработки грузов с учётом надбавок','Night handling revenue after shift premiums','扣除津贴后的夜间装卸收入'),
(7,-17000,25,'Дополнительная проверка партии лекарств','Additional batch testing','药品批次加检'),
(8,53000,70,'Первый контракт на аренду линии','First cable lease','首份线路租赁合同'),
(9,11500,20,'Продажа билетов на новый маршрут','Ticket sales on the new trail','新路线门票收入'),
(10,-9200,0,'Замена датчиков после паводка','Post-flood sensor replacements','洪水后更换传感器'),
(11,-14000,35,'Аварийная смена на маяках','Emergency beacon shifts','灯塔应急值班'),
(12,24500,30,'Поставка ткани верфи','Sailcloth delivery to a shipyard','向船厂交付帆布'),
(13,46000,50,'Продажа энергии северных турбин','Northern turbine power sales','北部风机售电'),
(14,-7800,0,'Потеря части рассады','Seedling losses','秧苗损失'),
(15,12600,30,'Поставка атласов школам','School atlas delivery','学校地图册交付'),
(16,-28500,80,'Переоборудование машин и доплаты врачам','Vehicle conversion and physician allowances','车辆改装及医生津贴'),
(17,35000,35,'Дополнительные рейсы в выходные','Extra weekend crossings','周末增开渡轮'),
(18,-41000,0,'Замена фильтров опреснителя','Desalination filter replacement','更换淡化过滤器'),
(19,16800,20,'Продажа первой партии соли','First salt shipment','首批食盐销售'),
(20,9700,45,'Лицензирование архивных кадров','Archive footage licensing','影像授权'),
(21,21500,0,'Экономия электроэнергии на складах','Warehouse energy savings','仓库节电'),
(22,-6300,25,'Расширение вечернего вещания','Extended evening service','延长晚间广播'),
(23,23100,60,'Контракт на выездные осмотры','Field screening contract','巡检合同'),
(24,5400,15,'Первая платная мастерская','First paid workshop','首场收费工坊'),
(25,-32000,0,'Возвраты за отменённые рейсы','Refunds for cancelled flights','航班取消退款'),
(26,82000,50,'Сокращение потерь при перекачке','Lower pumping losses','输送损耗降低'),
(27,-14500,0,'Восстановление повреждённых карт','Restoration of damaged maps','受损地图修复'),
(28,19400,35,'Снижение списаний улова','Reduced catch spoilage','渔获损耗下降'),
(29,74000,20,'Приёмка первого пролёта моста','Acceptance of first bridge span','首段桥跨验收'),
(30,-26500,45,'Открытие двух отделений','Two branch openings','开设两家分支机构'),
(31,31000,25,'Контракт на перевозку медикаментов','Medicine transit contract','药品运输合同'),
(32,12400,40,'Продажи в новых аптеках','New pharmacy sales','新药房销售'),
(33,-13500,55,'Монтаж ретранслятора в горах','Mountain relay installation','山区中继器安装'),
(34,10600,15,'Билеты на исторические экскурсии','Historical tour admissions','历史游门票'),
(35,-22300,30,'Расчистка канала после ливней','Canal clearing after heavy rain','暴雨后清淤'),
(36,16500,0,'Оплата испытаний сирен','Siren test contract','警报器测试合同'),
(37,37500,40,'Поставка льна за рубеж','Flax exports','亚麻出口'),
(38,-28000,0,'Внеплановая замена аккумуляторов','Unscheduled battery replacements','临时更换电池'),
(39,9600,15,'Анализы по заказу фермеров','Farmer-funded soil tests','农户委托土壤检测'),
(40,-5500,0,'Исправление перевода и переиздание','Translation corrections and reprint','译文修订和重印'),
(41,25600,75,'Оплата медицинских рейсов','Payment for medical voyages','医疗航次收入'),
(42,43200,50,'Плата за швартовку грузовых судов','Cargo vessel berth fees','货轮泊位费'),
(43,-19500,35,'Срочные ремонтные работы','Emergency repairs','紧急维修'),
(44,-8300,0,'Дополнительный отбор проб','Additional sampling','额外采样'),
(45,13400,30,'Лицензия на выпуск аудиосборника','Audio anthology licence','音频选集授权')
on conflict do nothing;

create or replace view campus.results as
select n.id as day,n.company_id,n.ministry_name,n.language,n.story,
 split_part(n.labor_title,' · ',2) as project,
 case n.language when 'en' then e.reason_en when 'zh' then e.reason_zh else e.reason end as reason,
 e.pay_delta,e.profit_delta,
 (row_number() over(partition by n.ministry_name,n.language order by n.id))::int as rotation
 from campus.news n join campus.effects e using(story) where n.id=e.story*4;

-- Cash-settled net results, inclusive of payroll. Do not charge the pay increase twice.
create or replace function campus.companies_at(as_of integer)
returns setof campus.companies language sql stable as $$
 select (jsonb_populate_record(c,jsonb_build_object(
 'average_salary',c.average_salary+coalesce(s.pay,0),
 'net_profit',c.net_profit+coalesce(s.profit,0),
 'balance',c.balance+coalesce(s.profit,0)))).*
 from campus.companies c left join (
 select company_id,sum(pay_delta) pay,sum(profit_delta) profit from campus.results
 where language='ru' and day<=as_of group by company_id
 ) s on s.company_id=c.id
$$;

create table if not exists campus.positions(
 party text primary key, agenda text not null, agenda_en text not null, agenda_zh text not null
);
insert into campus.positions values
('Справедливый Катариум','Требует раскрыть порядок начисления надбавок сотрудникам.','Requests publication of staff bonus rules.','要求公开员工津贴规则。'),
('Баланс и перспектива','Предлагает проверить окупаемость до следующего финансирования.','Calls for a review of returns before further funding.','建议在继续拨款前评估回报。'),
('Независимый Катарий','Требует передать контроль расходов совету провинции.','Calls for provincial oversight of spending.','要求省议会监督支出。'),
('Новый Катариум','Предлагает распространить опыт на другие предприятия после открытой оценки.','Proposes expansion after public evaluation.','建议公开评估后推广。'),
('Зеленый Катариум','Настаивает на независимой оценке воздействия на окружающую среду.','Seeks an independent environmental review.','要求开展独立环境评估。')
on conflict do nothing;
create table if not exists campus.debate (
 day integer primary key check(day between 1 and 180), ru text not null, en text not null, zh text not null
);
insert into campus.debate values
(3,'Просит опубликовать показания датчиков по каждой платформе до возобновления добычи.','Requests sensor readings for each platform before extraction resumes.','要求在恢复生产前公布各平台传感器读数。'),
(4,'Поддерживает повторный осмотр двух платформ и запрашивает отдельную смету выездов.','Backs two repeat inspections and requests a separate travel budget.','支持两座平台复检并要求单列差旅预算。'),
(7,'Предлагает открыть электронный реестр для ночной смены на испытательный срок.','Proposes a night shift trial of the digital register.','建议夜班试用电子登记系统。'),
(8,'Просит сравнить затраты двух смен до расширения системы на весь порт.','Requests cost comparisons across shifts before port-wide rollout.','要求在全港推广前比较两个班次的成本。'),
(11,'Требует нанести лодочные маршруты на карту до выдачи разрешений.','Calls for mapped boat routes before permits are issued.','要求在发放许可前绘制航线图。'),
(12,'Предлагает выделять средства только на два согласованных участка.','Proposes funding only the two approved sites.','建议仅资助两处已获批的场地。'),
(15,'Просит передать совету провинции согласование проезда к рынку.','Asks the provincial council to oversee market access.','建议由省议会协调市场通道。'),
(16,'Предлагает сравнить стоимость двух лишних недель с потерями торговцев при полном перекрытии.','Wants the two extra weeks weighed against trading losses under full closure.','建议比较延长两周的费用与全面封闭造成的商户损失。'),
(19,'Запрашивает оценку рисков для артелей, которые закладывают единственное судно.','Requests a risk assessment for cooperatives pledging their only vessel.','要求评估合作社抵押唯一船只的风险。'),
(20,'Требует объяснить трём артелям причины отказа и порядок повторной подачи.','Seeks reasons for three refusals and a clear reapplication process.','要求说明三家合作社被拒的原因及再次申请流程。'),
(23,'Предлагает измерять шум у жилых домов в часы разгрузки.','Proposes monitoring noise near homes during unloading.','建议在卸货时监测住宅附近噪声。'),
(24,'Поддерживает три пробных захода в неделю до оценки выручки и затрат на шумоизоляцию.','Backs three weekly trial calls pending a review of revenue and soundproofing costs.','支持每周试行三次靠港，待评估收入和隔音成本。')
on conflict do nothing;
grant select on campus.debate to catarium_app;
create or replace view campus.responses as
select n.id as day,n.story,n.language,n.company_id,n.tags[1] as company,n.ministry_name,
 split_part(n.labor_title,' · ',2) as project,p.party,
 case n.language when 'en' then coalesce(d.en,p.agenda_en) when 'zh' then coalesce(d.zh,p.agenda_zh) else coalesce(d.ru,p.agenda) end as statement
 from campus.news n join campus.positions p on p.party=case
 when n.id%4=3 then case when n.story in (1,3,6,10,13,18,26,28,35,44) then 'Зеленый Катариум'
 when n.story in (2,8,15,22,27,33,36,40,45) then 'Новый Катариум'
 when n.story in (4,9,17,25,29,30,34,42,43) then 'Независимый Катарий'
 when n.story in (5,12,19,21,24,31,37,38) then 'Баланс и перспектива'
 else 'Справедливый Катариум' end
 when n.id%4=0 then case when n.story in (5,12,19,21,24,31,37,38) then 'Справедливый Катариум' else 'Баланс и перспектива' end end left join campus.debate d on d.day=n.id;
grant select on campus.effects,campus.results,campus.positions,campus.responses to catarium_app;
grant execute on function campus.companies_at(integer) to catarium_app;
