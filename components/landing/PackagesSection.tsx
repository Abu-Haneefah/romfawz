import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { siteMedia } from "@/lib/site-media";
import { PackagesGrid, type LandingPackage } from "@/components/landing/PackagesGrid";

const fallback: LandingPackage[] = [
  { id: "hajj-preview", type: "hajj", season: "Hajj season", title: "A guided Hajj journey", description: "A considered itinerary with support from preparation through your return.", duration: "Dates and duration confirmed with each departure", image_url: siteMedia.goldenFlight.src, inclusions: ["Registration guidance", "Visa assistance", "Stay and meal coordination", "Group guidance"], price: 0, currency: "NGN" },
  { id: "umrah-preview", type: "umrah", season: "Umrah departures", title: "An Umrah journey, at your pace", description: "Flexible travel support shaped around your preferred period and needs.", duration: "Flexible departure options", image_url: siteMedia.lodging.src, inclusions: ["Registration guidance", "Visa assistance", "Accommodation support", "Transport coordination"], price: 0, currency: "NGN" },
];

async function LivePackages() {
  await connection();
  let packages = fallback;
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    try {
      const supabase = await createClient();
      const { data } = await supabase.from("packages").select("id,type,title,description,price,currency,pricing_mode,pricing_tiers,discount_percent,original_price,start_date,end_date,duration_days,inclusions,image_url").eq("is_active", true).order("start_date", { ascending: true, nullsFirst: false });
      if (data?.length) packages = data.map((item) => ({
        id: item.id,
        type: item.type,
        season: item.type === "hajj" ? "Hajj season" : "Umrah departures",
        title: item.title,
        description: item.description || "",
        duration: item.duration_days ? `${item.duration_days} days` : item.start_date && item.end_date ? `${item.start_date} – ${item.end_date}` : "Dates shared on enquiry",
        image_url: item.image_url || (item.type === "hajj" ? siteMedia.goldenFlight.src : siteMedia.lodging.src),
        inclusions: Array.isArray(item.inclusions) ? item.inclusions.filter((value): value is string => typeof value === "string") : [],
        price: Number(item.price), currency: item.currency || "NGN", discountPercent: Number(item.discount_percent || 0), originalPrice: Number(item.original_price || 0),
      }));
      else if (data && data.length === 0) packages = [];
    } catch { /* Keep the preview packages visible until Supabase is configured. */ }
  }
  return <PackagesGrid packages={packages} />;
}

export function PackagesSection() {
  return <Suspense fallback={<PackagesGrid packages={fallback} />}><LivePackages /></Suspense>;
}
