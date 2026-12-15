import type { MetadataRoute } from "next";

import { listPublicOffers } from "@/server/services/candidate-offers.service";

const STATIC_ROUTES = [
  "",
  "/offres",
  "/tarifs",
  "/mentions-legales",
  "/confidentialite",
  "/cgu",
] as const;

async function collectPublicOfferIds(): Promise<string[]> {
  const ids: string[] = [];
  let cursor: string | undefined;
  try {
    for (let page = 0; page < 50; page += 1) {
      const result = await listPublicOffers({
        limit: 50,
        ...(cursor ? { cursor } : {}),
      });
      for (const item of result.items) {
        ids.push(item.id);
      }
      if (!result.nextCursor) break;
      cursor = result.nextCursor;
    }
  } catch {
    return ids;
  }
  return ids;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.APP_URL ?? "http://localhost:3000";
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((path) => ({
    url: `${base}${path || "/"}`,
    lastModified: now,
    changeFrequency: path === "" || path === "/offres" ? "daily" : "monthly",
    priority: path === "" ? 1 : path === "/offres" || path === "/tarifs" ? 0.8 : 0.4,
  }));

  const offerIds = await collectPublicOfferIds();
  const offerEntries: MetadataRoute.Sitemap = offerIds.map((id) => ({
    url: `${base}/offres/${id}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  return [...staticEntries, ...offerEntries];
}
