import { connection } from "next/server";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { JourneyCarouselSection, type GallerySlide } from "@/components/landing/JourneyCarouselSection";

async function LiveGallery() {
  await connection();
  let slides: GallerySlide[] | undefined;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("homepage_gallery").select("id,image_url,title,description").eq("is_published", true).order("sort_order").order("created_at");
    if (!error && data) {
      slides = data as GallerySlide[];
    }
  } catch {
    // Keep the original gallery available if the database is unavailable.
  }
  if (slides && !slides.length) return null;
  return <JourneyCarouselSection slides={slides} />;
}

export function HomeJourneyGallery() {
  return <Suspense fallback={<JourneyCarouselSection />}><LiveGallery /></Suspense>;
}
