"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { getSession, signIn } from "next-auth/react";

import {
  LoginFormData,
  createLoginSchema,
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

export function LoginForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { dictionary, locale } = useDictionary();

  const form = useForm<LoginFormData>({
    resolver: zodResolver(createLoginSchema(dictionary)),
    defaultValues: {
      login: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    setLoading(true);
    setError(null);

    try {
      const result = await signIn("credentials", {
        login: data.login,
        password: data.password,
        redirect: false,
      });
      if (result?.error) {
        setError(dictionary.auth.login.messages.invalidCredentials);
      } else {
        const invitation = window.location.hash.startsWith("#invite=")
          ? window.location.hash
          : "";
        const session = await getSession();
        const preferred = session?.user.language;
        const lang =
          preferred === "ru" || preferred === "en" || preferred === "zh"
            ? preferred
            : locale;
        window.location.assign(
          "/" +
            lang +
            (session?.user.role === "admin"
              ? "/admin"
              : session?.user.role === "student" &&
                  new URLSearchParams(window.location.search).get("profile") ===
                    "1"
                ? "/settings?profile=1"
                : session?.user.role === "student" && !invitation
                  ? "/homework"
                  : "/study" + invitation),
        );
      }
    } catch {
      setError(dictionary.auth.login.messages.genericError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl text-center">
          {dictionary.auth.login.title}
        </CardTitle>
        <CardDescription className="text-center">
          {dictionary.auth.login.description}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="login"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {dictionary.auth.login.fields.login.label}
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder={
                        dictionary.auth.login.fields.login.placeholder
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
                    {dictionary.auth.login.fields.password.label}
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      placeholder={
                        dictionary.auth.login.fields.password.placeholder
                      }
                      {...field}
                      disabled={loading}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Spinner className="mr-2" />}
              {loading
                ? dictionary.auth.login.actions.submit.loading
                : dictionary.auth.login.actions.submit.idle}
            </Button>
          </form>
        </Form>

        <div className="flex flex-col items-center gap-3 pt-2">
          <Link
            href={`/${locale}/forgot-password`}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            {dictionary.auth.login.actions.forgotPassword}
          </Link>

          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-sm">
            <span className="text-muted-foreground">
              {dictionary.auth.login.actions.noAccount}
            </span>
            <Link
              href={`/${locale}/register`}
              className="font-medium text-primary hover:underline"
            >
              {dictionary.auth.login.actions.createAccount}
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
