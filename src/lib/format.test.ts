import { describe, expect, it } from "vitest";

import { formatDateDouala, formatXAF } from "./format";

describe("formatXAF", () => {
  it("formate 45000 avec espace fine insécable et suffixe FCFA", () => {
    expect(formatXAF(45000)).toBe("45\u202f000 FCFA");
  });

  it("formate 0", () => {
    expect(formatXAF(0)).toBe("0 FCFA");
  });
});

describe("formatDateDouala", () => {
  it("formate une date en fuseau Africa/Douala", () => {
    // 2024-06-15T12:00:00Z → après-midi à Douala (UTC+1)
    const formatted = formatDateDouala("2024-06-15T12:00:00.000Z");
    expect(formatted).toMatch(/15/);
    expect(formatted).toMatch(/juin/i);
    expect(formatted).toMatch(/2024/);
  });

  it("accepte un objet Date", () => {
    const formatted = formatDateDouala(new Date("2024-01-02T10:00:00.000Z"), {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
    expect(formatted).toBe("02/01/2024");
  });
});
