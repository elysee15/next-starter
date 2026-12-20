import { z } from "zod";
import type { Credentials } from "@/lib/auth/session-schema";

// Same shape as credentialsSchema; messages are i18n keys translated by the form.
export const loginInputSchema = z.object({
  email: z.email({ error: "auth.login.emailInvalid" }),
  password: z.string().min(1, { error: "auth.login.passwordRequired" }),
}) satisfies z.ZodType<Credentials>;
export type LoginInput = z.infer<typeof loginInputSchema>;
