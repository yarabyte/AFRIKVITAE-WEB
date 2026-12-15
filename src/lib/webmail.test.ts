import { describe, expect, it } from "vitest";

import { extractEmailDomain, isPublicWebmail } from "./webmail";

describe("webmail", () => {
  it("extrait le domaine", () => {
    expect(extractEmailDomain("jp.kamga@Ingenierie-CM.org")).toBe("ingenierie-cm.org");
    expect(extractEmailDomain("invalid")).toBeNull();
  });

  it("détecte les webmails grand public", () => {
    expect(isPublicWebmail("amina@gmail.com")).toBe(true);
    expect(isPublicWebmail("boss@outlook.fr")).toBe(true);
    expect(isPublicWebmail("rh@entreprise.cm")).toBe(false);
  });
});
