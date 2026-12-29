import { extraArticles } from "@/lib/server/catalog-articles";
import { dateArticle, mainHour } from "@/lib/course-calendar";
import { authoredRuns } from "@/lib/server/scenario-runtime";
import { crises } from "@/lib/server/crisis";
import { headline, report } from "@/lib/server/news-copy";
import { readerArticle } from "@/lib/server/editorial";
import { publishedExtras } from "@/lib/server/world";
import { pressFor } from "@/lib/server/press";
import { bulletins } from "@/lib/server/bulletins";
import {
  courseRows,
  frozenSources,
  readingCourse,
} from "@/lib/server/release-data";
import { endpoint } from "@/lib/server/api";
import { studyContext } from "@/lib/server/study";
import { feedFor } from "@/lib/server/group-news";
import { importedArticles } from "@/lib/news-import";
function size(value: string | null, fallback: number, max = 12000) {
  return value && /^\d+$/.test(value) ? Math.min(max, Number(value)) : fallback;
}
export function feed(
  mode: "initial" | "archive" | "update" | "current-day" | "all",
) {
  return endpoint(async ({ userId, lang, params }) => {
    const { active } = await studyContext(userId, true, "media");
    const plan = await feedFor(active?.group_id);
    const own = plan?.source === "own";
    const featured = active?.groupDay ?? active?.news_day ?? 1;
    const currentDay = own ? featured : (active?.news_day ?? 1);
    const periods = await crises(active?.group_id, currentDay);
    if (mode === "current-day")
      return {
        currentDay,
        groupDay: own ? undefined : active?.groupDay,
        publication: plan?.revision ?? 0,
        revision:
          periods.length +
          (await authoredRuns(active?.group_id, currentDay)).length,
      };
    const offset =
      mode === "archive"
        ? size(params.get("offset"), 0, Number.MAX_SAFE_INTEGER)
        : 0;
    const limit = size(
      params.get(mode === "initial" ? "archiveLimit" : "limit"),
      10,
    );
    const course = await readingCourse(
      active?.group_id,
      currentDay,
      userId,
      "media",
    );
    const appended = own
      ? []
      : extraArticles(
          course,
          "News",
          lang,
          currentDay,
          active?.calendarStart ?? active?.aventaStart,
        );
    // Paginate after merging scheduled and additional articles.
    const hour = mainHour;
    // Limits and offsets count articles, not calendar days.
    if (plan)
      appended.push(
        ...importedArticles(plan, featured, active.variant_no).map((p) => ({
          ...p,
          image_url: null,
        })),
      );
    const extra = own
      ? []
      : pressFor(lang, periods, (await frozenSources())?.press).filter(
          (p) => p.language === lang && p.day_number <= currentDay,
        );
    const archive = Array.from({ length: own ? 0 : currentDay }, (_, i) => ({
      id: i + 1,
      day_number: i + 1,
      hour: hour(i + 1),
    })).filter((a) => a.id !== featured);
    for (const p of [...extra, ...appended])
      if (p.day_number !== featured)
        archive.push({
          id: p.id,
          day_number: p.day_number,
          hour: new Date(p.published_at).getUTCHours(),
        });
    archive.sort((a, b) => b.day_number - a.day_number || b.hour - a.hour);
    const page =
      mode === "all"
        ? archive
        : mode === "update"
          ? []
          : archive.slice(offset, offset + limit);
    const ids = new Set(page.map((n) => n.id));
    if (mode !== "archive") {
      if (!own) ids.add(featured);
      for (const p of [...extra, ...appended])
        if (p.day_number === featured) ids.add(p.id);
    }
    const news = own
      ? []
      : await courseRows(
          `select company_id,id,language,title,content,author,category,reading_time,image_url,published_at::text,
 case when id=$1 then 'hot' else 'archive' end as status,id as day_number,id as sorted_order,id=$1 as is_hot
 from campus.editions where language=$2 and id=any($3::int[])`,
          [featured, lang, [...ids]],
        );

    for (const article of news) {
      article.image_url =
        course.editorial?.News?.[article.id]?.image ?? article.image_url;
      article.title = headline(article.id, lang, course);
      article.content = report(article.id, lang, article.content, course);
    }
    await bulletins(userId, lang, news, currentDay);
    const additions = own
      ? []
      : await publishedExtras(
          userId,
          extra.filter((p) => ids.has(p.id)),
          active?.variant_no ?? 0,
          periods,
        );
    const items = [
      ...news,
      ...[...additions, ...appended.filter((p) => ids.has(p.id))].map((p) => ({
        ...p,
        status: p.day_number === featured ? "hot" : "archive",
        is_hot: p.day_number === featured,
        sorted_order: p.day_number,
      })),
    ];
    function order(item: {
      id: number;
      day_number: number;
      published_at: string;
    }) {
      return (
        24 * item.day_number +
        (item.id <= 180
          ? hour(item.id)
          : new Date(item.published_at).getUTCHours())
      );
    }
    items.sort((a, b) => (mode === "all" ? 1 : -1) * (order(a) - order(b)));
    return {
      currentDay,
      groupDay: own ? undefined : active?.groupDay,
      customOnly: own,
      news: items.map((item) =>
        readerArticle(
          item.id > 180
            ? item
            : dateArticle(
                item,
                active?.calendarStart ??
                  (item.day_number <= 4 ? active?.aventaStart : undefined),
                lang,
              ),
        ),
      ),
      totalArchive: archive.length,
      loadedArchive: page.length,
    };
  });
}
