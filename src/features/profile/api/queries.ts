import { queryOptions } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { type Profile, toProfile } from "../models/profile";
import { profileDtoSchema } from "../schemas";

export async function getMe(): Promise<Profile> {
  return toProfile(await api.get("/me", profileDtoSchema));
}

export const profileQueries = {
  all: () => ["profile"] as const,
  me: () => queryOptions({ queryKey: [...profileQueries.all(), "me"] as const, queryFn: getMe }),
};
