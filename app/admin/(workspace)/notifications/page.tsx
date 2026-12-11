import { AdminNotificationInbox } from "@/components/admin/AdminNotificationInbox";
import { requireSuperAdmin } from "@/lib/admin";

export default async function AdminNotificationsPage() {
  const { supabase, user } = await requireSuperAdmin();
  const [{ data: notifications }, { count: unreadCount }] = await Promise.all([
    supabase.from("notifications").select("id,title,body,entity,entity_id,read_at,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(100),
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("read_at", null),
  ]);
  return <AdminNotificationInbox items={notifications ?? []} unreadCount={unreadCount ?? 0} />;
}
