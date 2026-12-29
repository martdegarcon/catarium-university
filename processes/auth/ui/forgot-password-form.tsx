"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { account } from "../lib/account";
import {
  ResetPasswordFormData,
  createResetPasswordSchema,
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

export function ForgotPasswordForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const { dictionary, locale } = useDictionary();

  const form = useForm<ResetPasswordFormData>({
    resolver: zodResolver(createResetPasswordSchema(dictionary)),
    defaultValues: {
      login: "",
    },
  });

  const onSubmit = async (data: ResetPasswordFormData) => {
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const response = await account("forgot", { ...data, locale });
      if (!response.ok) {
        setError(dictionary.auth.forgotPassword.messages.emailError);
        return;
      }
      setSuccess(true);
    } catch (error) {
      console.error("Reset password error:", error);
      setError(dictionary.auth.forgotPassword.messages.unknownError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl text-center">
          {dictionary.auth.forgotPassword.title}
        </CardTitle>
        <CardDescription className="text-center">
          {dictionary.auth.forgotPassword.description}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="login"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {dictionary.auth.forgotPassword.fields.login.label}
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder={
                        dictionary.auth.forgotPassword.fields.login.placeholder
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

            {success && (
              <Alert className="bg-green-50 border-green-200">
                <AlertDescription className="text-green-800">
                  <p className="font-semibold">
                    {dictionary.auth.forgotPassword.messages.successTitle}
                  </p>
                  <p className="mt-1">
                    {dictionary.auth.forgotPassword.messages.successDescription}
                  </p>
                  <p className="text-sm mt-2">
                    <strong>
                      {dictionary.auth.forgotPassword.messages.checkSpam}
                    </strong>
                  </p>
                </AlertDescription>
              </Alert>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={loading || success}
            >
              {loading
                ? dictionary.auth.forgotPassword.actions.submit.loading
                : dictionary.auth.forgotPassword.actions.submit.idle}
            </Button>

            <div className="text-center">
              <Link
                href={`/${locale}/login`}
                className="text-sm text-blue-600 hover:underline"
              >
                {dictionary.auth.forgotPassword.messages.backToLogin}
              </Link>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
