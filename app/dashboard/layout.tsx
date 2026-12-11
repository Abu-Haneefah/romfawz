import { CustomerShell } from "@/components/dashboard/CustomerShell";
import { requirePilgrim } from "@/lib/pilgrim";

export default async function PilgrimDashboardLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user, profile, pilgrimProfile } = await requirePilgrim();
  const initial = pilgrimProfile.formData;
  const complete = pilgrimProfile.completion === 100 && ["pending_approval", "approved"].includes(pilgrimProfile.status);
  const photoPath = pilgrimProfile.documentPaths.pilgrim_photo;
  const { data: signedPhoto } = photoPath ? await supabase.storage.from("documents").createSignedUrl(photoPath, 3600) : { data: null };
  const [{ data: notificationRows }, { count: unreadCount }] = await Promise.all([
    supabase.from("notifications").select("id,title,body,entity,entity_id,read_at,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(8),
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("read_at", null),
  ]);
  return <CustomerShell user={{ id: user.id, email: user.email || "", name: String(initial.full_name || profile.full_name || user.email || "Pilgrim"), avatar: signedPhoto?.signedUrl || profile.avatar_url }} completion={pilgrimProfile.completion} profileComplete={complete} notifications={notificationRows || []} unreadNotificationCount={unreadCount || 0}>{children}</CustomerShell>;
}
