import { describe, expect, it } from "vitest";

import {
  deepLinkApplications,
  deepLinkContactRequests,
  deepLinkMessages,
  deepLinkOffers,
  deepLinkReports,
  isValidDeepLink,
} from "@/lib/deep-link";

describe("deepLink", () => {
  it("produit des liens afrikvitae:// valides", () => {
    const links = [
      deepLinkMessages("conv_1"),
      deepLinkOffers("offer_1"),
      deepLinkContactRequests("cr_1"),
      deepLinkContactRequests(),
      deepLinkApplications("app_1"),
      deepLinkReports("rep_1"),
    ];
    for (const link of links) {
      expect(isValidDeepLink(link)).toBe(true);
    }
  });

  it("rejette les schémas invalides", () => {
    expect(isValidDeepLink("https://afrikvitae.com/messages/1")).toBe(false);
    expect(isValidDeepLink("afrikvitae:/messages/1")).toBe(false);
    expect(isValidDeepLink(null)).toBe(false);
  });
});
