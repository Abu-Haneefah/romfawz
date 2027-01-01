import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { hasBasicPilgrimInformation, type PilgrimDocumentPaths, type PilgrimFormData } from "@/lib/pilgrim-profile";

export async function requirePilgrim() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("id,full_name,phone,country,passport_number,date_of_birth,avatar_url,role").eq("id", user.id).maybeSingle();
  if (profile?.role === "super_admin") redirect("/admin");
  if (!profile) redirect("/login?error=configuration");
  const { data: pilgrimProfile } = await supabase.from("pilgrim_profiles").select("form_data,document_paths,completion_percent,status,updated_at,review_note").eq("user_id", user.id).maybeSingle();
  const formData = (pilgrimProfile?.form_data || {}) as PilgrimFormData;
  return { supabase, user, profile, pilgrimProfile: {
    basicComplete: hasBasicPilgrimInformation(formData, user.email),
    formData,
    documentPaths: (pilgrimProfile?.document_paths || {}) as PilgrimDocumentPaths,
    completion: pilgrimProfile?.completion_percent ?? 0,
    status: pilgrimProfile?.status ?? "draft",
    reviewNote: pilgrimProfile?.review_note ?? null,
  } };
}

export async function requireBasicPilgrim() {
  const pilgrim = await requirePilgrim();
  if (!pilgrim.pilgrimProfile.basicComplete) redirect("/dashboard/profile?required=basic");
  return pilgrim;
}

export async function requirePilgrimProgress(minimum: number) {
  const pilgrim = await requirePilgrim();
  if (pilgrim.pilgrimProfile.completion < minimum) redirect("/dashboard/profile?required=progress");
  return pilgrim;
}
