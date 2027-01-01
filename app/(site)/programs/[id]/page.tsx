import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { hasBasicPilgrimInformation, type PilgrimFormData } from "@/lib/pilgrim-profile";
import { siteMedia } from "@/lib/site-media";
import { ProgramDetailsView, type ProgramDetails } from "@/components/dashboard/ProgramDetailsView";

async function getProgram(id: string): Promise<ProgramDetails | null> {
  const previews: Record<string, ProgramDetails> = {
    "hajj-preview": { id, type: "hajj", title: "A guided Hajj journey", description: "A considered itinerary with support from preparation through your return. Speak with our team to learn about the departure, services, and current pricing.", price: 0, currency: "NGN", start_date: null, end_date: null, duration_days: null, capacity: null, inclusions: ["Registration guidance", "Visa assistance", "Stay and meal coordination", "Group guidance"], image_url: siteMedia.goldenFlight.src },
    "umrah-preview": { id, type: "umrah", title: "An Umrah journey, at your pace", description: "Flexible travel support shaped around your preferred period and needs. Speak with our team to learn about the departure, services, and current pricing.", price: 0, currency: "NGN", start_date: null, end_date: null, duration_days: null, capacity: null, inclusions: ["Registration guidance", "Visa assistance", "Accommodation support", "Transport coordination"], image_url: siteMedia.lodging.src },
  };
  if (previews[id]) return previews[id];
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("packages").select("id,type,title,description,price,currency,pricing_mode,pricing_tiers,discount_percent,original_price,image_urls,start_date,end_date,duration_days,capacity,inclusions,image_url").eq("id", id).eq("is_active", true).maybeSingle();
    if (!data) return null;
    return {
      ...data,
      price: Number(data.price),
      currency: data.currency || "NGN",
      inclusions: Array.isArray(data.inclusions) ? data.inclusions.filter((value): value is string => typeof value === "string") : [],
      image_url: data.image_url || (data.type === "hajj" ? siteMedia.goldenFlight.src : siteMedia.lodging.src),
    };
  } catch {
    return null;
  }
}

export default function ProgramDetailsPage(props: PageProps<"/programs/[id]">) {
  return <Suspense fallback={<main className="grid min-h-screen place-items-center bg-[#f7f2e9] px-5 text-center text-sm text-[#806e5e]" role="status">Loading program details…</main>}><ProgramDetailsContent {...props} /></Suspense>;
}

async function ProgramDetailsContent({ params, searchParams }: PageProps<"/programs/[id]">) {
  await connection();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const program = await getProgram(id);
  if (!program) notFound();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: pilgrim } = user ? await supabase.from("pilgrim_profiles").select("form_data").eq("user_id", user.id).maybeSingle() : { data: null };
  const canRegister = Boolean(user && pilgrim && hasBasicPilgrimInformation(pilgrim.form_data as PilgrimFormData || {}, user?.email));
  return <main><ProgramDetailsView program={program} returnHref="/#packages" returnLabel="Back to programs" isAuthenticated={Boolean(user)} canRegister={canRegister} returning={query.register === "1"} paymentPlan={query.payment_plan === "installments" ? "installments" : "full"} installments={Math.max(2, Math.min(12, Number(query.installments) || 4))} /></main>;
}
