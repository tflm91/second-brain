import { z } from "zod";

/**
 * Environment variables the app needs at runtime.
 *
 * Only the Supabase URL and the publishable key are used by the app. The
 * secret key is reserved for seeds and tests and is deliberately not part of
 * this schema (see docs/architecture.md, section 6).
 */
const envSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url({ protocol: /^https?$/ }),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().trim().min(1),
});

export type Env = z.infer<typeof envSchema>;

export class EnvError extends Error {
  constructor(public readonly variables: string[]) {
    super(
      `Missing or invalid environment variables: ${variables.join(", ")}. ` +
        "See .env.example.",
    );
    this.name = "EnvError";
  }
}

/**
 * Validates the given variables. The error names the affected variables but
 * never their values, so secrets do not end up in logs.
 */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const variables = [
      ...new Set(result.error.issues.map((issue) => String(issue.path[0]))),
    ];
    throw new EnvError(variables);
  }
  return result.data;
}

let cached: Env | undefined;

/** Validated environment, parsed once on first use. */
export function getEnv(): Env {
  cached ??= parseEnv({
    // Referenced one by one so Next.js can inline NEXT_PUBLIC_* values.
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  return cached;
}
