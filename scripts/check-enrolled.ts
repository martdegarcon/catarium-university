import { registryLabel } from "../lib/registry-label";
import assert from "node:assert/strict";
import { db } from "../lib/server/db";
import { renderBulletins } from "../lib/server/bulletins";
import { storyPosts } from "../lib/server/story-posts";
import { publicComment } from "../lib/server/public-comments";
import { politicalPost } from "../lib/server/political-post";
import { headline, report } from "../lib/server/news-copy";
import { marketAt, type Offer } from "../lib/server/market";
import { economyV1 } from "../lib/server/economy";
import { legislation, decisionV1 } from "../lib/server/legislation";
import { speakers } from "../lib/server/profile-links";
import { proceedings } from "../lib/server/proceedings";
import { cabinet } from "../lib/server/personnel";
import { variantPeople } from "../lib/server/tasks";
import { freeze, resolver } from "../lib/server/mixed";
import type { Country, Person } from "../lib/server/politics-snapshot";
import { pressFor, localEdition } from "../lib/server/press";
import { pressFacts } from "../lib/server/press-facts";

// The audit never changes a group's live date. All future dates are simulated in memory.
process.env.PGOPTIONS = "-c default_transaction_read_only=on";
type Event = {
  day_number: number;
  company_id: string;
  story: number;
  tags: string[];
  labor_content: string;
  labor_title: string;
  title: string;
  content: string;
};
type Job = Offer & { title: string; location: string };
const errors = new Map<string, number>();
let spot = "";
function check(ok: unknown, key: string) {
  if (ok) return;
  if (!errors.has(key)) console.error(spot, key);
  errors.set(key, (errors.get(key) ?? 0) + 1);
}
async function audit() {
  const pool = db();
  assert.equal(
    (await pool.query("show transaction_read_only")).rows[0]
      .transaction_read_only,
    "on",
  );
  const assignments = (
    await pool.query<{
      variant_no: number;
      term: string;
      changes: Person[];
      news_day: number;
      personnel_version: number;
    }>(
      "select a.variant_no,a.term,a.changes,g.news_day,g.personnel_version from study_assignments a join study_groups g on g.id=a.group_id order by a.term,a.variant_no",
    )
  ).rows;
  assert(assignments.length, "No enrollments");
  const sources = await Promise.all(
    ["ru", "en", "zh"].map(async (lang) => {
      const frozen = await freeze(
        lang === "ru" ? ["coverage", "storyLinks", "news"] : ["storyLinks"],
        180,
        lang,
      );
      const events = (
        await pool.query<Event>(
          "select id as day_number,company_id,story,tags,title,content,labor_title,labor_content from campus.editions where language=$1 order by id",
          [lang],
        )
      ).rows;
      const jobs = (
        await pool.query<Job>(
          "select id,company_id,opens,closes,employment_type,salary_min::float8,salary_max::float8,coalesce(to_jsonb(v)->>('title_'||$1::text),title) as title,coalesce(to_jsonb(v)->>('location_'||$1::text),location) as location from campus.vacancies v order by id",
          [lang],
        )
      ).rows;
      assert.equal(events.length, 180);
      // Compare the export to the published edition, including the reader's copy edits.
      for (const event of events) {
        event.title = headline(event.day_number, lang);
        event.content = report(event.day_number, lang, event.content);
      }
      return { lang, frozen, events, jobs };
    }),
  );
  const snapshots = new Map(
    (
      await pool.query<{ id: string; snapshot: Country }>(
        "select id,snapshot from study_terms where exists(select 1 from study_assignments a where a.term=study_terms.id)",
      )
    ).rows.map((t) => [t.id, t.snapshot]),
  );
  let openings = 0,
    rotations = 0,
    votes = 0,
    days = 0;
  const live = new Map<number, Awaited<ReturnType<typeof freeze>>>();
  for (const a of assignments) {
    const original = snapshots.get(a.term)!;
    const base = variantPeople(original, a.changes);
    const variant = a.variant_no;
    const at = (worldDay: number) =>
      cabinet(base, { worldDay, personnelVersion: a.personnel_version });
    const final = at(180),
      now = at(a.news_day);
    const country = { ...original, people: final.people };
    const dated = new Map([
      [1, { ...original, people: base }],
      ...final.history.map(
        (h) => [h.day, { ...original, people: at(h.day).people }] as const,
      ),
    ] as const);
    const roster = new Map(country.people.map((p) => [p.uuid, p]));
    assert.equal(roster.size, 361);
    for (const h of final.history) {
      const head = (day: number) =>
        at(day)
          .people.filter((p) =>
            p.ministries.some(
              (m) =>
                m.is_active &&
                m.ministry_uuid === h.ministryId &&
                m.position?.name === "Министр",
            ),
          )
          .map((p) => p.uuid);
      assert.deepEqual(head(h.day - 1), [h.outgoing.uuid]);
      assert.deepEqual(head(h.day), [h.incoming.uuid]);
      rotations++;
    }
    const current =
      live.get(a.news_day) ??
      (await freeze(["vacancies", "coverage", "storyLinks"], a.news_day));
    live.set(a.news_day, current);
    const today = resolver(original, now.people, current, now.history, variant);
    const full = resolver(
      original,
      final.people,
      sources[0].frozen,
      final.history,
      variant,
    );
    const links = full("storyLinks"),
      archive = full("coverage");
    assert.equal(links.length, 45);
    assert.equal(today("storyLinks").length, Math.floor((a.news_day + 1) / 4));
    spot = "variant " + variant + " current " + a.news_day;
    const published = today("coverage");
    assert.equal(published.length, 5 * a.news_day);
    const byId = new Map(archive.map((r) => [r["ID новости"], r]));
    assert.equal(archive.length, 900);
    assert.equal(byId.size, 900);
    for (const r of published) {
      assert(!("Издание" in r) && !("Специализация" in r));
      const corresponding = byId.get(r["ID новости"]);
      check(
        r.Текст === corresponding?.Текст &&
          r.Заголовок === corresponding?.Заголовок,
        "archive changed",
      );
    }
    for (const { lang, frozen, events, jobs } of sources) {
      const rules = frozen.economyV1!.rules,
        rows = frozen.research!.publications;
      const issues = structuredClone(events);
      const messages = renderBulletins(
        { country, variant },
        lang,
        issues,
        180,
        rows,
        jobs,
        rules,
      );
      const visible = structuredClone(events.slice(0, a.news_day));
      const seen = renderBulletins(
        { country: { ...country, people: now.people }, variant },
        lang,
        visible,
        a.news_day,
        rows.filter((r) => r.day <= a.news_day),
        jobs.filter((j) => j.opens <= a.news_day),
        rules.filter((r) => 4 * r.story + 3 <= a.news_day),
      );
      const statements = speakers(country, rows, variant);
      const records = proceedings(statements, lang);
      const details = pressFacts(country, variant, frozen, lang);
      assert.equal(records.length, 45);
      assert.equal(statements.length, 90);
      for (const rec of records) {
        spot = lang + " v" + variant + " story " + rec.story;
        const locale = lang === "zh" ? "zh" : lang === "en" ? "en" : "ru";
        const index = locale === "ru" ? 0 : locale === "en" ? 1 : 2;
        const opening = rec.story * 4 - 3;
        const voice = publicComment(opening, locale, variant)!;
        const copy = storyPosts[rec.story];
        check(
          Boolean(copy.company[index] && copy.residents[index]),
          "missing social copy",
        );
        check(
          voice.post !== voice.quote &&
            copy.posts.some((v) => v[index] === voice.post),
          "leader publication",
        );
        if (rec.story > 1) {
          check(
            copy.posts.every((v) => v[index].includes(rec.company)),
            "leader company",
          );
          for (const r of statements.filter((r) => r.story === rec.story)) {
            check(
              politicalPost(r, locale).includes(rec.company),
              "response company",
            );
          }
        }
        const reference = links[rec.story - 1];
        for (const [i, s] of [rec.motion, rec.closing!.reply].entries()) {
          const person = roster.get(s.person!.uuid);
          check(
            person?.name === s.person!.name &&
              person.parties.some(
                (m) =>
                  m.is_active &&
                  m.political_party_uuid === s.partyId &&
                  m.political_party?.name === s.party,
              ),
            "speaker affiliation",
          );
          check(
            s.person?.uuid ===
              reference[i ? "ID второго участника" : "ID политика"],
            "speaker identity",
          );
          const text = messages.get(s.day)!.text;
          check(
            text.includes(s.statement) &&
              text.includes(registryLabel(s.person!.name, lang)) &&
              text.includes(registryLabel(s.party, lang)),
            "statement",
          );
          check(
            issues[s.day - 1].company_id === rec.companyId &&
              issues[s.day - 1].tags[0] === rec.company,
            "company in protocol",
          );
        }
        const voteDay = rec.story * 4 + 2;
        if (voteDay <= 180 && rec.bill) {
          const law = legislation(rec, voteDay, variant, country, lang)!;
          check(
            !law.active &&
              law.ballots.length === 5 &&
              messages.get(voteDay)!.text.includes(law.status),
            "vote timing",
          );
          for (const b of law.ballots)
            check(
              roster
                .get(b.id)
                ?.parties.some(
                  (m) => m.is_active && m.political_party?.name === b.party,
                ),
              "ballot party",
            );
          if (lang === "ru") votes++;
        }
      }
      for (const p of pressFor(lang)) {
        spot = lang + " v" + variant + " article " + p.id;
        const post = localEdition(p, variant, details);
        if (lang === "ru")
          check(post.content === byId.get(p.id)?.Текст, "supplement export");
        if (!p.company) continue;
        const issue = issues[p.day_number - 1];
        check(
          issue.tags[0] === p.company &&
            (post.title + " " + post.content).includes(
              lang === "ru" && p.company === "АВЕНТА" ? "АВЕНТ" : p.company,
            ),
          "supplement employer",
        );
        if (p.id <= 1040) continue;
        const r = links[issue.story - 1];
        check(!/\d+–\d+ KAT/.test(post.content), "student pay disclosure");
        if (p.day_number % 4 === 2) {
          const offer = jobs.find((j) => j.id === r["ID вакансии"])!;
          check(
            post.content.includes(offer.title.split(" · ")[0]),
            "supplement occupation",
          );
        } else {
          const reply = statements.find((s) => s.day === p.day_number)!;
          check(
            post.content.includes(reply.statement) &&
              post.content.includes(registryLabel(reply.speaker!.name, lang)) &&
              !post.content.includes(registryLabel(String(r.Инициатор), lang)),
            "supplement reply",
          );
        }
      }
      for (const event of issues) {
        const day = event.day_number;
        spot = lang + " v" + variant + " day " + day;
        const text = messages.get(day)!.text;
        const asOf = structuredClone(events[day - 1]);
        const dateCountry = dated.get(
          final.history.filter((h) => h.day <= day).at(-1)?.day ?? 1,
        )!;
        const single = renderBulletins(
          { country: dateCountry, variant },
          lang,
          [asOf],
          day,
          rows.filter((r) => r.day <= day),
          jobs.filter((j) => j.opens <= day),
          rules.filter((r) => 4 * r.story + 3 <= day),
        ).get(day)!;
        check(
          single.text === text && asOf.content === event.content,
          "later events changed article",
        );

        if (day <= a.news_day)
          check(
            seen.get(day)!.text === text &&
              event.content === visible[day - 1].content,
            "dated feed",
          );
        const active = jobs.filter((j) => j.opens <= day && day <= j.closes);
        const effects = economyV1(rules, day, variant, lang);
        const extra = effects.filter((e) => e.state === "open");
        const market = [...active, ...extra.map((e) => e.job)];
        const count = market.filter(
          (j) => j.company_id === event.company_id,
        ).length;
        for (const link of single.links) {
          if (link.path.startsWith("labor-market/vacancies/"))
            check(
              market.some((j) => link.path.endsWith("/" + j.id)),
              "expired vacancy link",
            );
        }
        const speech = statements.find((s) => s.day === day);
        if (speech)
          check(
            event.content.includes(registryLabel(speech.speaker!.name, lang)) &&
              event.content.includes(speech.statement) &&
              event.content.includes(registryLabel(speech.party, lang)),
            "political statement",
          );
        check(!/\d+–\d+ KAT/.test(event.content), "pay disclosure");
        const numbers = (s: string) => s.match(/\d+/g)?.map(Number) ?? [];
        check(numbers(event.labor_content)[0] === count, "labor report count");
        const project = records.find((x) => x.story === event.story)!;
        check(
          event.labor_title.includes(project.project) &&
            event.labor_title.includes(project.company),
          "report project",
        );
        if (lang === "ru") {
          days++;
          const row = byId.get(day)!;
          check(
            row.Текст === event.content && row.Заголовок === event.title,
            "article export",
          );
          if (day === a.news_day) {
            const adjusted = [
              ...active.map(marketAt(day, variant, rules)),
              ...extra.map((e) => e.job),
            ];
            const data = today("vacancies");
            const summary = (values: unknown[]) => JSON.stringify(values);
            assert.deepEqual(
              data
                .map((j) =>
                  summary([
                    j.Вакансия,
                    j.Город,
                    j.Занятость,
                    j["Зарплата от"],
                    j["Зарплата до"],
                  ]),
                )
                .sort(),
              adjusted
                .map((j) =>
                  summary([
                    j.title,
                    j.location,
                    j.employment_type,
                    j.salary_min,
                    j.salary_max,
                  ]),
                )
                .sort(),
            );
          }
        }
        const r = links[event.story - 1],
          opens = event.story * 4 - 2;
        const id = r["ID вакансии"];
        const offer = jobs.find((j) => j.id === id)!;
        check(
          offer.title.includes(project.project) &&
            offer.location === event.tags[1],
          "vacancy project and location",
        );
        check(
          offer.company_id === event.company_id &&
            offer.opens === opens &&
            offer.closes === opens + 1,
          "project dates",
        );
        check(
          active.includes(offer) === (day === opens || day === opens + 1),
          "availability",
        );
        if (day === opens)
          check(
            event.content.includes(offer.title.split(" · ")[0]) &&
              event.content.includes(String(offer.closes)),
            "vacancy in feed",
          );
        if (day >= opens) {
          const pay = marketAt(Math.min(day, opens + 1), variant, rules)(offer);
          check(
            pay.salary_min === r["Зарплата от"] &&
              pay.salary_max === r["Зарплата до"],
            "historical pay",
          );
          check(
            single.links.some(
              (l) => l.path === "labor-market/vacancies/" + id,
            ) ===
              day <= offer.closes,
            "vacancy link timing",
          );
          check(
            text.includes(
              offer.title +
                " · " +
                pay.salary_min +
                "–" +
                pay.salary_max +
                " KAT",
            ),
            "headline job",
          );
        } else check(!text.includes(offer.title), "early job");
        for (const rule of rules) {
          const expected =
            day >= rule.story * 4 + 3 &&
            day <= rule.story * 4 + 5 &&
            !!decisionV1(rule.story, day, variant)?.rate;
          check(
            extra.some((e) => e.story === rule.story) === expected,
            "law vacancy window",
          );
        }
        for (const e of extra)
          if (e.job.opens === day) {
            check(
              text.includes(e.job.title) &&
                text.includes(
                  e.job.salary_min + "–" + e.job.salary_max + " KAT",
                ),
              "law job in news",
            );
            if (lang === "ru") openings++;
          }
        check(event.title.length > 0, "missing article");
      }
    }
  }
  console.log({
    enrolled: assignments.length,
    days,
    rotations,
    votes,
    openings,
    errors: Object.fromEntries(errors),
  });
  if (errors.size) process.exitCode = 1;
}
audit().finally(() => db().end());
