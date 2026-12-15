import { describe, expect, it } from "vitest";

import { hasUtf8Bom, toCsv } from "@/lib/csv";

describe("toCsv", () => {
  it("préfixe un BOM UTF-8", () => {
    const csv = toCsv(["a", "b"], [["1", "deux, trois"]]);
    expect(hasUtf8Bom(csv)).toBe(true);
    expect(csv).toContain("a,b");
    expect(csv).toContain('"deux, trois"');
  });
});
