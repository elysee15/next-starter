"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/auth-provider";

export function LogoutButton() {
  const { logout } = useAuth();
  const t = useTranslations("auth");
  return (
    <Button variant="outline" onClick={() => void logout()}>
      {t("logout")}
    </Button>
  );
}
