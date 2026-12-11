import { AdminShell } from "@/components/admin/AdminShell";
import { requireSuperAdmin } from "@/lib/admin";
import { connection } from "next/server";

export default async function AdminWorkspaceLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const { profile, user, supabase } = await requireSuperAdmin();
  const [{ data: notifications }, { count: unreadCount }, { count: pendingPilgrimReviewCount }] = await Promise.all([
    supabase.from("notifications").select("id,title,body,entity,entity_id,read_at,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(8),
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("read_at", null),
    supabase.from("pilgrim_profiles").select("user_id", { count: "exact", head: true }).eq("status", "pending_approval").eq("completion_percent", 100),
  ]);
  return <AdminShell profile={{ ...profile, email: user.email }} notifications={notifications ?? []} unreadNotificationCount={unreadCount ?? 0} pendingPilgrimReviewCount={pendingPilgrimReviewCount ?? 0}>{children}</AdminShell>;
}
