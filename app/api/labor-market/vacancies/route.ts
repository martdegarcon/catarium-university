import { endpoint } from "@/lib/server/api";
import { labor } from "@/lib/server/labor";
export const GET = endpoint(async ({ userId, lang }) => {
  const market = await labor(userId, lang);
  return { archive: market.archive, vacancies: await market.vacancies() };
});
