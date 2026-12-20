"use client";

import type { ErrorInfo } from "next/error";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { errorMessageKey } from "@/lib/errors";
import { logger } from "@/lib/logger";

export default function LocaleError({ error, retry }: ErrorInfo) {
  const t = useTranslations();

  useEffect(() => {
    logger.error("route error boundary", { error: String(error) });
  }, [error]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <p role="alert">{t(errorMessageKey(error) as Parameters<typeof t>[0])}</p>
      <Button onClick={retry}>{t("common.retry")}</Button>
    </main>
  );
}
