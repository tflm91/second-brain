import { z } from "zod";

export const credentialsSchema = z.object({
  email: z
    .string()
    .trim()
    .pipe(z.email("Bitte gib eine gültige E-Mail-Adresse ein.")),
  // No length rule here: it applies when a password is set, not on sign-in.
  password: z.string().min(1, "Bitte gib dein Passwort ein."),
});

export type Credentials = z.infer<typeof credentialsSchema>;
