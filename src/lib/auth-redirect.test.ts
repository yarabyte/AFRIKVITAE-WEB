import { describe, expect, it } from "vitest";

import { parseSignupRole, resolvePostAuthPath, safeNextPath } from "./auth-redirect";

describe("auth-redirect", () => {
  it("parseSignupRole accepte FR et enum", () => {
    expect(parseSignupRole("candidat")).toBe("CANDIDATE");
    expect(parseSignupRole("RECRUITER")).toBe("RECRUITER");
    expect(parseSignupRole("autre")).toBeNull();
  });

  it("safeNextPath refuse les open redirects", () => {
    expect(safeNextPath("/espace-candidat")).toBe("/espace-candidat");
    expect(safeNextPath("//evil.com")).toBeNull();
    expect(safeNextPath("https://evil.com")).toBeNull();
  });

  it("resolvePostAuthPath selon rôle et onboarding", () => {
    expect(
      resolvePostAuthPath({
        user: { role: "CANDIDATE" } as never,
        onboardingComplete: true,
      }),
    ).toBe("/espace-candidat");
    expect(
      resolvePostAuthPath({
        user: { role: "RECRUITER" } as never,
        onboardingComplete: false,
      }),
    ).toBe("/inscription?role=recruteur");
    expect(
      resolvePostAuthPath({
        user: { role: "ADMIN" } as never,
        onboardingComplete: true,
      }),
    ).toBe("/admin");
  });
});
