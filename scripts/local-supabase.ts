import { execFileSync } from "node:child_process";

export type LocalSupabase = {
  url: string;
  publishableKey: string;
  secretKey: string;
};

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** Throws unless the URL points to this machine. */
export function assertLocalUrl(url: string): void {
  const { hostname } = new URL(url);
  if (!LOCAL_HOSTS.has(hostname)) {
    throw new Error(
      `Refusing to run against "${hostname}": only a local Supabase is allowed.`,
    );
  }
}

/** Reads NAME="value" lines as printed by `supabase status -o env`. */
export function parseStatus(output: string): LocalSupabase {
  const values = new Map<string, string>();
  for (const line of output.split(/\r?\n/)) {
    const match = /^([A-Z0-9_]+)="?(.*?)"?$/.exec(line.trim());
    if (match?.[1] && match[2]) values.set(match[1], match[2]);
  }

  const read = (name: string): string => {
    const value = values.get(name);
    if (!value) throw new Error(`"supabase status" did not report ${name}.`);
    return value;
  };

  const url = read("API_URL");
  assertLocalUrl(url);
  return {
    url,
    publishableKey: read("PUBLISHABLE_KEY"),
    secretKey: read("SECRET_KEY"),
  };
}

/**
 * Asks the Supabase CLI for the local connection details. The secret key is
 * therefore never stored in a file the app could load.
 */
export function getLocalSupabase(): LocalSupabase {
  let output: string;
  try {
    // A fixed command string: npx is a .cmd file on Windows and needs a shell.
    output = execFileSync("npx supabase status -o env", {
      encoding: "utf8",
      shell: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (cause) {
    throw new Error(
      'Local Supabase is not running. Start Docker, then run "npm run db:start".',
      { cause },
    );
  }
  return parseStatus(output);
}
