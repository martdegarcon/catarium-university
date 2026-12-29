"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { account } from "../lib/account";

import {
  RegisterFormData,
  createRegisterSchema,
} from "@/processes/auth/lib/schemas/auth";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import Link from "next/link";
import { useDictionary } from "@/hooks/use-dictionary";

export function RegisterForm() {
  const [group, showGroup] = useState("");
  const [pin, setPin] = useState("");
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  useEffect(() => {
    const token = new URLSearchParams(window.location.hash.slice(1)).get(
      "invite",
    );
    if (token) setCode(token);
  }, []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const router = useRouter();

  const { dictionary, locale } = useDictionary();

  const t = (ru: string, en: string, zh: string) =>
    locale === "zh" ? zh : locale === "en" ? en : ru;
  const form = useForm<RegisterFormData>({
    resolver: zodResolver(createRegisterSchema(dictionary)),
    defaultValues: {
      login: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const submit = async (data: RegisterFormData, requestCode: boolean) => {
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const response = await account(requestCode ? "requestCode" : "register", {
        pin,
        ...data,
        locale,
        code: code.trim(),
      });
      if (!response.ok) {
        setError(
          response.status === 410
            ? t(
                "Код неверен или устарел. Проверьте последнее письмо.",
                "Invalid or expired code. Check the latest email.",
                "验证码无效或已过期，请检查最新邮件。",
              )
            : response.status === 503
              ? t(
                  "Отправка почты недоступна. Попробуйте позже.",
                  "Email is unavailable. Please try later.",
                  "邮件服务不可用，请稍后再试。",
                )
              : response.status === 403
                ? t(
                    "Используйте почту вашего университета.",
                    "Use your university email.",
                    "请使用学校邮箱。",
                  )
                : response.status === 429
                  ? t(
                      "Слишком много попыток. Повторите через 10 минут.",
                      "Try again in 10 minutes.",
                      "请十分钟后重试。",
                    )
                  : response.status === 422
                    ? dictionary.auth.register.invalidInvite
                    : response.status === 409
                      ? dictionary.auth.register.messages.duplicateUser
                      : dictionary.auth.register.messages.genericError,
        );
        return;
      }
      if (requestCode) {
        showGroup((await response.json()).group);
        setPin("");
        setSent(true);
        return;
      }
      setSuccess(true);
      window.history.replaceState(null, "", window.location.pathname);
      form.reset();

      setTimeout(() => {
        router.push(`/${locale}/login?profile=1`);
      }, 2000);
    } catch {
      setError(dictionary.auth.register.messages.genericError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl text-center">
          {dictionary.auth.register.title}
        </CardTitle>
        <CardDescription className="text-center">
          {dictionary.auth.register.description}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((data) => submit(data, !group))}
            className="space-y-4"
          >
            <div hidden={!!group} className="space-y-4">
              <label className="block text-sm font-medium">
                {dictionary.auth.register.invitation}
                <Input
                  className="mt-2"
                  required
                  autoComplete="off"
                  value={code}
                  disabled={loading || success}
                  onChange={(e) =>
                    setCode(e.target.value.split("#invite=").pop() ?? "")
                  }
                />
              </label>
              <FormField
                control={form.control}
                name="login"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {dictionary.auth.register.fields.login.label}
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder={
                          dictionary.auth.register.fields.login.placeholder
                        }
                        {...field}
                        disabled={loading}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {dictionary.auth.register.fields.email.label}
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder={
                          dictionary.auth.register.fields.email.placeholder
                        }
                        {...field}
                        disabled={loading}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {dictionary.auth.register.fields.password.label}
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder={
                          dictionary.auth.register.fields.password.placeholder
                        }
                        {...field}
                        disabled={loading}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {dictionary.auth.register.fields.confirmPassword.label}
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder={
                          dictionary.auth.register.fields.confirmPassword
                            .placeholder
                        }
                        {...field}
                        disabled={loading}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            {group && !success && (
              <div className="space-y-4">
                <p className="rounded-lg bg-muted p-3 text-sm">
                  {t("Группа курса", "Course group", "课程班级")} ·{" "}
                  <strong>{group}</strong>
                </p>
                <p className="text-sm break-words" role="status">
                  {sent
                    ? t("Код отправлен на", "Code sent to", "验证码已发送至")
                    : t("Почта", "Email", "邮箱")}{" "}
                  <b>{form.getValues("email")}</b>.{" "}
                  {t(
                    "Код действует 10 минут.",
                    "Valid for 10 minutes.",
                    "十分钟内有效。",
                  )}
                </p>
                <label className="block text-sm font-medium">
                  {t("Код из письма", "Email code", "邮件验证码")}
                  <Input
                    className="mt-2 text-center text-xl tracking-[0.4em]"
                    autoComplete="one-time-code"
                    required
                    name="pin"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={pin}
                    onChange={(e) => {
                      setPin(e.target.value.replace(/[^0-9]/g, ""));
                      setError(null);
                      setSent(false);
                    }}
                  />
                </label>
                <div className="flex justify-between gap-2 text-sm">
                  <button
                    type="button"
                    disabled={loading}
                    className="underline"
                    onClick={() => {
                      showGroup("");
                      setError(null);
                    }}
                  >
                    {t("Изменить данные", "Edit details", "修改信息")}
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    className="underline"
                    onClick={() => submit(form.getValues(), true)}
                  >
                    {t("Отправить ещё раз", "Resend code", "重新发送")}
                  </button>
                </div>
              </div>
            )}
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {success && (
              <Alert className="bg-green-50 border-green-200">
                <AlertDescription className="text-green-800">
                  {dictionary.auth.register.messages.success}
                </AlertDescription>
              </Alert>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={loading || success}
            >
              {loading && <Spinner className="mr-2" />}
              {loading
                ? dictionary.auth.register.actions.submit.loading
                : group
                  ? t(
                      "Подтвердить регистрацию",
                      "Confirm registration",
                      "确认注册",
                    )
                  : t(
                      "Получить код на почту",
                      "Email me a code",
                      "获取邮箱验证码",
                    )}
            </Button>
          </form>
        </Form>

        <div className="flex items-center justify-center gap-2 pt-4 text-sm border-t">
          <span className="text-muted-foreground">
            {dictionary.auth.register.actions.hasAccount}
          </span>
          <Link
            href={
              `/${locale}/login` +
              (success ? "?profile=1" : "") +
              (code && !success ? "#invite=" + encodeURIComponent(code) : "")
            }
            className="font-medium text-primary hover:underline"
          >
            {dictionary.auth.register.actions.signIn}
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
