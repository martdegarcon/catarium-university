"use client";
import { courseLabel } from "@/lib/course-labels";
import { useUiText } from "@/hooks/use-ui-text";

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
  const ui = useUiText();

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
      fail(
        e instanceof Error
          ? e.message
          : ui("Ошибка запроса", "Request failed", "请求失败"),
      );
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
      fail(
        ui(
          "Выделите и скопируйте ссылку из поля группы.",
          "Select the invitation link and copy it.",
          "请选择并复制小组邀请链接。",
        ),
      );
    }
  }
  const alert = error && (
    <div
      role="alert"
      className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
    >
      {courseLabel(error, locale)}
    </div>
  );
  if (!info)
    return (
      alert || (
        <p>{ui("Загрузка групп…", "Loading groups…", "正在加载小组…")}</p>
      )
    );
  if (info.role === "student" && info.active)
    redirect("/" + locale + "/homework");
  if (info.role === "student")
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <header>
          <span className="text-sm text-muted-foreground">
            {ui("Студент", "Student", "学生")}
          </span>
          <h1 className="mt-1 text-3xl font-bold">
            {ui("Моя учёба", "My studies", "我的课程")}
          </h1>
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
                {ui("Вариант", "Variant", "版本")} {variant(a.variant_no)}
              </span>
            </div>
            <p>
              {ui("Преподаватель ·", "Instructor ·", "教师 ·")} {a.teacher}
            </p>
            {a.id === info.active?.id ? (
              <>
                <p className="text-sm text-muted-foreground">
                  {ui(
                    "Этот вариант закреплён за вами на весь семестр. Все задания используют одну версию страны.",
                    "You will use this version of the country for every assignment this semester.",
                    "本学期所有作业都使用此版本的国家数据。",
                  )}
                </p>
                <p>
                  <Link
                    className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
                    href={`/${locale}/news`}
                  >
                    {ui(
                      "Новости группы · учебный день",
                      "Group news · course day",
                      "小组新闻 · 课程日",
                    )}{" "}
                    {a.news_day} {ui("из 180", "of 180", "/ 180")}
                  </Link>
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <Button asChild>
                    <Link href={`/${locale}/homework`}>
                      {ui("Личный кабинет", "My assignments", "我的作业")}
                    </Link>
                  </Button>
                  <Button variant="outline" asChild>
                    <Link href={"/" + locale + "/politics?tab=persons"}>
                      <BookOpen />
                      {ui(
                        "Открыть мой Катариум",
                        "Open my Catarium",
                        "进入我的 Catarium",
                      )}
                    </Link>
                  </Button>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                {ui(
                  "Вариант сохранён для своего семестра.",
                  "This version is saved for its semester.",
                  "此版本已保留在对应学期。",
                )}{" "}
                <Link
                  className="underline"
                  href={`/${locale}/homework?semester=${a.id}`}
                >
                  {ui(
                    "Задания и оценки",
                    "Assignments and grades",
                    "作业与成绩",
                  )}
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
          <h2 className="font-semibold text-xl">
            {ui("Вступить в группу", "Join a group", "加入小组")}
          </h2>
          <p className="text-muted-foreground text-sm">
            {ui(
              "Вставьте приглашение преподавателя. На один семестр можно получить только один вариант.",
              "Paste the invitation from your instructor. You can have one variant per semester.",
              "粘贴教师的邀请链接。每学期只能使用一个版本。",
            )}
          </p>
          <div className="flex gap-3">
            <Input
              aria-label={ui("Код приглашения", "Invitation code", "邀请码")}
              placeholder={ui(
                "Ссылка или код приглашения",
                "Invitation link or code",
                "邀请链接或邀请码",
              )}
              value={code}
              onChange={(e) =>
                setCode(e.target.value.split("#invite=").pop() ?? "")
              }
              required
            />
            <Button disabled={busy || !code.trim()}>
              {ui("Вступить", "Join", "加入")}
            </Button>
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
            {ui("Преподаватель", "Instructor", "教师")}
          </p>
          <h1 className="text-3xl font-bold mt-1">
            {ui("Учебные группы", "Study groups", "教学小组")}
          </h1>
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
                fail(
                  ui(
                    "Не удалось обновить список",
                    "Could not refresh the list",
                    "无法刷新列表",
                  ),
                );
              } finally {
                wait(false);
              }
            }}
          >
            <RefreshCw />
            {ui("Обновить группы", "Refresh groups", "刷新小组")}
          </Button>
          {group && (
            <Button
              onClick={() => create(!creating)}
              variant={creating ? "outline" : "default"}
            >
              <Plus />
              {creating
                ? ui("Отмена", "Cancel", "取消")
                : ui("Создать группу", "Create group", "创建小组")}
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
          <h2 className="font-semibold text-xl">
            {ui("Новая группа", "New group", "新小组")}
          </h2>
          <div className="grid grid-cols-[1fr_auto] items-end gap-3 text-sm">
            <label className="space-y-2">
              <span>{ui("Название", "Name", "名称")}</span>
              <Input
                name="name"
                required
                maxLength={63}
                placeholder={ui(
                  "Например, ИС-01",
                  "For example, IS-01",
                  "例如 IS-01",
                )}
              />
            </label>

            <Button disabled={busy}>{ui("Создать", "Create", "创建")}</Button>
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
              aria-label={ui("Группы", "Groups", "小组")}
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
                    {ui("Студентов в группе ·", "Students ·", "学生人数 ·")}{" "}
                    {group.students.length} · {termLabel(group)}
                    {group.closed &&
                      ui(
                        " · Семестр завершён",
                        " · Semester ended",
                        " · 学期已结束",
                      )}
                  </p>
                </div>
                {group.code && (
                  <Button
                    variant="secondary"
                    onClick={() => copy(link(group.code!), group.id)}
                  >
                    {copied === group.id ? <Check /> : <UserPlus />}
                    {copied === group.id
                      ? ui("Ссылка скопирована", "Link copied", "链接已复制")
                      : ui(
                          "Скопировать приглашение",
                          "Copy invitation",
                          "复制邀请链接",
                        )}
                  </Button>
                )}
              </div>
              {group.code && copied === group.id && (
                <p role="status" className="text-sm text-muted-foreground">
                  {ui(
                    "Отправьте ссылку студентам. После регистрации они попадут в эту группу.",
                    "Send the link to your students. They will join this group when they register.",
                    "把链接发给学生，注册后即可加入该小组。",
                  )}
                </p>
              )}
              {group.code && manual === group.id && (
                <Input
                  readOnly
                  aria-label={ui("Ссылка группы", "Group link", "小组链接")}
                  value={link(group.code)}
                  onFocus={(e) => e.currentTarget.select()}
                />
              )}
              <div className="flex flex-wrap items-center gap-2">
                <Button asChild variant="outline">
                  <Link href={`/${locale}/homework/grades?group=${group.id}`}>
                    {ui("Успеваемость", "Gradebook", "成绩册")}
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
                      {ui("Выдать задание", "Assign work", "布置作业")}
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
                <h3 className="font-semibold">
                  {ui(
                    "Студенты и варианты",
                    "Students and variants",
                    "学生与版本",
                  )}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {group.students.length
                    ? ui(
                        "Откройте вариант, чтобы увидеть курс глазами студента.",
                        "Open a variant to view the course as a student.",
                        "打开对应版本，以学生视角查看课程。",
                      )
                    : ui(
                        "В группе пока нет студентов.",
                        "This group has no students yet.",
                        "该小组暂无学生。",
                      )}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => act({ action: "preview", assignment: null })}
              >
                <BookOpen />
                {ui("Эталон первого дня", "Day one reference", "首日基准数据")}
              </Button>
            </div>
            <div className="overflow-x-auto rounded-b-2xl">
              <table className="w-full text-left text-sm">
                <thead className="text-muted-foreground bg-muted/40">
                  <tr>
                    {[
                      ui("Студент", "Student", "学生"),
                      ui("Вариант", "Variant", "版本"),
                      ui("Действие", "Action", "操作"),
                    ].map((t) => (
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
                          {ui("Открыть", "Open", "打开")}
                          <span className="hidden sm:inline">
                            {ui("вариант", "variant", "版本")}
                          </span>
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
