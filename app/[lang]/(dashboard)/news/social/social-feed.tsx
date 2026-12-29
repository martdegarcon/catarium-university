import { registryLabel } from "@/lib/registry-label";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import type { Locale } from "../../../dictionaries";
import {
  socialPhoto,
  profileCover,
  socialPictures as photos,
  type Editorial,
} from "@/lib/server/catalog-runtime";
import { leaderProfiles } from "@/lib/opinion-leaders";
import {
  calendarLabel,
  courseDate,
  publicationTime,
} from "@/lib/course-calendar";
import type { Country } from "@/lib/server/politics-snapshot";
import { PostBody } from "./post-body";

export type SocialPost = {
  authorDay?: number;
  clock?: string;
  postIndex?: number;
  jobId?: string;
  day: number;
  by: string;
  id: string;
  profile?: string;
  kind: string;
  body: string;
  topic?: string;
  role?: string;
};
type Author = {
  id: string;
  name: string;
  role: string;
  bio: string;
  portrait?: string;
  cover: string;
  directory?: string;
  mark?: number;
};
const covers = ["rig", "port", "bay"];
function Avatar({ author, big = false }: { author: Author; big?: boolean }) {
  const cls =
    (big ? "size-24 ring-4 ring-card" : "size-12") +
    " shrink-0 rounded-full object-cover";
  if (author.portrait)
    return (
      <Image
        unoptimized
        alt=""
        src={author.portrait}
        width={112}
        height={112}
        className={cls}
      />
    );
  const mark = author.mark ?? 3;
  return (
    <svg viewBox="0 0 48 48" className={cls} aria-hidden="true">
      <circle
        cx="24"
        cy="24"
        r="24"
        fill={["#133963", "#4944ae", "#00675b", "#a63f24"][mark]}
      />
      <g
        stroke="white"
        strokeWidth="2.6"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {mark === 0 ? (
          <>
            <path d="M11 31 23 10l11 18M20 26l4-7 4 7" />
            <path d="M10 35q7-5 14-2t14-2" stroke="#61dace" />
          </>
        ) : mark === 1 ? (
          <>
            <path d="M14 35V13h13a7 7 0 0 1 0 14h-6M26 27l9 8" />
            <path d="M20 20h8" stroke="#92e7e6" />
          </>
        ) : mark === 2 ? (
          <>
            <path d="M24 36C6 23 8 12 17 14c3-6 11-6 14 0 9-2 11 9-7 22ZM17 14l7 22 7-22M24 11v24" />
          </>
        ) : (
          <>
            <path d="M10 26l14-13 14 13M16 21v9m16-9v9m-22 5q6-4 14-1t14-1" />
          </>
        )}
      </g>
    </svg>
  );
}
export function SocialFeed({
  editorial,
  lang,
  day,
  start,
  country,
  countryAt,
  posts,
  events,
  post,
  author,
  profileOf,
  origin,
  feed,
}: {
  editorial?: Editorial;
  lang: Locale;
  day: number;
  start: string;
  country: Country;
  countryAt?: (day: number) => Country;
  posts: SocialPost[];
  events: Map<number, { company: string; company_id: string }>;
  post?: string;
  author?: string;
  profileOf?: string;
  origin?: string;
  feed?: string;
}) {
  const t = (ru: string, en: string, zh: string) => ({ ru, en, zh })[lang];
  const base = "/" + lang + "/news/social";
  const root = t("Блоги и соцсети", "Blogs and social media", "博客与社交媒体");
  const leaders = leaderProfiles(editorial);
  function identity(p: SocialPost): Author {
    const idx = Math.min(2, Math.floor(((p.authorDay ?? p.day) - 1) / 4));
    const cover = covers[idx];
    const leader = leaders.find(
      (l) =>
        p.id === l.id + "-" + p.day || p.profile?.endsWith("/leaders/" + l.id),
    );
    if (leader)
      return {
        id: leader.id,
        name: registryLabel(p.by, lang),
        role:
          editorial?.Leaders?.[leader.id]?.["role_" + lang] ??
          leader.role[lang],
        bio:
          editorial?.Leaders?.[leader.id]?.["bio_" + lang] ?? leader.bio[lang],
        portrait:
          editorial?.["extra/Leaders"]?.[leader.id]?.image ??
          editorial?.Leaders?.[leader.id]?.image ??
          "/social/" + leader.id + ".webp",
        cover: leader.id === "vera-lanskaya" ? "rig" : "port",
      };
    if (!p.profile && !p.id.startsWith("local-"))
      return {
        id: p.id,
        name: registryLabel(p.by, lang),
        role: p.kind,
        bio: "",
        cover: "rig",
      };
    if (p.id.startsWith("local-"))
      return {
        id: "residents",
        name: registryLabel(p.by, lang),
        mark: 3,
        cover: "bay",
        role: t("Городское сообщество", "Local community", "城市社区"),
        bio: t(
          "Здесь жители островов делятся новостями с причалов, пишут о дорогах и задают вопросы соседям.",
          "Islanders share news from the docks, talk about getting around and ask their neighbours for help.",
          "岛民在这里分享码头见闻，讨论出行，向邻居打听消息。",
        ),
      };
    const id = p.profile!.split("/").at(-1)!;
    if (
      p.id.startsWith("company-") ||
      p.profile?.includes("/labor-market/companies/")
    ) {
      const sectors = [
        t("Морская промышленность", "Offshore industry", "海洋工业"),
        t("Портовые технологии", "Port technology", "港口技术"),
        t("Аквакультура", "Aquaculture", "水产养殖"),
      ];
      const bios = [
        t(
          "Инженеры рассказывают о работе на морских платформах и проверке оборудования.",
          "Our engineers share field notes on offshore work and equipment inspections.",
          "工程师分享海上平台的工作和设备检测见闻。",
        ),
        t(
          "Мы разрабатываем электронный реестр для порта. Здесь пишем о работе с диспетчерами и испытаниях на терминале.",
          "We build the digital port register. Follow our work with dispatchers and our trials at the terminal.",
          "我们开发港口电子登记册，在这里记录和调度员的合作以及码头试运行情况。",
        ),
        t(
          "Новости с мидийных ферм. Пишем о бухте, причалах и работе наших бригад на воде.",
          "Updates from our mussel farms, from the pier to the crews working out on the bay.",
          "贻贝养殖场动态，记录海湾、码头和水上班组的日常工作。",
        ),
      ];
      return {
        id: "company-" + id,
        name: registryLabel(p.by, lang),
        mark: idx,
        cover,
        role: sectors[idx],
        bio: bios[idx],
        directory: p.profile,
      };
    }
    const person = (countryAt?.(p.day) ?? country).people.find(
      (x) => x.uuid === id,
    )!;
    const party = person.parties.find((x) => x.is_active);
    const names: Record<string, string> = {
      Сотрудник: t(
        "Сотрудник министерства",
        "Ministry staff",
        "政府部门工作人员",
      ),
      Министр: t("Министр", "Minister", "部长"),
      "Член партии": t("Член партии", "Party member", "党员"),
      "Капитан-регент": t("Капитан-регент", "Captain Regent", "执政官"),
      "Новый Катариум": t("Новый Катариум", "New Catarium", "新卡塔里乌姆"),
      "Справедливый Катариум": t(
        "Справедливый Катариум",
        "Fair Catarium",
        "公平卡塔里乌姆",
      ),
      "Зеленый Катариум": t(
        "Зеленый Катариум",
        "Green Catarium",
        "绿色卡塔里乌姆",
      ),
      "Баланс и перспектива": t(
        "Баланс и перспектива",
        "Balance and Perspective",
        "平衡与前景",
      ),
      "Независимый Катарий": t(
        "Независимый Катарий",
        "Independent Katariy",
        "独立卡塔里",
      ),
    };
    const office =
      person.government.find((x) => x.is_active)?.position?.name ??
      person.ministries.find((x) => x.is_active)?.position?.name ??
      party?.position?.name;
    return {
      id: "person-" + id,
      name: registryLabel(p.by, lang),
      portrait: person.avatar_path ?? undefined,
      cover,
      role: t("Политик", "Politician", "政治人物"),
      bio: [office, registryLabel(party?.political_party?.name ?? "", lang)]
        .flatMap((x) => (x ? [names[x] ?? x] : []))
        .join(" · "),
      directory: p.profile,
    };
  }
  const entries = posts.map((p) => ({ p, a: identity(p) }));
  if (profileOf)
    author = entries.find((x) => x.p.id === profileOf)?.a.id ?? notFound();
  const selected = entries.filter(
    ({ p, a }) => (!post || p.id === post) && (!author || a.id === author),
  );
  if ((post || author) && !selected.length) notFound();
  const profile = author ? selected[0].a : undefined;
  const source = selected.find((x) => x.p.id === (origin ?? profileOf))?.p.id;
  const article =
    feed === "article" && selected.find(({ p }) => p.id === source)?.p.day;
  const back = article
    ? "/" + lang + "/news/" + article
    : source
      ? feed === "1"
        ? base + "#" + source
        : base + "?post=" + source
      : post
        ? base + "#" + post
        : base;
  const photoLabel: Record<string, string> = {
    rig: t("Морская платформа", "Offshore platform", "海上平台"),
    engineers: t(
      "Инженеры сверяют показания манометра",
      "Engineers checking a pressure gauge",
      "工程师核对压力表读数",
    ),
    port: t(
      "Грузовики у ворот терминала",
      "Trucks at the terminal gate",
      "码头门前的卡车",
    ),
    dispatcher: t(
      "Диспетчер порта с рацией",
      "Port dispatcher using a radio",
      "港口调度员使用对讲机",
    ),
    bay: t(
      "Ряды поплавков в бухте",
      "Rows of floats in the bay",
      "海湾中的浮球",
    ),
    mussels: t(
      "Работа на мидийной ферме",
      "Working on a mussel farm",
      "贻贝养殖场作业",
    ),
  };
  return (
    <section className="mx-auto max-w-[670px] pb-10 space-y-5">
      {profile || post ? (
        <Link
          className="inline-flex gap-2 items-center text-sm font-medium hover:underline"
          href={back}
        >
          <ArrowLeft size={16} />
          {article
            ? t("К статье", "Back to article", "返回报道")
            : source && feed !== "1"
              ? t("К публикации", "Back to post", "返回帖子")
              : root}
        </Link>
      ) : (
        <header className="flex justify-between gap-3 items-baseline">
          <h1 className="text-3xl font-bold tracking-tight">{root}</h1>
          <span className="text-sm text-muted-foreground">
            {calendarLabel(courseDate(start, day), lang)}
          </span>
        </header>
      )}
      {profile && (
        <header className="rounded-2xl border bg-card shadow-sm overflow-hidden">
          <Image
            unoptimized
            width={621}
            height={307}
            className="w-full h-40 object-cover"
            alt=""
            src={
              profileCover(editorial, profile.id) ??
              editorial?.Covers?.[profile.cover]?.image ??
              "/social/" + profile.cover + ".webp"
            }
          />
          <div className="relative px-6 pb-6 -mt-12">
            <Avatar author={profile} big />
            <h1 className="mt-3 font-semibold text-2xl">{profile.name}</h1>
            <div className="text-muted-foreground text-sm">{profile.role}</div>
            <p className="mt-3 leading-relaxed">{profile.bio}</p>
            {profile.directory && (
              <Link
                className="inline-flex items-center gap-1 text-sm font-semibold text-teal-800 dark:text-teal-300 mt-4 hover:underline"
                href={
                  profile.directory +
                  "?post=" +
                  (source ?? selected[0].p.id) +
                  "&social=1"
                }
              >
                {profile.id.startsWith("company-")
                  ? t("Карточка компании", "Company details", "公司资料")
                  : t("Карточка политика", "Political profile", "政治人物档案")}
                <ArrowUpRight size={16} />
              </Link>
            )}
          </div>
        </header>
      )}
      {selected.map(({ p, a }) => {
        const event = events.get(p.authorDay ?? p.day)!;
        const clock = p.clock!;
        const stamp = publicationTime(start, p.day, clock);
        const picture = photos[p.id];
        const photo = socialPhoto(editorial, p);
        const by = (
          <>
            <Avatar author={a} />
            <span>
              <span className="block font-semibold leading-tight group-hover:underline">
                {a.name}
              </span>
              <span className="text-sm text-muted-foreground">
                {a.role}
                {["VK", "Telegram"].includes(p.kind) && p.kind !== a.role
                  ? " · " + p.kind
                  : ""}
              </span>
            </span>
          </>
        );
        return (
          <article
            id={p.id}
            key={p.id}
            className="overflow-hidden rounded-2xl border bg-card shadow-sm scroll-mt-6"
          >
            <header className="flex items-start justify-between gap-3 px-6 py-5">
              {profile ? (
                <div className="flex gap-3 items-center">{by}</div>
              ) : (
                <Link
                  className="group inline-flex items-center gap-3"
                  href={
                    base +
                    "?author=" +
                    a.id +
                    "&origin=" +
                    p.id +
                    (post ? "" : "&feed=1")
                  }
                >
                  {by}
                </Link>
              )}
              <time
                className="mt-1 text-xs text-muted-foreground tabular-nums"
                dateTime={stamp.slice(0, 16)}
              >
                {calendarLabel(stamp, lang, true)}
              </time>
            </header>
            <PostBody
              text={p.body}
              full={!!post}
              company={event.company}
              href={
                "/" +
                lang +
                "/labor-market/companies/" +
                event.company_id +
                "?post=" +
                p.id +
                (post ? "" : "&feed=1")
              }
              locale={lang}
            />
            {photo && (
              <Image
                unoptimized
                src={photo}
                alt={photoLabel[picture] ?? ""}
                width={621}
                height={307}
                className="w-full object-cover"
              />
            )}
          </article>
        );
      })}
    </section>
  );
}
