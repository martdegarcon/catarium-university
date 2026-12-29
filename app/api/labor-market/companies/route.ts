import { endpoint } from "@/lib/server/api";
import { labor } from "@/lib/server/labor";
export const GET = endpoint(async ({ userId, lang }) => ({
  companies: [...(await labor(userId, lang)).companies.values()],
}));
