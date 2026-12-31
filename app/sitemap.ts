import type { MetadataRoute } from "next";
import { publicSiteUrl } from "@/lib/search-metadata";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const home: MetadataRoute.Sitemap = [{ url: publicSiteUrl, changeFrequency: "weekly", priority: 1 }];
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return home;

  try {
    const endpoint = new URL("/rest/v1/packages", url);
    endpoint.search = new URLSearchParams({ select: "id,updated_at", is_active: "eq.true" }).toString();
    const response = await fetch(endpoint, { headers: { apikey: key }, next: { revalidate: 3600 } });
    if (!response.ok) return home;
    const programs: Array<{ id: string; updated_at: string | null }> = await response.json();
    return [...home, ...programs.filter((program) => /^[0-9a-f-]{36}$/i.test(program.id)).map((program) => ({
      url: `${publicSiteUrl}/programs/${program.id}`,
      ...(program.updated_at ? { lastModified: program.updated_at } : {}),
    }))];
  } catch {
    return home;
  }
}
