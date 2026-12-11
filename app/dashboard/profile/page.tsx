import { Suspense } from "react";
import { PilgrimProfileForm } from "@/components/dashboard/PilgrimProfileForm";
import { requirePilgrim } from "@/lib/pilgrim";
import { ProfileConversation, type ProfileMessage } from "@/components/dashboard/ProfileConversation";

export default async function PilgrimProfilePage({ searchParams }: { searchParams: Promise<{ package?: string; payment_plan?: string; installments?: string }> }) {
  const query = await searchParams;
  const { supabase, user, profile, pilgrimProfile } = await requirePilgrim();
  const { data: messages } = await supabase.from("pilgrim_profile_messages").select("id,user_id,author_id,author_role,body,created_at").eq("user_id", user.id).order("created_at", { ascending: true });
  const initial = { ...pilgrimProfile.formData };
  if (!initial.full_name && profile.full_name) initial.full_name = profile.full_name;
  if (!initial.phone && profile.phone) initial.phone = profile.phone;
  if (!initial.nationality && profile.country) initial.nationality = profile.country;
  if (!initial.passport_number && profile.passport_number) initial.passport_number = profile.passport_number;
  if (!initial.date_of_birth && profile.date_of_birth) initial.date_of_birth = profile.date_of_birth;
  const returnToProgram = query.package && /^[0-9a-f-]{36}$/i.test(query.package) ? `/dashboard/packages/${encodeURIComponent(query.package)}?register=1&payment_plan=${query.payment_plan === "installments" ? "installments" : "full"}&installments=${Math.max(2, Math.min(12, Number(query.installments) || 4))}` : null;
  return <div className="mx-auto max-w-4xl space-y-5"><div><p className="text-[10px] font-semibold uppercase tracking-[.19em] text-[#9c7835]">Profile & passport</p><h1 className="mt-2 font-heading text-2xl font-semibold text-[#33251c] sm:text-3xl">Hajj &amp; Umrah application form</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[#806e5e]">Complete the sections below when you have the details. Save a draft to continue later. At 50% you can browse program details; after a complete submission you can use your dashboard while the Romfawz team reviews your profile.</p></div>{returnToProgram && <section className="flex flex-col gap-3 rounded-2xl border border-[#eadfce] bg-white p-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-semibold text-[#443326]">Returning to your program registration</p><p className="mt-1 text-xs text-[#806e5e]">Your program and payment plan selection are ready. Complete your profile, then come back to confirm registration.</p></div><a href={returnToProgram} className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#2b1810] px-4 text-xs font-semibold text-white">Return to program</a></section>}<Suspense fallback={<div className="h-36 animate-pulse rounded-2xl bg-white" />}><PilgrimProfileForm userId={user.id} email={user.email || ""} initialData={initial} initialDocuments={pilgrimProfile.documentPaths} initialStatus={pilgrimProfile.status} reviewNote={pilgrimProfile.reviewNote} /></Suspense><ProfileConversation userId={user.id} currentUserId={user.id} initialMessages={(messages ?? []) as ProfileMessage[]} /></div>;
}
