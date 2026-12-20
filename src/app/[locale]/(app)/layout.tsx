import { useTranslations } from "next-intl";

export default function AppLayout({ children }: LayoutProps<"/[locale]">) {
  const t = useTranslations("common");
  return (
    <>
      <header className="flex items-center border-b px-6 py-3">
        <span className="font-semibold">{t("appName")}</span>
      </header>
      <main className="flex flex-1 flex-col items-center gap-6 p-6">{children}</main>
    </>
  );
}
