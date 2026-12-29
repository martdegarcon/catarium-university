import { useState } from "react";
import { Check, FileText, ListChecks, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDictionary } from "@/hooks/use-dictionary";
import type { CatalogSpec as Spec } from "@/lib/homework-catalog";

function title(t: Spec) {
  return t.intro === 3 ? "Возраст и второе высшее" : t.title || "Без названия";
}

export function AssignmentBank({
  bank,
  selected,
  onChoose,
  onCreate,
  busy,
  creating,
}: {
  bank: Spec[];
  selected?: Spec;
  onChoose: (item: Spec) => void;
  onCreate: () => void;
  busy: boolean;
  creating: boolean;
}) {
  const { locale } = useDictionary();
  const tr = (ru: string, en: string, zh: string) =>
    locale === "zh" ? zh : locale === "en" ? en : ru;
  const [query, search] = useState("");
  const [registry, setRegistry] = useState(!!selected?.intro);
  const topics = bank
    .filter((t) => !t.intro)
    .sort((a, b) => Number(!!b.source) - Number(!!a.source));
  const intro = bank
    .filter((t) => t.intro)
    .filter((t, i, a) => a.findIndex((o) => o.intro === t.intro) === i);
  const items = registry ? intro : topics;
  const format = (t: Spec) =>
    t.submissionMode === "single_pdf"
      ? tr("Один PDF", "One PDF", "一份 PDF")
      : tr("Поля ответа", "Answer fields", "填写答案");
  const matches = items
    .map((t, i) => ({ t, i }))
    .filter(({ t }) =>
      (title(t) + " " + format(t))
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    );
  function changeTab(next: boolean) {
    const first = (next ? intro : topics)[0];
    if (!first || (next === registry && selected)) return;
    setRegistry(next);
    search("");
    onChoose(first);
  }

  return (
    <nav
      className="flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-card @2xl:sticky @2xl:top-4 @2xl:max-h-[max(26rem,calc(100dvh-2rem))]"
      aria-label="Банк заданий"
    >
      <div className="space-y-3 border-b p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Банк заданий</h2>
          <Button
            size="sm"
            variant={creating ? "secondary" : "outline"}
            aria-label="Создать задание"
            disabled={busy || creating}
            onClick={onCreate}
          >
            <Plus />
            Создать
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted/70 p-1">
          {[false, true].map((tab) => (
            <button
              key={String(tab)}
              type="button"
              aria-pressed={tab === registry}
              aria-label={
                tab
                  ? tr(
                      "9 задач по реестру",
                      "9 registry exercises",
                      "9 道名册练习",
                    )
                  : tr(
                      "По темам и свои задания",
                      "Topics and my assignments",
                      "主题与自建作业",
                    )
              }
              className="flex min-h-8 items-center justify-center gap-1.5 rounded-md px-1 text-sm font-medium text-muted-foreground hover:text-foreground aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-sm"
              disabled={!(tab ? intro : topics).length}
              onClick={() => changeTab(tab)}
            >
              {tab
                ? tr("По реестру", "Registry", "名册")
                : tr("По темам", "Topics", "主题")}
              <span className="text-xs tabular-nums text-muted-foreground">
                {(tab ? intro : topics).length}
              </span>
            </button>
          ))}
        </div>
        {registry && (
          <p className="text-xs leading-5 text-muted-foreground">
            {tr(
              "Задачи по реестру политиков из ВКР. Студенты вводят ответы в поля. Все девять можно назначить в учебном плане.",
              "Nine exercises on the politicians register. Students fill in answer fields. Schedule the full set in the study plan.",
              "九道政治人物名册练习。学生填写答案。可在学习计划中安排全部九道。",
            )}
          </p>
        )}
        <label className="flex min-h-9 items-center gap-2 rounded-lg border bg-background px-3 focus-within:ring-2 focus-within:ring-ring">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            type="search"
            aria-label="Поиск по заданиям"
            placeholder={tr(
              "Название или формат",
              "Title or format",
              "标题或格式",
            )}
            className="min-w-0 flex-1 text-sm outline-none placeholder:text-muted-foreground"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
      </div>
      <div
        key={String(registry)}
        className="max-h-56 min-h-0 overflow-y-auto overscroll-contain p-2 @2xl:max-h-none"
      >
        {matches.map(({ t, i }) => {
          const active =
            !!selected &&
            (t.intro ? selected.intro === t.intro : selected.id === t.id);
          const Icon =
            t.submissionMode === "single_pdf" ? FileText : ListChecks;
          return (
            <button
              key={t.id}
              aria-pressed={active}
              type="button"
              onClick={() => onChoose(t)}
              className="flex w-full items-start gap-2.5 rounded-lg border border-transparent px-2.5 py-2.5 text-left text-sm hover:bg-muted/60 aria-pressed:border-teal-600/35 aria-pressed:bg-teal-600/10"
            >
              <span className="mt-0.5 w-5 shrink-0 text-xs tabular-nums text-muted-foreground">
                {t.source ? "Моё" : String(i + 1).padStart(2, "0")}
              </span>
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                <span className="block font-medium">
                  {t.draft ? "Черновик · " : ""}
                  {title(t)}
                </span>
                {!registry && (
                  <span className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Icon className="size-3.5" />
                    {format(t)}
                  </span>
                )}
              </span>
              {active && (
                <Check className="mt-0.5 size-4 shrink-0 text-teal-700 dark:text-teal-300" />
              )}
            </button>
          );
        })}
        {!matches.length && (
          <div className="space-y-2 px-2 py-6 text-center text-sm">
            <p>В этом разделе ничего не найдено</p>
            <Button variant="outline" size="sm" onClick={() => search("")}>
              Сбросить поиск
            </Button>
          </div>
        )}
      </div>
    </nav>
  );
}
