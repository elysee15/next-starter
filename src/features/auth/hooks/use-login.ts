"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useSearchParams } from "next/navigation";
import { type BaseSyntheticEvent, useState } from "react";
import { type UseFormReturn, useForm } from "react-hook-form";
import { useAuth } from "@/lib/auth/auth-provider";
import { safeCallbackUrl } from "@/lib/auth/callback-url";
import { ApiError, errorMessageKey } from "@/lib/errors";
import { type LoginInput, loginInputSchema } from "../schemas";

export type UseLogin = {
  form: UseFormReturn<LoginInput>;
  onSubmit: (e?: BaseSyntheticEvent) => Promise<void>;
  isPending: boolean;
  errorKey: string | null;
};

export function useLogin(): UseLogin {
  const { login } = useAuth();
  // next/navigation, not next-intl: callbackUrl is a full path that already carries its locale prefix.
  const router = useRouter();
  const searchParams = useSearchParams();
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginInputSchema),
    defaultValues: { email: "", password: "" },
  });
  const {
    formState: { isSubmitting },
  } = form;

  const onSubmit = form.handleSubmit(async (values) => {
    setErrorKey(null);
    try {
      await login(values);
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      setErrorKey(errorMessageKey(error));
      return;
    }
    router.replace(safeCallbackUrl(searchParams.get("callbackUrl")));
  });

  return { form, onSubmit, isPending: isSubmitting, errorKey };
}
