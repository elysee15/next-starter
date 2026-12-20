import { api } from "@/lib/api-client";
import { type Profile, toProfile } from "../models/profile";
import { profileDtoSchema, type UpdateNameInput } from "../schemas";

export async function updateName(input: UpdateNameInput): Promise<Profile> {
  return toProfile(await api.patch("/me", input, profileDtoSchema));
}
