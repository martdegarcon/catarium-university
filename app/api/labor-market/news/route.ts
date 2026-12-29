import { extraArticles } from "@/lib/server/catalog-articles";
import { dateArticle } from "@/lib/course-calendar";
import { crises, laborCopy } from "@/lib/server/crisis";
import { readerArticle } from "@/lib/server/editorial";
import { endpoint, rows } from "@/lib/server/api";
import { readingCourse } from "@/lib/server/release-data";
import { marketBulletin } from "@/lib/server/course-delivery";
import { studyContext } from "@/lib/server/study";
export const GET = endpoint(async ({ lang, userId }) => {
  const { active } = await studyContext(userId, true, "media");
  const currentDay = active?.news_day ?? 1;
  const periods = await crises(active?.group_id, currentDay);
  const course = await readingCourse(
    active?.group_id,
    currentDay,
    userId,
    "media",
  );
  const news = await rows(
    "select company_id,labor_id as id,language,labor_title as title,labor_content as content,author,category,reading_time,image_url,published_at::text,id as day_number from campus.news where language=$1 and id<=$2 order by day_number desc",
    [lang, currentDay],
  );

  return {
    currentDay,
    news: [
      ...news.map((n) =>
        readerArticle(
          dateArticle(
            {
              ...(n as {
                id: number;
                day_number: number;
                published_at: string;
                title: string;
                content: string;
              }),

              image_url:
                course.editorial?.LaborNews?.[n.day_number]?.image ??
                n.image_url,
              content: laborCopy(n.day_number, lang, n.content, periods),
              ...marketBulletin(course, n.day_number, lang),
            },
            active?.calendarStart ??
              (n.day_number <= 4 ? active?.aventaStart : undefined),
            lang,
            true,
          ),
        ),
      ),
      ...extraArticles(
        course,
        "LaborNews",
        lang,
        currentDay,
        active?.calendarStart ?? active?.aventaStart,
      ),
    ].sort(
      (a, b) =>
        b.day_number - a.day_number ||
        b.published_at.localeCompare(a.published_at),
    ),
  };
});
