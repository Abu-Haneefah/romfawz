import Link from "next/link";
import { Bell, CheckCircle2, Megaphone } from "lucide-react";
import { MarkAllNotificationsButton } from "@/components/dashboard/MarkAllNotificationsButton";
import { markPilgrimNotificationRead } from "@/app/dashboard/actions";
import { requirePilgrimProgress } from "@/lib/pilgrim";

export default async function PilgrimAnnouncementsPage() {
  const { supabase, user } = await requirePilgrimProgress(50);
  const [{ data: notifications }, { data: announcements }] = await Promise.all([
    supabase.from("notifications").select("id,title,body,entity,entity_id,read_at,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(100),
    supabase.from("announcements").select("id,title,body,created_at").order("created_at", { ascending: false }).limit(30),
  ]);
  const unreadCount = notifications?.filter((item) => !item.read_at).length ?? 0;

  return <div className="space-y-6">
    <div><p className="text-[10px] font-semibold uppercase tracking-[.19em] text-[#9c7835]">Updates</p><h1 className="mt-2 font-heading text-2xl font-semibold text-[#33251c] sm:text-3xl">Announcements</h1><p className="mt-2 text-sm text-[#806e5e]">Messages from the Romfawz team and the latest travel information.</p><Link href="/dashboard/notifications" className="mt-3 inline-flex text-xs font-semibold text-[#28735f] hover:underline">Open your full notification inbox</Link></div>
    <section className="overflow-hidden rounded-2xl border border-[#e9dfd1] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eee7dd] p-5"><div className="flex items-center gap-2"><Bell size={17} className="text-[#947331]" /><h2 className="font-heading text-base font-semibold">Your notifications</h2><span className="rounded-full bg-[#f5f0e6] px-2 py-1 text-[9px] font-bold text-[#80632b]">{unreadCount} unread</span></div><MarkAllNotificationsButton unreadCount={unreadCount} /></div>
      {notifications?.length ? <div className="divide-y divide-[#f0ebe4]">{notifications.map((item) => <article key={item.id} className="flex gap-3 p-4 sm:px-5"><span className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl ${item.read_at ? "bg-[#f6f1e9] text-[#9b8977]" : "bg-[#f4eddf] text-[#947331]"}`}><Bell size={15} /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-xs font-semibold text-[#423226]">{item.title}</h3><time className="text-[9px] text-[#998876]">{new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.created_at))}</time></div><p className="mt-1 text-xs leading-5 text-[#786757]">{item.body}</p>{!item.read_at && <form action={markPilgrimNotificationRead} className="mt-2"><input type="hidden" name="id" value={item.id} /><button type="submit" className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#28735f]">Mark as read <CheckCircle2 size={12} /></button></form>}</div></article>)}</div> : <p className="p-6 text-xs text-[#806e5e]">You don’t have any notifications yet.</p>}
    </section>
    <section className="overflow-hidden rounded-2xl border border-[#e9dfd1] bg-white"><div className="flex items-center gap-2 border-b border-[#eee7dd] p-5"><Megaphone size={17} className="text-[#947331]" /><h2 className="font-heading text-base font-semibold">Travel announcements</h2></div>{announcements?.length ? <div className="divide-y divide-[#f0ebe4]">{announcements.map((item) => <article id={`announcement-${item.id}`} key={item.id} className="scroll-mt-24 p-4 sm:px-5"><div className="flex flex-wrap items-start justify-between gap-2"><h3 className="text-sm font-semibold text-[#423226]">{item.title}</h3><time className="text-[9px] text-[#998876]">{new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(new Date(item.created_at))}</time></div><p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-[#786757]">{item.body}</p></article>)}</div> : <p className="p-6 text-xs text-[#806e5e]">No announcements are available yet.</p>}</section>
  </div>;
}
