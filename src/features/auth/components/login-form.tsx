"use client";

import { useTranslations } from "next-intl";
import { Controller } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { type UseLogin, useLogin } from "../hooks/use-login";

export type LoginFormViewProps = UseLogin;

export function LoginForm() {
  return <LoginFormView {...useLogin()} />;
}

// Display only: stories and tests drive it with their own form state.
export function LoginFormView({ form, onSubmit, isPending, errorKey }: LoginFormViewProps) {
  const t = useTranslations();
  const fields = [
    { name: "email", label: t("auth.login.email"), type: "email", autoComplete: "email" },
    {
      name: "password",
      label: t("auth.login.password"),
      type: "password",
      autoComplete: "current-password",
    },
  ] as const;

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>
          <h1>{t("auth.login.title")}</h1>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} noValidate>
          <FieldGroup>
            {fields.map(({ name, label, type, autoComplete }) => (
              <Controller
                key={name}
                name={name}
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={`login-${name}`}>{label}</FieldLabel>
                    <Input
                      {...field}
                      id={`login-${name}`}
                      type={type}
                      autoComplete={autoComplete}
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.error?.message && (
                      <FieldError>
                        {t(fieldState.error.message as Parameters<typeof t>[0])}
                      </FieldError>
                    )}
                  </Field>
                )}
              />
            ))}
            {errorKey && (
              <p role="alert" className="text-sm text-destructive">
                {t(errorKey as Parameters<typeof t>[0])}
              </p>
            )}
            <Button type="submit" disabled={isPending}>
              {t("auth.login.submit")}
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
