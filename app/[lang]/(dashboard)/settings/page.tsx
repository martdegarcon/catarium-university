"use client";
import { ProfileForm } from "@/components/features/profile-form";
import { useSession, signOut } from "next-auth/react";
import { useTheme } from "next-themes";
import { useState } from "react";
import { useDictionary } from "@/hooks/use-dictionary";
import { useLanguageStore } from "@/stores/language-store";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { createNewPasswordSchema } from "@/processes/auth/lib/schemas/auth";
export default function Settings() {
  const { data } = useSession(),
    { dictionary: d, locale } = useDictionary(),
    { theme, setTheme } = useTheme();
  const [busy, wait] = useState(false),
    [error, set] = useState("");
  const t = (r: string, e: string, c: string) =>
    locale === "ru" ? r : locale === "en" ? e : c;
  const label = d.userMenu.language;
  async function save(action: string, values: object) {
    wait(true);
    set("");
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, locale, ...values }),
      });
      if (!res.ok) {
        set(
          res.status === 403
            ? t(
                "Неверный текущий пароль",
                "Incorrect current password",
                "当前密码错误",
              )
            : res.status === 429
              ? t(
                  "Повторите через 10 минут",
                  "Try again in 10 minutes",
                  "请在十分钟后重试",
                )
              : t("Проверьте данные", "Check the form", "请检查输入"),
        );
        return false;
      }
      return true;
    } catch {
      set(t("Ошибка соединения", "Connection failed", "连接失败"));
      return false;
    } finally {
      wait(false);
    }
  }
  const box = "rounded-2xl border bg-card p-6 space-y-5";
  const select = "block mt-2 w-full rounded-lg border bg-background p-2";
  return (
    <section className="max-w-3xl space-y-6">
      <h1 className="text-3xl font-bold">{d.userMenu.settings}</h1>
      <div className={box}>
        <h2 className="text-xl font-semibold">{d.userMenu.profile}</h2>
        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="text-sm text-muted-foreground">
              {t("Логин", "Login", "用户名")}
            </dt>
            <dd>{data?.user.login}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">
              {t("Почта", "Email", "邮箱")}
            </dt>
            <dd className="break-all">{data?.user.email || "—"}</dd>
          </div>
        </dl>
        <ProfileForm />
        <div className="grid grid-cols-2 gap-4">
          <label>
            {label.label}
            <select
              className={select}
              value={locale}
              disabled={busy}
              onChange={async (e) => {
                const next = e.target.value as typeof locale;
                if (await save("language", { locale: next })) {
                  useLanguageStore.getState().setLocale(next);
                  location.assign("/" + next + "/settings");
                }
              }}
            >
              {(["ru", "en", "zh"] as const).map((k) => (
                <option key={k} value={k}>
                  {label[k]}
                </option>
              ))}
            </select>
          </label>
          <label>
            {d.sidebar.theme.label}
            <select
              className={select}
              value={theme ?? "system"}
              onChange={(e) => setTheme(e.target.value)}
            >
              {(["light", "dark", "system"] as const).map((k) => (
                <option key={k} value={k}>
                  {d.sidebar.theme.options[k]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <form
        className={box}
        onSubmit={async (e) => {
          e.preventDefault();
          const values = Object.fromEntries(new FormData(e.currentTarget));
          const parsed = createNewPasswordSchema(d).safeParse(values);
          if (!parsed.success) return set(parsed.error.issues[0].message);
          if (await save("password", values)) {
            await signOut({ redirect: false });
            location.assign("/" + locale + "/login");
          }
        }}
      >
        <h2 className="text-xl font-semibold">
          {t("Смена пароля", "Change password", "更改密码")}
        </h2>
        {(["current", "password", "confirmPassword"] as const).map(
          (name, i) => (
            <label key={name} className="block text-sm">
              {
                [
                  t("Текущий пароль", "Current password", "当前密码"),
                  t("Новый пароль", "New password", "新密码"),
                  t(
                    "Повторите новый пароль",
                    "Confirm new password",
                    "确认新密码",
                  ),
                ][i]
              }
              <Input
                className="mt-2"
                name={name}
                type="password"
                required
                autoComplete={i ? "new-password" : "current-password"}
              />
            </label>
          ),
        )}
        <p className="text-muted-foreground text-sm">
          {t(
            "От 12 символов, заглавная и строчная латинские буквы и цифра. После смены войдите снова.",
            "Use 12+ characters with uppercase and lowercase Latin letters and a digit. Sign in again afterwards.",
            "至少12个字符，包含大小写英文字母和数字。更改后请重新登录。",
          )}
        </p>
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
        <Button disabled={busy}>
          {t("Изменить пароль", "Change password", "更改密码")}
        </Button>
      </form>
    </section>
  );
}
