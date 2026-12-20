import { describe, expect, it } from "vitest";

import { EnvError, parseEnv } from "./env";

const valid = {
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example",
};

function errorOf(source: Record<string, string | undefined>): EnvError {
  try {
    parseEnv(source);
  } catch (error) {
    if (error instanceof EnvError) return error;
    throw error;
  }
  throw new Error("Expected parseEnv to throw an EnvError");
}

describe("parseEnv", () => {
  it("accepts a complete configuration", () => {
    expect(parseEnv(valid)).toEqual(valid);
  });

  it("drops unrelated variables", () => {
    expect(parseEnv({ ...valid, PATH: "/usr/bin" })).toEqual(valid);
  });

  it("names every missing variable", () => {
    expect(errorOf({}).variables).toEqual([
      "NEXT_PUBLIC_SUPABASE_URL",
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    ]);
  });

  it.each(["not a url", "ftp://example.com", "javascript:alert(1)"])(
    "rejects the URL %s",
    (url) => {
      expect(
        errorOf({ ...valid, NEXT_PUBLIC_SUPABASE_URL: url }).variables,
      ).toEqual(["NEXT_PUBLIC_SUPABASE_URL"]);
    },
  );

  it("rejects a blank key", () => {
    expect(
      errorOf({ ...valid, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "   " })
        .variables,
    ).toEqual(["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]);
  });

  it("never puts values into the error message", () => {
    const value = "leaked-value-123";
    const error = errorOf({ ...valid, NEXT_PUBLIC_SUPABASE_URL: value });
    expect(error.message).toContain("NEXT_PUBLIC_SUPABASE_URL");
    expect(error.message).not.toContain(value);
  });
});
