"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useEffect } from "react";
// Full pathname (with locale prefix) for the callback, like the proxy's; the i18n router localizes /login.
import { usePathname } from "next/navigation";
import { useRouter } from "@/i18n/navigation";
import { useAuth } from "./auth-provider";

export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations("common");

  useEffect(() => {
    if (status === "anonymous")
      router.replace(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
  }, [status, router, pathname]);

  if (status === "authenticated") return children;
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-3 p-6">
      <span className="sr-only">{t("loading")}</span>
      <div className="h-8 w-1/3 animate-pulse rounded-md bg-muted" />
      <div className="h-4 w-2/3 animate-pulse rounded-md bg-muted" />
    </div>
  );
}
