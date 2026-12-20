import type { ProfileDto } from "../schemas";

export type Profile = { id: string; displayName: string; email: string };

export const toProfile = (dto: ProfileDto): Profile => ({
  id: dto.id,
  displayName: dto.displayName,
  email: dto.email,
});

export function formatDisplayName(profile: Profile): string {
  return profile.displayName.trim() || profile.email.split("@")[0] || profile.email;
}
