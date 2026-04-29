import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/tasks/", "/goals/", "/insights/", "/review/", "/settings/"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
