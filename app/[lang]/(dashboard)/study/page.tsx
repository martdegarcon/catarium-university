"use client";
import { EventManager } from "@/components/features/event-manager";
import { useEffect, useState, type FormEvent } from "react";
import {
  BookOpen,
  Check,
  GraduationCap,
  RefreshCw,
  UserPlus,
  Eye,
  Plus,
} from "lucide-react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDictionary } from "@/hooks/use-dictionary";

type Student = { login: string; assignment: string; variant: number };
type Group = {
  origin: string;
  ends: string;
  personnel_version: number;
  news_day: number;
  id: string;
  name: string;
  term: string;
  closed: boolean;
  code: string | null;
  students: Student[];
};
type Assignment = {
  origin: string;
  ends: string;
  news_day: number;
  id: string;
  name: string;
  term: string;
  variant_no: number;
  teacher: string;
};
type Info = {
  role: "teacher" | "student";
  active: Assignment | null;
  groups: Group[];

  assignments: Assignment[];
};
const termLabel = ({ origin, ends }: Group | Assignment) =>
  [origin, ends].map((d) => d.split("-").reverse().join(".")).join(" — ");
const variant = (n: number) => "№ " + String(n).padStart(3, "0");
async function api(body?: object) {
  const r = await fetch("/api/study", {
    cache: "no-store",
    ...(body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  const data = await r.json();
  if (!r.ok) throw Error(data.error ?? "Не удалось загрузить группы");
  return data;
}
export default function Study() {
  const { locale } = useDictionary();
  const [info, setInfo] = useState<Info | null>(null),
    [selected, select] = useState(""),
    [eventsFor, openEventsFor] = useState(""),
    [code, setCode] = useState("");

  const [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [manual, setManual] = useState(""),
    [copied, mark] = useState(""),
    [creating, create] = useState(false);
  useEffect(() => {
    let alive = true;
    api()
      .then((data) => {
        if (alive) {
          setInfo(data);
          const params = new URLSearchParams(location.search);
          const id = params.get("group");
          if (
            id &&
            data.role === "teacher" &&
            data.groups.some((g: Group) => g.id === id)
          ) {
            select(id);
            if (params.get("events") === "crisis") openEventsFor(id);
          }
          setCode(
            new URLSearchParams(location.hash.slice(1)).get("invite") ?? "",
          );
        }
      })
      .catch((e) => {
        if (alive) fail(e.message);
      });
    return () => {
      alive = false;
    };
  }, []);
  async function act(body: { action: string; [key: string]: unknown }) {
    wait(true);
    fail("");
    mark("");
    try {
      const result = await api(body);
      if (body.action === "preview" || body.action === "join") {
        location.replace(
          "/" +
            locale +
            (body.action === "preview" ? "/politics?tab=persons" : "/homework"),
        );
        return;
      }
      setInfo(await api());
      if (result.group) {
        select(result.group);
        create(false);
      }
    } catch (e) {
      fail(e instanceof Error ? e.message : "Ошибка запроса");
    } finally {
      wait(false);
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void act({
      action: "create",

      name: form.get("name"),
    });
  }
  const link = (token: string) =>
    location.origin + "/" + locale + "/register#invite=" + token;
  async function copy(text: string, id: string) {
    try {
      setManual("");
      await navigator.clipboard.writeText(text);
      mark(id);
      fail("");
    } catch {
      setManual(id);
      fail("Выделите и скопируйте ссылку из поля группы.");
    }
  }
  const alert = error && (
    <div
      role="alert"
      className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
    >
      {error}
    </div>
  );
  if (!info) return alert || <p>Загрузка групп…</p>;
  if (info.role === "student" && info.active)
    redirect("/" + locale + "/homework");
  if (info.role === "student")
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <header>
          <span className="text-sm text-muted-foreground">Студент</span>
          <h1 className="mt-1 text-3xl font-bold">Моя учёба</h1>
        </header>
        {alert}
        {info.assignments.map((a) => (
          <section
            key={a.id}
            className="rounded-2xl border bg-card p-6 space-y-4"
          >
            <div className="flex flex-wrap gap-3 justify-between items-center">
              <div>
                <p className="text-sm text-muted-foreground">{termLabel(a)}</p>
                <h2 className="text-2xl font-semibold">{a.name}</h2>
              </div>
              <span className="rounded-full bg-muted px-4 py-2 text-sm font-medium">
                Вариант {variant(a.variant_no)}
              </span>
            </div>
            <p>Преподаватель · {a.teacher}</p>
            {a.id === info.active?.id ? (
              <>
                <p className="text-sm text-muted-foreground">
                  Этот вариант закреплён за вами на весь семестр. Все задания
                  используют одну версию страны.
                </p>
                <p>
                  <Link
                    className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
                    href={`/${locale}/news`}
                  >
                    Новости группы · учебный день {a.news_day} из 180
                  </Link>
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <Button asChild>
                    <Link href={`/${locale}/homework`}>Личный кабинет</Link>
                  </Button>
                  <Button variant="outline" asChild>
                    <Link href={"/" + locale + "/politics?tab=persons"}>
                      <BookOpen />
                      Открыть мой Катариум
                    </Link>
                  </Button>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                Вариант сохранён для своего семестра.{" "}
                <Link
                  className="underline"
                  href={`/${locale}/homework?semester=${a.id}`}
                >
                  Задания и оценки
                </Link>
              </p>
            )}
          </section>
        ))}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void act({ action: "join", code: code.trim() });
          }}
          className="space-y-4 rounded-2xl border p-6"
        >
          <h2 className="font-semibold text-xl">Вступить в группу</h2>
          <p className="text-muted-foreground text-sm">
            Вставьте приглашение преподавателя. На один семестр можно получить
            только один вариант.
          </p>
          <div className="flex gap-3">
            <Input
              aria-label="Код приглашения"
              placeholder="Ссылка или код приглашения"
              value={code}
              onChange={(e) =>
                setCode(e.target.value.split("#invite=").pop() ?? "")
              }
              required
            />
            <Button disabled={busy || !code.trim()}>Вступить</Button>
          </div>
        </form>
      </div>
    );
  const group = info.groups.find((g) => g.id === selected) ?? info.groups[0];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground flex gap-2 items-center">
            <GraduationCap size={17} />
            Преподаватель
          </p>
          <h1 className="text-3xl font-bold mt-1">Учебные группы</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={busy}
            onClick={async () => {
              try {
                wait(true);
                fail("");
                setInfo(await api());
                mark("");
              } catch {
                fail("Не удалось обновить список");
              } finally {
                wait(false);
              }
            }}
          >
            <RefreshCw />
            Обновить группы
          </Button>
          {group && (
            <Button
              onClick={() => create(!creating)}
              variant={creating ? "outline" : "default"}
            >
              <Plus />
              {creating ? "Отмена" : "Создать группу"}
            </Button>
          )}
        </div>
      </header>
      {alert}

      {(creating || !group) && (
        <form
          onSubmit={submit}
          className="space-y-4 rounded-2xl border bg-card p-5"
        >
          <h2 className="font-semibold text-xl">Новая группа</h2>
          <div className="grid grid-cols-[1fr_auto] items-end gap-3 text-sm">
            <label className="space-y-2">
              <span>Название</span>
              <Input
                name="name"
                required
                maxLength={63}
                placeholder="Например, ИС-01"
              />
            </label>

            <Button disabled={busy}>Создать</Button>
          </div>
        </form>
      )}
      {group && (
        <div
          className={
            "grid grid-cols-1 gap-5 items-start " +
            (info.groups.length > 1
              ? "2xl:grid-cols-[215px_minmax(0,1fr)]"
              : "")
          }
        >
          {info.groups.length > 1 && (
            <nav
              aria-label="Группы"
              className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-1 max-h-52 overflow-y-auto 2xl:max-h-none"
            >
              {info.groups.map((g) => (
                <button
                  key={g.id}
                  onClick={() => {
                    select(g.id);
                    openEventsFor("");
                    mark("");
                    fail("");
                  }}
                  className={
                    "w-full rounded-xl border p-4 text-left hover:bg-muted " +
                    (g.id === group.id ? "bg-muted border-foreground/40" : "")
                  }
                >
                  <span className="block break-words font-semibold">
                    {g.name}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {termLabel(g)}
                  </span>
                </button>
              ))}
            </nav>
          )}
          <section className="rounded-2xl border bg-card min-w-0">
            <div className="space-y-5 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-xl font-semibold [overflow-wrap:anywhere]">
                    {group.name}
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Студентов в группе · {group.students.length} ·{" "}
                    {termLabel(group)}
                    {group.closed && " · Семестр завершён"}
                  </p>
                </div>
                {group.code && (
                  <Button
                    variant="secondary"
                    onClick={() => copy(link(group.code!), group.id)}
                  >
                    {copied === group.id ? <Check /> : <UserPlus />}
                    {copied === group.id
                      ? "Ссылка скопирована"
                      : "Скопировать приглашение"}
                  </Button>
                )}
              </div>
              {group.code && copied === group.id && (
                <p role="status" className="text-sm text-muted-foreground">
                  Отправьте ссылку студентам. После регистрации они попадут в
                  эту группу.
                </p>
              )}
              {group.code && manual === group.id && (
                <Input
                  readOnly
                  aria-label="Ссылка группы"
                  value={link(group.code)}
                  onFocus={(e) => e.currentTarget.select()}
                />
              )}
              <div className="flex flex-wrap items-center gap-2">
                <Button asChild variant="outline">
                  <Link href={`/${locale}/homework/grades?group=${group.id}`}>
                    Успеваемость
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href={`/${locale}/study/${group.id}/materials`}>
                    {locale === "zh"
                      ? "课程资料"
                      : locale === "en"
                        ? "Course materials"
                        : "Материалы курса"}
                  </Link>
                </Button>
                {!group.closed && (
                  <Button asChild className="order-first">
                    <Link href={`/${locale}/homework?group=${group.id}`}>
                      Выдать задание
                    </Link>
                  </Button>
                )}
              </div>
              <EventManager
                key={group.id}
                initiallyOpen={eventsFor === group.id}
                group={group}
                busy={busy}
                advance={(target) =>
                  act({
                    action: "advance",
                    day: group.news_day,
                    group: group.id,
                    target,
                  })
                }
              />
            </div>
            <div className="border-t p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold">Студенты и варианты</h3>
                <p className="text-sm text-muted-foreground">
                  {group.students.length
                    ? "Откройте вариант, чтобы увидеть курс глазами студента."
                    : "В группе пока нет студентов."}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => act({ action: "preview", assignment: null })}
              >
                <BookOpen />
                Эталон первого дня
              </Button>
            </div>
            <div className="overflow-x-auto rounded-b-2xl">
              <table className="w-full text-left text-sm">
                <thead className="text-muted-foreground bg-muted/40">
                  <tr>
                    {["Студент", "Вариант", "Действие"].map((t) => (
                      <th
                        key={t}
                        className="px-2 sm:px-4 py-3 font-medium last:text-right"
                      >
                        {t}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {group.students.map((s) => (
                    <tr key={s.assignment} className="border-t">
                      <td className="px-2 sm:px-4 py-4 break-all">{s.login}</td>
                      <td className="px-2 sm:px-4 whitespace-nowrap">
                        {variant(s.variant)}
                      </td>
                      <td className="px-2 sm:px-4 text-right">
                        <Button
                          disabled={busy}
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            act({ action: "preview", assignment: s.assignment })
                          }
                        >
                          <Eye />
                          Открыть
                          <span className="hidden sm:inline">вариант</span>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
