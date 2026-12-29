"use client";

import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useSearchParams } from "next/navigation";
import { account } from "../lib/account";

import {
  NewPasswordFormData,
  createNewPasswordSchema,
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
import Link from "next/link";
import { useDictionary } from "@/hooks/use-dictionary";

export function ResetPasswordForm() {
  const submitting = useRef(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [validToken, setValidToken] = useState<boolean | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();

  const { dictionary, locale } = useDictionary();

  const [token, setToken] = useState<string | null>(null);
  useEffect(() => {
    if (!success) return;
    // Cleaning the URL updates useSearchParams. A completed reset must stay complete.
    window.history.replaceState(null, "", window.location.pathname);
    const timer = window.setTimeout(
      () => router.replace(`/${locale}/login`),
      3000,
    );
    return () => window.clearTimeout(timer);
  }, [success, locale, router]);

  const form = useForm<NewPasswordFormData>({
    resolver: zodResolver(createNewPasswordSchema(dictionary)),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  // Проверяем валидность токена
  useEffect(() => {
    if (success) return;
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const candidate = fragment.get("token") ?? searchParams.get("token") ?? "";
    let active = true;
    account("check", { token: candidate })
      .then((res) => {
        if (!active) return;
        setToken(res.ok ? candidate : null);
        setValidToken(res.ok);
        if (!res.ok) setError(dictionary.validation.token.invalidOrExpired);
      })
      .catch(() => {
        if (active) {
          setValidToken(false);
          setError(dictionary.validation.token.checkError);
        }
      });
    return () => {
      active = false;
    };
  }, [searchParams, dictionary, success]);

  const onSubmit = async (data: NewPasswordFormData) => {
    if (submitting.current || success || !validToken) return;
    submitting.current = true;
    setLoading(true);
    setError(null);

    try {
      const response = await account("reset", { ...data, locale, token });
      if (response.ok) {
        setSuccess(true);
        return;
      }
      if (response.status === 400) {
        setValidToken(false);
      } else {
        setError(dictionary.auth.resetPassword.messages.unknownError);
      }
    } catch {
      setError(dictionary.auth.resetPassword.messages.unknownError);
    }
    submitting.current = false;
    setLoading(false);
  };

  if (success) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardContent className="space-y-4 pt-6 text-center">
          <p role="status">{dictionary.auth.resetPassword.messages.success}</p>
          <Button asChild className="w-full">
            <Link href={`/${locale}/login`} replace>
              {dictionary.auth.resetPassword.actions.backToLogin}
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (validToken === null)
    return <div role="status">{dictionary.pages.politics.loading}</div>;
  if (validToken === false) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardContent className="pt-6">
          <Alert variant="destructive">
            <AlertDescription>
              {dictionary.auth.resetPassword.invalidLink}
            </AlertDescription>
          </Alert>
          <div className="text-center mt-4">
            <Link
              href={`/${locale}/forgot-password`}
              className="text-blue-600 hover:underline"
            >
              {dictionary.auth.resetPassword.messages.requestNewLink}
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl text-center">
          {dictionary.auth.resetPassword.title}
        </CardTitle>
        <CardDescription className="text-center">
          {dictionary.auth.resetPassword.description}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form
            onSubmit={(event) => form.handleSubmit(onSubmit)(event)}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {dictionary.auth.resetPassword.fields.password.label}
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      placeholder={
                        dictionary.auth.resetPassword.fields.password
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

            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {dictionary.auth.resetPassword.fields.confirmPassword.label}
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      placeholder={
                        dictionary.auth.resetPassword.fields.confirmPassword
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

            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading
                ? dictionary.auth.resetPassword.actions.submit.loading
                : dictionary.auth.resetPassword.actions.submit.idle}
            </Button>

            <div className="text-center">
              <Link
                href={`/${locale}/login`}
                className="text-sm text-blue-600 hover:underline"
              >
                {dictionary.auth.resetPassword.actions.backToLogin}
              </Link>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
