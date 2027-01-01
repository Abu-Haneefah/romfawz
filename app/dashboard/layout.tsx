import { Suspense } from "react";
import { CustomerShell } from "@/components/dashboard/CustomerShell";
import { requirePilgrim } from "@/lib/pilgrim";

function DashboardLoading() {
  return <div className="grid min-h-screen place-items-center bg-[#f7f2e9] px-5 text-center text-sm text-[#806e5e]" role="status">Loading your Romfawz dashboard…</div>;
}

export default function PilgrimDashboardLayout({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<DashboardLoading />}><PilgrimDashboardFrame>{children}</PilgrimDashboardFrame></Suspense>;
}

async function PilgrimDashboardFrame({ children }: { children: React.ReactNode }) {
  const { supabase, user, profile, pilgrimProfile } = await requirePilgrim();
  const initial = pilgrimProfile.formData;
  const complete = pilgrimProfile.completion === 100 && ["pending_approval", "approved"].includes(pilgrimProfile.status);
  const photoPath = pilgrimProfile.documentPaths.pilgrim_photo;
  const { data: signedPhoto } = photoPath ? await supabase.storage.from("documents").createSignedUrl(photoPath, 3600) : { data: null };
  const [{ data: notificationRows }, { count: unreadCount }] = await Promise.all([
    supabase.from("notifications").select("id,title,body,entity,entity_id,read_at,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(8),
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("read_at", null),
  ]);
  return <CustomerShell user={{ id: user.id, email: user.email || "", name: String(initial.full_name || profile.full_name || user.email || "Pilgrim"), avatar: signedPhoto?.signedUrl || profile.avatar_url }} completion={pilgrimProfile.completion} profileComplete={complete} basicComplete={pilgrimProfile.basicComplete} notifications={notificationRows || []} unreadNotificationCount={unreadCount || 0}>{children}</CustomerShell>;
}
