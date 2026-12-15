import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.APP_URL ?? "http://localhost:3000";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/offres", "/tarifs", "/mentions-legales", "/confidentialite", "/cgu"],
        disallow: ["/espace-candidat", "/espace-recruteur", "/admin", "/api", "/dev"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
