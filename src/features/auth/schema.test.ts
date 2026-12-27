import { describe, expect, it } from "vitest";

import { credentialsSchema } from "./schema";

const valid = { email: "alice@example.test", password: "secret" };

describe("credentialsSchema", () => {
  it("accepts credentials and trims the email address only", () => {
    expect(
      credentialsSchema.parse({
        email: " alice@example.test ",
        password: " secret ",
      }),
    ).toEqual({ email: "alice@example.test", password: " secret " });
  });

  it.each([
    [{ ...valid, email: "alice" }, "email"],
    [{ ...valid, email: "" }, "email"],
    [{ ...valid, password: "" }, "password"],
    [{ ...valid, password: null }, "password"],
  ])("rejects %o", (input, field) => {
    const result = credentialsSchema.safeParse(input);
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual([field]);
  });
});
