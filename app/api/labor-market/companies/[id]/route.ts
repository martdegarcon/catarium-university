import { aventaId } from "@/lib/server/aventa";

import { endpoint } from "@/lib/server/api";
import { labor } from "@/lib/server/labor";
export const GET = endpoint(async ({ userId, lang, id }) => {
  const market = await labor(userId, lang);
  const company = market.companies.get(id);
  return (
    company && {
      company,
      documents: id === aventaId && market.archive,
      vacancies: await market.vacancies(undefined, id),
    }
  );
}, "uuid");
