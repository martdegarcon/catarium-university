"use client";
import { useEffect, useState } from "react";
import { CatalogPanel } from "./catalog-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDictionary } from "@/hooks/use-dictionary";

type Production = {
  id: string;
  company_id: string;
  day: number;
  product: string;
  quantity: string | null;
  unit: string | null;
  resource: string | null;
  funding: string | null;
  partner_id: string | null;
  relation: string | null;
};
type Info = {
  users?: {
    id: string;
    login: string;
    email: string;
    blocked: boolean;
    role: string;
  }[];
  feedback: {
    id: string;
    login: string;
    created_at: string;
    body: string;
    answer: string | null;
  }[];
  companies?: { id: string; name: string }[];
  production?: Production[];
};
const control = "block w-full rounded-lg border p-2 bg-background text-sm";
const card = "space-y-4 rounded-xl border bg-card p-5";
async function load(): Promise<Info> {
  const r = await fetch("/api/portal", { cache: "no-store" });
  if (!r.ok) throw Error();
  return r.json();
}
export function Portal({
  admin = false,
  catalog = false,
}: {
  admin?: boolean;
  catalog?: boolean;
}) {
  const { locale } = useDictionary();
  const t = (r: string, e: string, c: string) =>
    locale === "ru" ? r : locale === "en" ? e : c;
  const [data, show] = useState<Info>(),
    [tab, choose] = useState(admin ? (catalog ? 3 : 0) : 2),
    [query, filter] = useState(""),
    [editing, edit] = useState<Production>(),
    [busy, wait] = useState(false),
    [notice, tell] = useState("");
  const tabs = [
    t("Пользователи", "Users", "用户"),
    t("Данные экономики", "Economic data", "经济数据"),
    t("Обращения", "Feedback", "反馈"),
    t("Обмен данными", "Data exchange", "数据交换"),
  ];
  const failure = t(
    "Не удалось обновить данные",
    "Could not update data",
    "更新失败",
  );
  useEffect(() => {
    load()
      .then(show)
      .catch(() => tell(failure));
  }, [failure]);
  async function send(action: string, payload: object, form?: HTMLFormElement) {
    wait(true);
    tell("");
    try {
      const r = await fetch("/api/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...payload }),
      });
      if (!r.ok) {
        tell(
          r.status === 409
            ? t(
                "Запись уже существует или была изменена",
                "Already exists or changed",
                "记录已存在或已修改",
              )
            : r.status === 429
              ? t("Повторите позже", "Try again later", "请稍后重试")
              : t(
                  "Проверьте заполненные поля и права доступа",
                  "Check the fields and permissions",
                  "请检查输入和权限",
                ),
        );
        return;
      }
      form?.reset();
      edit(undefined);
      show(await load());
      tell(
        action === "teacher"
          ? t(
              "Преподаватель добавлен. Для установки пароля используйте восстановление по почте.",
              "Teacher added. Use password recovery by email.",
              "教师已添加。请通过邮件重置密码。",
            )
          : t("Сохранено", "Saved", "已保存"),
      );
    } catch {
      tell(failure);
    } finally {
      wait(false);
    }
  }
  const companies = data?.companies ?? [];
  const company = (id: string) => companies.find((x) => x.id === id)?.name;
  return (
    <section className="space-y-5 max-w-6xl">
      <h1 className="text-3xl font-bold">
        {admin
          ? t("Администрирование", "Administration", "管理")
          : t("Обратная связь", "Feedback", "反馈")}
      </h1>
      {admin && (
        <nav className="flex flex-wrap gap-2 border-b pb-3">
          {tabs.map((name, i) => (
            <Button
              disabled={busy}
              key={name}
              variant={tab === i ? "default" : "ghost"}
              onClick={() => {
                choose(i);
                tell("");
                edit(undefined);
              }}
            >
              {name}
            </Button>
          ))}
        </nav>
      )}
      {notice && (
        <p role="status" className="rounded-lg bg-muted p-3">
          {notice}
        </p>
      )}
      {admin && tab === 3 && (
        <CatalogPanel
          onChange={() =>
            void load()
              .then(show)
              .catch(() => tell(failure))
          }
        />
      )}
      {tab === 0 && data?.users && (
        <>
          <form
            className={card}
            onSubmit={(e) => {
              e.preventDefault();
              void send(
                "teacher",
                Object.fromEntries(new FormData(e.currentTarget)),
                e.currentTarget,
              );
            }}
          >
            <h2 className="font-semibold">
              {t("Новый преподаватель", "New teacher", "新增教师")}
            </h2>
            <div className="flex flex-wrap items-center gap-3">
              <Input
                name="login"
                required
                pattern="[A-Za-z0-9_]{2,20}"
                placeholder={t("Логин", "Login", "用户名")}
              />
              <Input name="email" type="email" required placeholder="Email" />
              <Button disabled={busy}>{t("Добавить", "Add", "添加")}</Button>
            </div>
          </form>
          <Input
            placeholder={t(
              "Поиск по логину или почте",
              "Search login or email",
              "搜索用户名或邮箱",
            )}
            value={query}
            onChange={(e) => filter(e.target.value)}
          />
          <div className="divide-y rounded-xl border">
            {data.users
              .filter((u) =>
                (u.login + " " + u.email)
                  .toLowerCase()
                  .includes(query.toLowerCase()),
              )
              .map((u) => (
                <div
                  key={u.id}
                  className="grid grid-cols-[1fr_155px_160px] items-center gap-4 p-4 text-sm"
                >
                  <div className="min-w-0 break-all">
                    <b>{u.login}</b>
                    <p className="text-muted-foreground">{u.email}</p>
                  </div>
                  <span>
                    {u.role === "teacher"
                      ? t("Преподаватель", "Teacher", "教师")
                      : u.role === "admin"
                        ? t("Администратор", "Administrator", "管理员")
                        : t("Студент", "Student", "学生")}
                    {u.blocked && (
                      <b className="block text-destructive">
                        {t("Доступ закрыт", "Blocked", "已禁用")}
                      </b>
                    )}
                  </span>
                  {u.role !== "admin" && (
                    <Button
                      disabled={busy}
                      variant="outline"
                      onClick={() => {
                        if (
                          u.blocked ||
                          confirm(
                            t(
                              "Закрыть доступ для ",
                              "Block access for ",
                              "禁用用户 ",
                            ) +
                              u.login +
                              "?",
                          )
                        )
                          void send(u.blocked ? "unblock" : "block", {
                            id: u.id,
                          });
                      }}
                    >
                      {u.blocked
                        ? t("Открыть доступ", "Unblock", "解锁")
                        : t("Закрыть доступ", "Block", "禁用")}
                    </Button>
                  )}
                </div>
              ))}
          </div>
        </>
      )}
      {tab === 1 && data?.production && (
        <>
          <form
            key={editing?.id ?? "new"}
            className={card}
            onSubmit={(e) => {
              e.preventDefault();
              const v = Object.fromEntries(new FormData(e.currentTarget));
              void send(
                "production",
                {
                  ...v,
                  id: editing?.id,
                  day: Number(v.day),
                  quantity: v.quantity ? Number(v.quantity) : null,
                  funding: v.funding ? Number(v.funding) : null,
                  partner_id: v.partner_id || null,
                },
                e.currentTarget,
              );
            }}
          >
            <h2 className="font-semibold">
              {editing
                ? t("Изменить запись", "Edit record", "编辑")
                : t("Добавить запись", "Add record", "添加记录")}
            </h2>
            <div className="grid items-end sm:grid-cols-2 xl:grid-cols-3 gap-4 text-sm">
              {(
                [
                  "company_id",
                  "day",
                  "product",
                  "quantity",
                  "unit",
                  "resource",
                  "funding",
                  "partner_id",
                  "relation",
                ] as const
              ).map((key, i) => (
                <label key={key}>
                  {
                    [
                      t("Компания", "Company", "公司"),
                      t("Учебный день", "Study day", "教学日"),
                      t(
                        "Продукция или услуга",
                        "Product or service",
                        "产品或服务",
                      ),
                      t("Объём за месяц", "Monthly output", "月产量"),
                      t("Единица измерения", "Unit", "单位"),
                      t("Ресурс", "Resource", "资源"),
                      t(
                        "Финансирование за месяц, KAT",
                        "Monthly funding, KAT",
                        "每月资金 KAT",
                      ),
                      t("Контрагент", "Partner", "合作方"),
                      t("Вид связи", "Relationship", "合作关系"),
                    ][i]
                  }
                  {key === "company_id" || key === "partner_id" ? (
                    <select
                      className={control}
                      name={key}
                      defaultValue={editing?.[key] ?? ""}
                      required={key === "company_id"}
                    >
                      <option value="">—</option>
                      {companies.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <Input
                      name={key}
                      defaultValue={editing?.[key] ?? (key === "day" ? 1 : "")}
                      required={key === "day" || key === "product"}
                      type={
                        ["day", "quantity", "funding"].includes(key)
                          ? "number"
                          : "text"
                      }
                      min={key === "day" ? 1 : 0}
                      max={key === "day" ? 180 : undefined}
                      step={
                        key === "day" ? 1 : key === "funding" ? 0.01 : 0.001
                      }
                      maxLength={180}
                    />
                  )}
                </label>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button disabled={busy}>{t("Сохранить", "Save", "保存")}</Button>
              {editing && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => edit(undefined)}
                >
                  {t("Отмена", "Cancel", "取消")}
                </Button>
              )}
            </div>
          </form>
          {data.production.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between border-b pb-3"
            >
              <div>
                <b>{company(r.company_id)}</b> · {t("День", "Day", "第")}&nbsp;
                {r.day}
                <p className="text-sm">
                  {r.product} · {r.quantity ?? "—"} {r.unit}
                </p>
              </div>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => {
                  tell("");
                  edit(r);
                  document.querySelector("main")?.scrollTo(0, 0);
                }}
              >
                {t("Изменить", "Edit", "编辑")}
              </Button>
            </div>
          ))}
        </>
      )}
      {tab === 2 && (
        <>
          {!admin && (
            <form
              className={card}
              onSubmit={(e) => {
                e.preventDefault();
                void send(
                  "message",
                  Object.fromEntries(new FormData(e.currentTarget)),
                  e.currentTarget,
                );
              }}
            >
              <label className="block font-medium">
                {t(
                  "Сообщение администрации",
                  "Message to administration",
                  "联系管理员",
                )}
                <textarea
                  className={control + " mt-3"}
                  name="body"
                  rows={5}
                  maxLength={4000}
                  required
                />
              </label>
              <Button disabled={busy}>{t("Отправить", "Send", "发送")}</Button>
            </form>
          )}
          {data?.feedback.length === 0 && (
            <p className="text-muted-foreground">
              {t("Обращений пока нет", "No messages yet", "暂无反馈")}
            </p>
          )}
          {data?.feedback.map((f) => (
            <article
              key={f.id}
              className={card + " whitespace-pre-wrap break-words"}
            >
              <header className="text-sm text-muted-foreground">
                {f.login} · {new Date(f.created_at).toLocaleString(locale)}
              </header>
              <p>{f.body}</p>
              {f.answer ? (
                <div className="border-l-2 pl-4">
                  <b>
                    {t(
                      "Ответ администрации",
                      "Administrator reply",
                      "管理员回复",
                    )}
                  </b>
                  <p>{f.answer}</p>
                </div>
              ) : admin ? (
                <form
                  className="space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void send(
                      "answer",
                      {
                        id: f.id,
                        answer: new FormData(e.currentTarget).get("answer"),
                      },
                      e.currentTarget,
                    );
                  }}
                >
                  <textarea
                    className={control}
                    required
                    name="answer"
                    maxLength={4000}
                    placeholder={t("Ответ", "Reply", "回复")}
                  />
                  <Button disabled={busy}>
                    {t("Ответить", "Reply", "回复")}
                  </Button>
                </form>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {t("Ожидает ответа", "Awaiting reply", "等待回复")}
                </p>
              )}
            </article>
          ))}
        </>
      )}
    </section>
  );
}
