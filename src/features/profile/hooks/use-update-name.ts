"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import type { BaseSyntheticEvent } from "react";
import { type UseFormReturn, useForm } from "react-hook-form";
import { toast } from "sonner";
import { ApiError, errorMessageKey } from "@/lib/errors";
import { updateName } from "../api/mutations";
import { profileQueries } from "../api/queries";
import { type UpdateNameInput, updateNameInputSchema } from "../schemas";
import { useProfile } from "./use-profile";

export type UseUpdateName = {
  form: UseFormReturn<UpdateNameInput>;
  onSubmit: (e?: BaseSyntheticEvent) => Promise<void>;
  isPending: boolean;
};

export function useUpdateName(): UseUpdateName {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const { data: profile } = useProfile();
  const form = useForm<UpdateNameInput>({
    resolver: zodResolver(updateNameInputSchema),
    defaultValues: { displayName: "" },
    // Follows the server value until the user edits the field.
    values: profile ? { displayName: profile.displayName } : undefined,
    resetOptions: { keepDirtyValues: true, keepErrors: true },
  });
  const mutation = useMutation({
    mutationFn: (input: UpdateNameInput) => updateName(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: profileQueries.all() });
      toast.success(t("profile.form.saved"));
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await mutation.mutateAsync(values);
    } catch (error) {
      if (error instanceof ApiError && error.fieldErrors?.displayName) {
        form.setError("displayName", { message: "profile.form.nameInvalid" });
        return;
      }
      toast.error(t(errorMessageKey(error) as Parameters<typeof t>[0]));
    }
  });

  return { form, onSubmit, isPending: mutation.isPending };
}
