/**
 * Outcome of a service call or server action. Expected failures are returned,
 * not thrown, so internal error details never reach the client.
 */
export type Result<T, Code extends string = string> =
  { ok: true; data: T } | { ok: false; error: { code: Code; message: string } };

export function ok<T>(data: T): { ok: true; data: T } {
  return { ok: true, data };
}

export function fail<Code extends string>(
  code: Code,
  message: string,
): { ok: false; error: { code: Code; message: string } } {
  return { ok: false, error: { code, message } };
}
