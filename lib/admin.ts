import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function getSuperAdmin() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return null;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("id, full_name, avatar_url, role, phone, country, passport_number, date_of_birth").eq("id", user.id).maybeSingle();
  if (profile?.role !== "super_admin") return null;
  return { supabase, user, profile };
}

export async function requireSuperAdmin() {
  const admin = await getSuperAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}
