"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function signInAdmin(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    redirect("/admin/login?error=configuration");
  }
  if (!email || !password) redirect("/admin/login?error=credentials");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) redirect("/admin/login?error=credentials");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  if (profile?.role !== "super_admin") {
    await supabase.auth.signOut();
    redirect("/admin/login?error=unauthorized");
  }
  await supabase.from("activity_logs").insert({ actor_id: data.user.id, action: "admin_signed_in", entity: "profile", entity_id: data.user.id });
  redirect("/admin?toast=login");
}
