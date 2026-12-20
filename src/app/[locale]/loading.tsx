import { useTranslations } from "next-intl";

export default function LocaleLoading() {
  const t = useTranslations("common");
  return (
    <main aria-busy="true" className="flex flex-1 flex-col gap-3 p-6">
      <span className="sr-only">{t("loading")}</span>
      <div className="h-8 w-1/3 animate-pulse rounded-md bg-muted" />
      <div className="h-4 w-2/3 animate-pulse rounded-md bg-muted" />
      <div className="h-4 w-1/2 animate-pulse rounded-md bg-muted" />
    </main>
  );
}
