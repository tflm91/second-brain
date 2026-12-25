import { describe, expect, it } from "vitest";

import { assertLocalUrl, parseStatus } from "./local-supabase";

describe("assertLocalUrl", () => {
  it.each([
    "http://127.0.0.1:54321",
    "http://localhost:54321",
    "http://[::1]:54321",
  ])("accepts %s", (url) => {
    expect(() => assertLocalUrl(url)).not.toThrow();
  });

  it.each([
    "https://abcdefghijklmnopqrst.supabase.co",
    "http://localhost.example.com",
    "http://localhost@example.com",
  ])("rejects %s", (url) => {
    expect(() => assertLocalUrl(url)).toThrow(/only a local Supabase/);
  });
});

describe("parseStatus", () => {
  const output = [
    'API_URL="http://127.0.0.1:54321"',
    'PUBLISHABLE_KEY="publishable-example"',
    'SECRET_KEY="secret-example"',
  ];

  it("reads the connection details and ignores other lines", () => {
    expect(
      parseStatus(["Stopped services: []", ...output].join("\r\n")),
    ).toEqual({
      url: "http://127.0.0.1:54321",
      publishableKey: "publishable-example",
      secretKey: "secret-example",
    });
  });

  it("names a missing value", () => {
    expect(() => parseStatus(output.slice(0, 2).join("\n"))).toThrow(
      /SECRET_KEY/,
    );
  });

  it("rejects a remote project", () => {
    const remote = ['API_URL="https://x.supabase.co"', ...output.slice(1)];
    expect(() => parseStatus(remote.join("\n"))).toThrow(
      /only a local Supabase/,
    );
  });
});
