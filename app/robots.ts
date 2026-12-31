import type { MetadataRoute } from "next";
import { publicSiteUrl } from "@/lib/search-metadata";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/dashboard", "/auth/", "/api/", "/login", "/signup"] },
    sitemap: `${publicSiteUrl}/sitemap.xml`,
  };
}
