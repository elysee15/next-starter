import { useTranslations } from "next-intl";

// Placeholder, replaced by the profile page in Task 16.
export default function Home() {
  const t = useTranslations("common");
  return <main>{t("appName")}</main>;
}
