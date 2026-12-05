import { describe, expect, it } from "vitest";

import { currentPeriodKey, startOfUtcDay } from "./period";

describe("period helpers", () => {
  it("currentPeriodKey format YYYY-MM", () => {
    expect(currentPeriodKey(new Date("2026-12-05T12:00:00Z"))).toMatch(/^\d{4}-\d{2}$/);
  });

  it("startOfUtcDay tronque à minuit UTC", () => {
    const d = startOfUtcDay(new Date("2026-12-05T15:30:00Z"));
    expect(d.toISOString()).toBe("2026-12-05T00:00:00.000Z");
  });
});
