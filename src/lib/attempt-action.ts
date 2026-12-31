import { unstable_rethrow } from "next/navigation";

import { fail, type Result } from "@/lib/result";

/**
 * Calls a server action from the browser. A lost connection or an expired
 * session makes the call throw, which would replace the page with the error
 * page and discard whatever the user has typed. Here it becomes a `Result`.
 */
export async function attemptAction<T, Code extends string>(
  call: () => Promise<Result<T, Code>>,
): Promise<Result<T, Code | "unreachable">> {
  try {
    return await call();
  } catch (error) {
    // Redirects are thrown as well and belong to Next.js.
    unstable_rethrow(error);
    return fail(
      "unreachable",
      "Der Server hat nicht geantwortet. Prüfe deine Verbindung und ob du noch angemeldet bist.",
    );
  }
}
