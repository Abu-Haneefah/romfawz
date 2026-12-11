import { notFound } from "next/navigation";
import { ProgramDetailsView, type ProgramDetails } from "@/components/dashboard/ProgramDetailsView";
import { requirePilgrimProgress } from "@/lib/pilgrim";
import { siteMedia } from "@/lib/site-media";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ register?: string; payment_plan?: string; installments?: string }> };

export default async function DashboardProgramDetails({ params, searchParams }: Props) {
  const [{ supabase, user, pilgrimProfile }, { id }, query] = await Promise.all([requirePilgrimProgress(50), params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data } = await supabase.from("packages").select("id,type,title,description,price,currency,start_date,end_date,duration_days,capacity,inclusions,image_url").eq("id", id).eq("is_active", true).maybeSingle();
  if (!data) notFound();
  const program: ProgramDetails = {
    ...data,
    price: Number(data.price),
    currency: data.currency || "NGN",
    inclusions: Array.isArray(data.inclusions) ? data.inclusions.filter((value): value is string => typeof value === "string") : [],
    image_url: data.image_url || (data.type === "hajj" ? siteMedia.goldenFlight.src : siteMedia.lodging.src),
  };
  const canRegister = pilgrimProfile.completion === 100 && ["pending_approval", "approved"].includes(pilgrimProfile.status);
  return <ProgramDetailsView program={program} returnHref="/dashboard/packages" returnLabel="Back to programs" isAuthenticated={Boolean(user)} canRegister={canRegister} returning={query.register === "1"} paymentPlan={query.payment_plan === "installments" ? "installments" : "full"} installments={Math.max(2, Math.min(12, Number(query.installments) || 4))} />;
}
