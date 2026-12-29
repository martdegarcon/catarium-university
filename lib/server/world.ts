import { extras } from "./catalog-runtime";
import { feedFor } from "./group-news";
import { firstImportId, importedArticles } from "../news-import";
import { extraArticles } from "./catalog-articles";
import { marketBulletin } from "./course-delivery";
import { authoredRuns } from "./scenario-runtime";
import { announcement } from "./scenario-rules";
import { frozenSources, readingCourse } from "./release-data";
import { dateArticle } from "@/lib/course-calendar";
import { crises, laborCopy, type Crisis } from "@/lib/server/crisis";
import { headline, report } from "@/lib/server/news-copy";
import { publicComment, moreComments } from "./public-comments";
import { readerArticle } from "./editorial";
import { freeze } from "./mixed";
import { pressFacts } from "./press-facts";
import { pressFor, type press, editionExtra } from "./press";
import { studyContext } from "./study";
import { politicalState } from "./politics";
import { bulletins } from "./bulletins";
import { endpoint, rows } from "./api";

export async function worldDay(userId: string): Promise<number> {
  return (await studyContext(userId)).active?.news_day ?? 1;
}

export async function publishedExtras(
  userId: string,
  posts: typeof press,
  variant: number,
  periods: Crisis[],
) {
  const last = Math.max(
    0,
    ...posts.filter((p) => p.id > 1040 && p.company).map((p) => p.day_number),
  );
  const { active } = await studyContext(userId, true, "media");
  const edition = await readingCourse(
    active?.group_id,
    active?.news_day ?? 1,
    userId,
    "media",
  );
  const authored = await authoredRuns(active?.group_id, active?.news_day ?? 1);
  function articleFor(
    p: (typeof press)[number],
    details?: (day: number) => string,
  ) {
    const custom = announcement(
      authored,
      p.day_number,
      p.id,
      variant,
      p.language,
    );
    const dated = dateArticle(
      custom ? p : editionExtra(p, variant, edition, periods, details),
      active?.calendarStart ??
        (p.day_number <= 4 ? active?.aventaStart : undefined),
      p.language,
    );
    // Only the built-in copy contains study-day placeholders. Keep authored prose verbatim.
    const picture = edition.editorial?.News?.[p.id]?.image;
    const meta = edition.editorial?.Press?.[p.id];
    const lang = p.language;
    if (!custom && meta) {
      dated.author = meta["author_" + lang] ?? dated.author;
      dated.category = meta["category_" + lang] ?? dated.category;
      dated.tags = meta["tags_" + lang]?.split("\n") ?? dated.tags;
      dated.reading_time = meta["reading_time_" + lang] ?? dated.reading_time;
    }
    const result = custom
      ? { ...dated, title: custom.title, content: custom.body }
      : dated;
    return picture ? { ...result, image_url: picture } : result;
  }
  if (!last) return posts.map((p) => articleFor(p));
  const state = await politicalState(userId, last, "media");
  if (!state || state.variant !== variant) throw Error("Semester changed");
  const lang = posts[0].language;
  const details = pressFacts(
    state.country,
    variant,
    await freeze(["storyLinks"], last, lang, active?.group_id),
    lang,
  );
  return posts.map((p) => articleFor(p, details));
}

export function article(labor = false) {
  return endpoint(
    async ({ userId, id, lang }) => {
      const { active, role } = await studyContext(userId, true, "media");
      const day = active?.news_day ?? 1;
      if (!labor) {
        const plan = await feedFor(active?.group_id);
        if (Number(id) >= firstImportId) {
          if (!active || !plan) return null;
          const open = active.groupDay ?? day;
          const item = importedArticles(plan, open, active.variant_no).find(
            (r) => String(r.id) === id,
          );
          return item ? { ...item, currentDay: open } : null;
        }
        if (plan?.source === "own") return null;
      }
      const course = await readingCourse(
        active?.group_id,
        day,
        userId,
        "media",
      );
      if (labor || Number(id) >= 1000000) {
        const extra = extraArticles(
          course,
          labor ? "LaborNews" : "News",
          lang,
          day,
          active?.calendarStart ?? active?.aventaStart,
        ).find((v) => String(v.id) === id);
        if (extra) {
          const item = { ...extra, currentDay: active?.groupDay ?? day };
          if (role !== "teacher" || labor) return item;
          const event = extras(course.editorial, "Events").find(
            (r) => r.id === id && r.language === lang,
          );
          const tags =
            event?.tags ??
            extras(course.editorial, "Press").find((r) => r.id === id)?.[
              "tags_" + lang
            ];
          return {
            ...item,
            tags: tags?.split("\n").filter(Boolean),
            editorialSources: extras(course.editorial, "Coverage")
              .filter((r) => r.event_id === id && r.language === lang)
              .sort((a, b) => +a.desk - +b.desk),
          };
        }
        if (!labor) return null;
      }
      if (!labor && Number(id) > 180) {
        const periods = await crises(active?.group_id, day);
        const post = pressFor(
          lang,
          periods,
          (await frozenSources())?.press,
        ).find(
          (p) =>
            p.language === lang && p.id === Number(id) && p.day_number <= day,
        );
        if (!post) return null;
        const [edition] = await publishedExtras(
          userId,
          [post],
          active?.variant_no ?? 0,
          periods,
        );
        return {
          ...(role === "teacher" ? edition : readerArticle(edition)),
          currentDay: active?.groupDay ?? day,
        };
      }
      const [item] = await rows(
        `select id,story,language,tags,category,image_url,reading_time,published_at::text as publication,company_id,ministry_name,labor_id,labor_title,labor_content,labor_author,title,content,author,evidence,question from campus.editions where ${labor ? "labor_id" : "id"}=$1 and language=$2 and id<=$3`,
        [id, lang, day],
      );
      if (!item) return null;
      if (labor)
        item.labor_content = laborCopy(
          item.id,
          lang,
          item.labor_content,
          await crises(active?.group_id, day),
        );
      const picture =
        course.editorial?.[labor ? "LaborNews" : "News"]?.[item.id]?.image;
      if (picture !== undefined) item.image_url = picture;
      const edited = marketBulletin(course, item.id, lang);
      if (edited) {
        item.labor_title = edited.title;
        item.labor_content = edited.content;
      }
      const state = await politicalState(userId, item.id, "media");
      const country = state?.country;
      const teacher = state?.role === "teacher";
      const ministry = country?.ministries.find(
        (m) => m.name === item.ministry_name,
      );
      if (!labor) {
        item.title = headline(item.id, lang, course);
        item.content = report(item.id, lang, item.content, course);
      }
      const event = {
        day_number: item.id,
        company_id: item.company_id,
        content: item.content,
      };
      const bulletin = (
        await bulletins(userId, lang, [event], day, teacher, state)
      ).get(item.id);
      item.content = event.content;
      if (!labor) {
        const companyName = item.tags?.[0];
        if (
          companyName &&
          item.company_id &&
          item.content.includes(companyName)
        )
          item.mention = { name: companyName, id: item.company_id };
        const comments = moreComments(+item.id, lang, course.editorial);
        if (comments.length) item.comments = comments;
        const voice = publicComment(
          Number(item.id),
          lang,
          state?.variant ?? 0,
          course,
        );
        if (voice) {
          const { expert, comment, leader, name, quote } = voice;
          item.voices = { expert, comment, leader, name, quote };
        }
      }
      const start =
        active?.calendarStart ??
        (item.id <= 4 ? active?.aventaStart : undefined);
      if (start) {
        const dated = dateArticle(
          {
            id: item.id,
            day_number: item.id,
            published_at: item.publication,
            title: labor ? item.labor_title : item.title,
            content: labor ? item.labor_content : item.content,
          },
          start,
          lang,
          labor,
        );
        item.publication = dated.published_at;
        if (labor) {
          item.labor_title = dated.title;
          item.labor_content = dated.content;
        } else item.content = dated.content;
      }
      if (!teacher) {
        const article = readerArticle({
          ...item,
          published_at: item.publication,
          currentDay: active?.groupDay ?? day,
          day_number: item.id,
        });
        if (!labor) return article;
        return {
          ...article,

          id: item.labor_id,
          title: item.labor_title,
          author: item.labor_author,

          content: item.labor_content,
        };
      }
      const related = await rows(
        "select id,title from campus.editions where story=$1 and language=$2 and id<=$3 and id<>$4 order by id",
        [item.story, lang, day, labor ? 0 : item.id],
      );
      return {
        ...item,
        currentDay: active?.groupDay ?? day,
        bulletin: bulletin?.text,
        published_at: item.publication,
        day_number: item.id,
        ...(labor
          ? {
              id: item.labor_id,
              title: item.labor_title,
              author: item.labor_author,

              content: item.labor_content,
            }
          : {}),
        links: [
          {
            path: "labor-market/companies/" + item.company_id,
            label: item.tags[0],
          },
          ...(ministry
            ? [
                {
                  path: "politics/ministries/" + ministry.uuid,
                  label: ministry.name,
                },
              ]
            : []),
          ...(bulletin?.links ?? []),
          ...(!labor
            ? [
                {
                  path: "labor-market/news/" + item.labor_id,
                  label: item.labor_title,
                },
              ]
            : []),
          ...related
            .filter(
              (r) => !bulletin?.links.some((l) => l.path === "news/" + r.id),
            )
            .map((r) => ({
              path: "news/" + r.id,
              label: headline(r.id, lang, course),
            })),
        ],
      };
    },
    labor ? "uuid" : "number",
  );
}
