"use client";

import { useTranslations } from "next-intl";
import { Controller } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { type UseUpdateName, useUpdateName } from "../hooks/use-update-name";

export function UpdateNameForm() {
  return <UpdateNameFormView {...useUpdateName()} />;
}

// Display only: stories and tests drive it with their own form state.
export function UpdateNameFormView({ form, onSubmit, isPending }: UseUpdateName) {
  const t = useTranslations();
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <Controller
        name="displayName"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor="profile-display-name">{t("profile.form.label")}</FieldLabel>
            <Input
              {...field}
              id="profile-display-name"
              autoComplete="name"
              aria-invalid={fieldState.invalid}
            />
            {fieldState.error?.message && (
              <FieldError>{t(fieldState.error.message as Parameters<typeof t>[0])}</FieldError>
            )}
          </Field>
        )}
      />
      <Button type="submit" disabled={isPending} className="self-start">
        {t("profile.form.submit")}
      </Button>
    </form>
  );
}
