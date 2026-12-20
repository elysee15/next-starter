import { z } from "zod";
import { authUserSchema } from "@/lib/auth/session-schema";

// GET /me returns the same shape as the session user.
export const profileDtoSchema = authUserSchema;
export type ProfileDto = z.infer<typeof profileDtoSchema>;

// Bounds are a plan decision; messages are i18n keys.
export const updateNameInputSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, { error: "profile.form.nameRequired" })
    .max(80, { error: "profile.form.nameTooLong" }),
});
export type UpdateNameInput = z.infer<typeof updateNameInputSchema>;
