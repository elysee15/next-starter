import { z } from "zod";

export const authUserSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  email: z.email(),
});
export type AuthUser = z.infer<typeof authUserSchema>;

export const credentialsSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});
export type Credentials = z.infer<typeof credentialsSchema>;

// What the browser receives: never the refresh token. expiresAt is epoch milliseconds.
export const clientSessionSchema = z.object({
  accessToken: z.string(),
  expiresAt: z.number(),
  user: authUserSchema,
});
export type ClientSession = z.infer<typeof clientSessionSchema>;
