import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.APP_URL || "https://creatorkit.app";
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/features", "/pricing", "/download", "/privacy", "/terms", "/refund", "/contact"],
        disallow: ["/app", "/app/", "/admin", "/admin/", "/api/", "/auth/", "/signin", "/signup", "/forgot-password", "/reset-password", "/offline"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
