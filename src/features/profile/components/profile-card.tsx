"use client";

import { useTranslations } from "next-intl";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { errorMessageKey } from "@/lib/errors";
import { useProfile } from "../hooks/use-profile";
import { formatDisplayName, type Profile } from "../models/profile";
import { UpdateNameForm } from "./update-name-form";

export function ProfileCard() {
  const t = useTranslations();
  const { data, error, isPending } = useProfile();
  if (isPending) {
    return (
      <div
        role="status"
        aria-busy="true"
        className="h-40 w-full max-w-md animate-pulse rounded-xl bg-muted"
      >
        <span className="sr-only">{t("common.loading")}</span>
      </div>
    );
  }
  if (error) return <p role="alert">{t(errorMessageKey(error) as Parameters<typeof t>[0])}</p>;
  return (
    <ProfileCardView profile={data}>
      <UpdateNameForm />
    </ProfileCardView>
  );
}

export function ProfileCardView({
  profile,
  children,
}: {
  profile: Profile;
  children?: React.ReactNode;
}) {
  const t = useTranslations("profile");
  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>
          <h1>{formatDisplayName(profile)}</h1>
        </CardTitle>
        <CardDescription>
          {t("email")} : {profile.email}
        </CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
