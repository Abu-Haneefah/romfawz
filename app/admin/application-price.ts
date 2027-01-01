"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSuperAdmin } from "@/lib/admin";

export async function setApplicationPrice(id: string, amount: string) {
  const { supabase } = await requireSuperAdmin();
  if (!z.string().uuid().safeParse(id).success || !/^\d+(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0 || Number(amount) >= 10000000000) return { ok: false };
  const { count, error: countError } = await supabase.from("payments").select("id", { count: "exact", head: true }).eq("application_id", id);
  if (countError || count) return { ok: false };
  const { data: application, error } = await supabase.from("applications").update({ agreed_price: Number(amount) }).eq("id", id).select("user_id").maybeSingle();
  if (error || !application) return { ok: false };
  await supabase.from("notifications").insert({ user_id: application.user_id, title: "Program price confirmed", body: "Romfawz has confirmed your program price. Open your application to review the amount and make a payment.", entity: "application", entity_id: id });
  revalidatePath("/admin/applications");
  revalidatePath(`/dashboard/applications/${id}`);
  revalidatePath(`/dashboard/applications/${id}/pay`);
  return { ok: true };
}
