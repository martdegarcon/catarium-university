import { registryLabel } from "@/lib/registry-label";
import type { Country } from "./politics-snapshot";
import type { Datasets } from "./mixed";
import { featuredJob } from "./story-links";
import { speakers } from "./profile-links";
import { uuid } from "./world-id.mjs";

// Both the live news reader and frozen coursework resolve the same dated facts.
// Only use facts that were public at the time of each article.
export function pressFacts(
  country: Country,
  variant: number,
  data: Datasets,
  lang = "ru",
  legacy = false,
) {
  const jobs = data.storiesV1?.jobs ?? [];
  const statements = new Map(
    speakers(country, data.research?.publications ?? [], variant).map((s) => [
      s.day,
      s,
    ]),
  );
  return (day: number) => {
    const story = Math.ceil(day / 4);
    const company = uuid("company" + ((story - 1) % 25));
    if (day % 4 === 2) {
      const job = featuredJob(jobs, company, day, variant, []);
      if (!job || job.opens !== day || job.closes !== day + 1)
        throw Error("No matching project offer on day " + day);
      const title = job.title.split(" · ")[0];
      if (!legacy) {
        if (lang === "zh") return "本次招聘包括“" + title + "”岗位。";
        if (lang === "en")
          return "Among the positions advertised is “" + title + "”.";
        return "Среди объявлений есть позиция «" + title + "».";
      }
      const pay = job.salary_min + "–" + job.salary_max + " KAT";
      if (lang === "zh") return "招聘岗位　" + title + " · " + pay;
      if (lang === "en") return "Vacancy · " + title + " — " + pay;
      return "Вакансия · " + title + " — " + pay;
    }
    const motion = statements.get(day - 1),
      reply = statements.get(day);
    if (
      !motion?.speaker ||
      !reply?.speaker ||
      motion.company_id !== company ||
      reply.company_id !== company ||
      motion.story !== story ||
      reply.story !== story
    )
      throw Error("Incomplete discussion on day " + day);
    if (!legacy) {
      const person = registryLabel(reply.speaker.name, lang);
      if (lang === "zh") return person + "：“" + reply.statement + "”";
      if (lang === "en") return person + " — “" + reply.statement + "”";
      return person + " — «" + reply.statement + "»";
    }
    return [motion, reply]
      .map((row) => {
        const who = registryLabel(row.speaker!.name, lang);
        if (lang === "zh")
          return (
            who +
            "（" +
            registryLabel(row.party, lang) +
            "）“" +
            row.statement +
            "”"
          );
        if (lang === "en")
          return (
            who +
            " (" +
            registryLabel(row.party, lang) +
            ") — “" +
            row.statement +
            "”"
          );
        return (
          who +
          " («" +
          registryLabel(row.party, lang) +
          "») — «" +
          row.statement +
          "»"
        );
      })
      .join("\n\n");
  };
}
