import { useTranslations } from "next-intl";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { RequireAuth } from "@/lib/auth/require-auth";

export default function AppLayout({ children }: LayoutProps<"/[locale]">) {
  const t = useTranslations("common");
  return (
    <RequireAuth>
      <header className="flex items-center justify-between border-b px-6 py-3">
        <span className="font-semibold">{t("appName")}</span>
        <LogoutButton />
      </header>
      <main className="flex flex-1 flex-col items-center gap-6 p-6">{children}</main>
    </RequireAuth>
  );
}
