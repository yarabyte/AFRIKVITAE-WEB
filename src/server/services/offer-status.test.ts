import { describe, expect, it } from "vitest";

import { ConflictError } from "@/server/http/errors";
import { assertOfferTransition, canPublishFrom, offerBadgeFr } from "./offer-status";

describe("offer state machine", () => {
  it("autorise DRAFT → PUBLISHED et DRAFT → PENDING_REVIEW", () => {
    expect(() => assertOfferTransition("DRAFT", "PUBLISHED")).not.toThrow();
    expect(() => assertOfferTransition("DRAFT", "PENDING_REVIEW")).not.toThrow();
  });

  it("autorise PUBLISHED → SUSPENDED | CLOSED | EXPIRED", () => {
    expect(() => assertOfferTransition("PUBLISHED", "SUSPENDED")).not.toThrow();
    expect(() => assertOfferTransition("PUBLISHED", "CLOSED")).not.toThrow();
    expect(() => assertOfferTransition("PUBLISHED", "EXPIRED")).not.toThrow();
  });

  it("refuse CLOSED → PUBLISHED", () => {
    expect(() => assertOfferTransition("CLOSED", "PUBLISHED")).toThrow(ConflictError);
  });

  it("refuse EXPIRED → DRAFT", () => {
    expect(() => assertOfferTransition("EXPIRED", "DRAFT")).toThrow(ConflictError);
  });

  it("refuse DRAFT → SUSPENDED", () => {
    expect(() => assertOfferTransition("DRAFT", "SUSPENDED")).toThrow(ConflictError);
  });

  it("canPublishFrom DRAFT et SUSPENDED seulement", () => {
    expect(canPublishFrom("DRAFT")).toBe(true);
    expect(canPublishFrom("SUSPENDED")).toBe(true);
    expect(canPublishFrom("PUBLISHED")).toBe(false);
    expect(canPublishFrom("CLOSED")).toBe(false);
  });

  it("badge Confidentielle pour PUBLISHED + CONFIDENTIAL", () => {
    expect(offerBadgeFr("PUBLISHED", "CONFIDENTIAL")).toBe("Confidentielle");
    expect(offerBadgeFr("PUBLISHED", "PUBLIC_TARGETED")).toBe("Active");
  });
});
