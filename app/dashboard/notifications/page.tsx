import { CustomerNotificationInbox } from "@/components/dashboard/CustomerNotificationInbox";
import { requirePilgrimProgress } from "@/lib/pilgrim";

export default async function PilgrimNotificationsPage() {
  const { supabase, user } = await requirePilgrimProgress(0);
  const [{ data: notifications }, { count: unreadCount }] = await Promise.all([
    supabase.from("notifications").select("id,title,body,entity,entity_id,read_at,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(100),
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("read_at", null),
  ]);
  return <CustomerNotificationInbox items={notifications ?? []} unreadCount={unreadCount ?? 0} />;
}
