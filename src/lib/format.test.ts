import { expect, it } from "vitest";

import { formatDateTime } from "./format";

it("formats in German local time, in winter and in summer", () => {
  expect(formatDateTime("2026-01-05T23:30:00+00:00")).toBe("06.01.2026, 00:30");
  expect(formatDateTime("2026-07-05T12:00:00+00:00")).toBe("05.07.2026, 14:00");
});
