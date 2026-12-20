import { useTranslations } from "next-intl";

export default function HomePage() {
  const t = useTranslations("common");
  return <h1 className="text-2xl font-semibold">{t("appName")}</h1>;
}
