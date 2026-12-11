import { Megaphone } from "lucide-react";
import { AnnouncementForm } from "@/components/admin/AnnouncementForm";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { deleteAnnouncement } from "@/app/admin/actions";
import { requireSuperAdmin } from "@/lib/admin";

export default async function AnnouncementsPage() {
  const { supabase } = await requireSuperAdmin();
  const { data, error } = await supabase.from("announcements").select("id,title,body,created_at").order("created_at", { ascending: false }).limit(50);
  return <div className="space-y-6">
    <div><p className="text-[10px] font-semibold uppercase tracking-[.19em] text-[#9c7835]">Admin workspace</p><div className="mt-2 flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-[#f1e7d6] text-[#947331]"><Megaphone size={19} /></span><h1 className="font-heading text-2xl font-semibold">Announcements</h1></div><p className="mt-2 text-sm text-[#806e5e]">Share important travel updates with pilgrims.</p></div>
    <AnnouncementForm />
    <section className="space-y-3"><div><h2 className="font-heading text-base font-semibold">Recent announcements</h2><p className="mt-1 text-xs text-[#897767]">The latest messages published to pilgrim accounts.</p></div>{error ? <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">Couldn’t load announcements. Apply the admin database migration first.</p> : data?.length ? data.map((item) => <article key={item.id} className="rounded-2xl border border-[#e9dfd1] bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0 flex-1"><h3 className="font-heading text-sm font-semibold text-[#423226]">{item.title}</h3><time className="mt-1 block text-[10px] text-[#998876]">{new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.created_at))}</time></div><ConfirmAction action={deleteAnnouncement} values={{ id: item.id }} label="Delete" title="Delete this announcement?" description="The announcement will be removed from the workspace. Notifications already delivered to pilgrims will remain in their accounts." tone="quiet" /></div><p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-[#786757]">{item.body}</p></article>) : <p className="rounded-2xl border border-[#e9dfd1] bg-white p-7 text-sm text-[#806e5e]">No announcements yet. Create one above to keep pilgrims informed.</p>}</section>
  </div>;
}
