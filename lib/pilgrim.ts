import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { PilgrimDocumentPaths, PilgrimFormData } from "@/lib/pilgrim-profile";

export async function requirePilgrim() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("id,full_name,phone,country,passport_number,date_of_birth,avatar_url,role").eq("id", user.id).maybeSingle();
  if (profile?.role === "super_admin") redirect("/admin");
  if (!profile) redirect("/login?error=configuration");
  const { data: pilgrimProfile } = await supabase.from("pilgrim_profiles").select("form_data,document_paths,completion_percent,status,updated_at,review_note").eq("user_id", user.id).maybeSingle();
  return { supabase, user, profile, pilgrimProfile: {
    formData: (pilgrimProfile?.form_data || {}) as PilgrimFormData,
    documentPaths: (pilgrimProfile?.document_paths || {}) as PilgrimDocumentPaths,
    completion: pilgrimProfile?.completion_percent ?? 0,
    status: pilgrimProfile?.status ?? "draft",
    reviewNote: pilgrimProfile?.review_note ?? null,
  } };
}

export async function requireCompletePilgrim() {
  const pilgrim = await requirePilgrim();
  if (pilgrim.pilgrimProfile.completion !== 100 || !["pending_approval", "approved"].includes(pilgrim.pilgrimProfile.status)) redirect("/dashboard/profile?required=complete");
  return pilgrim;
}

export async function requirePilgrimProgress(minimum: number) {
  const pilgrim = await requirePilgrim();
  if (pilgrim.pilgrimProfile.completion < minimum) redirect("/dashboard/profile?required=progress");
  return pilgrim;
}
