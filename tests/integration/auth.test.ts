import { randomUUID } from "node:crypto";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { NextRequest } from "next/server";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  inject,
  it,
  vi,
} from "vitest";

import { signIn } from "@/features/auth/service";
import type { Database } from "@/lib/database.types";
import { proxy } from "@/proxy";

import {
  createAdminClient,
  createAnonClient,
  createTestUser,
  type TestUser,
} from "./clients";

const admin = createAdminClient();
let alice: TestUser;

beforeAll(async () => {
  alice = await createTestUser(admin);
});

afterAll(async () => {
  if (alice) await admin.auth.admin.deleteUser(alice.id);
});

describe("signIn", () => {
  it("accepts the right password", async () => {
    const { email, password } = alice;
    expect(await signIn(createAnonClient(), { email, password })).toEqual({
      ok: true,
      data: null,
    });
  });

  it("does not reveal whether an account exists", async () => {
    const password = randomUUID();
    const wrongPassword = await signIn(createAnonClient(), {
      email: alice.email,
      password,
    });
    const unknownAccount = await signIn(createAnonClient(), {
      email: `nobody-${randomUUID()}@example.test`,
      password,
    });
    expect(wrongPassword).toMatchObject({
      ok: false,
      error: { code: "invalid_credentials" },
    });
    expect(unknownAccount).toEqual(wrongPassword);
  });

  it("reports an unreachable auth server as such", async () => {
    // Port 1 is never in use, so the connection is refused.
    const offline: SupabaseClient<Database> = createClient(
      "http://127.0.0.1:1",
      "key",
      { auth: { persistSession: false } },
    );
    expect(
      await signIn(offline, { email: alice.email, password: "x" }),
    ).toMatchObject({ ok: false, error: { code: "unavailable" } });
  });
});

describe("proxy", () => {
  const PREFIX = "base64-";
  type StoredSession = {
    access_token: string;
    refresh_token: string;
    expires_at: number;
  };
  let cookieName: string;

  /** Signs in the way the app does and returns the resulting session. */
  async function signInWithCookies(): Promise<StoredSession> {
    const jar = new Map<string, string>();
    const { url, publishableKey } = inject("supabase");
    const client = createServerClient(url, publishableKey, {
      cookies: {
        getAll: () => [...jar].map(([name, value]) => ({ name, value })),
        setAll: (cookies) =>
          cookies.forEach(({ name, value }) => jar.set(name, value)),
      },
    });
    const { email, password } = alice;
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;

    // Large sessions are split into "<name>.0", "<name>.1", ...
    const names = [...jar.keys()].sort();
    cookieName = names[0]!.replace(/\.\d+$/, "");
    const value = names.map((name) => jar.get(name)).join("");
    return JSON.parse(
      Buffer.from(value.slice(PREFIX.length), "base64url").toString(),
    ) as StoredSession;
  }

  function requestNotes(session?: StoredSession): NextRequest {
    const request = new NextRequest("http://localhost:3000/notes");
    if (session) {
      const json = JSON.stringify(session);
      request.cookies.set(
        cookieName,
        PREFIX + Buffer.from(json).toString("base64url"),
      );
    }
    return request;
  }

  // Vitest resets stubbed variables before each test.
  beforeEach(() => {
    const { url, publishableKey } = inject("supabase");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", url);
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", publishableKey);
  });

  it("sends visitors to the login page", async () => {
    const response = await proxy(requestNotes());
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/login",
    );
  });

  it("lets a signed-in user through", async () => {
    const response = await proxy(requestNotes(await signInWithCookies()));
    expect(response.headers.get("location")).toBeNull();
    expect(response.cookies.getAll()).toEqual([]);
  });

  it("refreshes an expired session for the page and the browser", async () => {
    const session = await signInWithCookies();
    const request = requestNotes({
      ...session,
      expires_at: Math.floor(Date.now() / 1000) - 60,
    });
    const before = request.cookies.toString();

    const response = await proxy(request);

    expect(response.headers.get("location")).toBeNull();
    expect(request.cookies.toString()).not.toBe(before);
    expect(response.headers.get("cache-control")).toContain("no-store");

    const written = response.cookies.getAll().filter((c) => c.value !== "");
    expect(written.length).toBeGreaterThan(0);
    for (const cookie of written) {
      expect(cookie).toMatchObject({ httpOnly: true, sameSite: "lax" });
      expect(request.cookies.get(cookie.name)?.value).toBe(cookie.value);
    }
  });

  it("rejects a session whose token was tampered with", async () => {
    const session = await signInWithCookies();
    const [header, payload, signature] = session.access_token.split(".");
    const claims = JSON.parse(Buffer.from(payload!, "base64url").toString());
    const forged = Buffer.from(
      JSON.stringify({ ...claims, sub: randomUUID() }),
    ).toString("base64url");

    const response = await proxy(
      requestNotes({
        ...session,
        access_token: [header, forged, signature].join("."),
      }),
    );
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/login",
    );
  });
});
