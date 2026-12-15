import { describe, expect, it } from "vitest";

import {
  currentPeriodKey,
  doualaEndExclusive,
  doualaStartOfDay,
  resolveDashboardPeriod,
  startOfUtcDay,
} from "./period";

describe("period helpers", () => {
  it("currentPeriodKey format YYYY-MM", () => {
    expect(currentPeriodKey(new Date("2026-12-05T12:00:00Z"))).toMatch(/^\d{4}-\d{2}$/);
  });

  it("startOfUtcDay tronque à minuit UTC", () => {
    const d = startOfUtcDay(new Date("2026-12-05T15:30:00Z"));
    expect(d.toISOString()).toBe("2026-12-05T00:00:00.000Z");
  });

  it("doualaStartOfDay = minuit Douala (UTC+1)", () => {
    expect(doualaStartOfDay("2026-12-07").toISOString()).toBe("2026-12-06T23:00:00.000Z");
    expect(doualaEndExclusive("2026-12-07").toISOString()).toBe("2026-12-07T23:00:00.000Z");
  });

  it("resolveDashboardPeriod 7d inclus aujourd'hui Douala", () => {
    const period = resolveDashboardPeriod({
      preset: "7d",
      now: new Date("2026-12-07T10:00:00Z"),
    });
    expect(period.preset).toBe("7d");
    expect(period.toDate).toBe("2026-12-07");
    expect(period.fromDate).toBe("2026-12-01");
    expect(period.from.toISOString()).toBe("2026-11-30T23:00:00.000Z");
    expect(period.to.toISOString()).toBe("2026-12-07T23:00:00.000Z");
  });

  it("resolveDashboardPeriod custom refuse from > to", () => {
    expect(() =>
      resolveDashboardPeriod({
        preset: "custom",
        from: "2026-12-10",
        to: "2026-12-01",
      }),
    ).toThrow(/début/);
  });

  it("resolveDashboardPeriod custom refuse > 366 jours", () => {
    expect(() =>
      resolveDashboardPeriod({
        preset: "custom",
        from: "2025-01-01",
        to: "2026-12-31",
      }),
    ).toThrow(/366/);
  });
});
