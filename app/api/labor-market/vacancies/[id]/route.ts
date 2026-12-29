import { studyContext } from "@/lib/server/study";
import { readingCourse } from "@/lib/server/release-data";
import { endpoint } from "@/lib/server/api";
import { vacancies } from "@/lib/server/labor";
export const GET = endpoint(async ({ userId, lang, id }) => {
  const [vacancy] = await vacancies(userId, lang, id);
  if (!vacancy) return null;
  const { active } = await studyContext(userId);
  const course = await readingCourse(active?.group_id, active?.news_day ?? 1);
  const image = course.editorial?.Jobs?.[id]?.image;
  return { vacancy: image ? { ...vacancy, image } : vacancy };
}, "uuid");
