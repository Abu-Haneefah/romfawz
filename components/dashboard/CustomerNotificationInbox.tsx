"use client";

import { useRouter } from "next/navigation";
import { Activity, Bell, Check, CheckCheck, LoaderCircle, Megaphone, UserRound, Wallet } from "lucide-react";
import { useTransition } from "react";
import { markAllPilgrimNotificationsRead, markPilgrimNotificationReadById } from "@/app/dashboard/actions";
import { useToast } from "@/components/ui/ToastProvider";
import type { CustomerNotificationItem } from "@/components/dashboard/CustomerNotifications";

function hrefFor(item: CustomerNotificationItem) {
  if (item.entity === "application" && item.entity_id) return `/dashboard/applications/${item.entity_id}`;
  if (item.entity === "payment") return "/dashboard/payments";
  if (item.entity === "pilgrim_profile") return "/dashboard/profile";
  if (item.entity === "announcement" && item.entity_id) return `/dashboard/announcements#announcement-${item.entity_id}`;
  return "/dashboard/notifications";
}

function IconFor({ entity }: { entity: string | null }) {
  const Icon = entity === "announcement" ? Megaphone : entity === "payment" ? Wallet : entity === "pilgrim_profile" ? UserRound : entity === "application" ? Bell : Activity;
  return <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#f5edda] text-[#947331]"><Icon size={17} /></span>;
}

export function CustomerNotificationInbox({ items, unreadCount }: { items: CustomerNotificationItem[]; unreadCount: number }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const toast = useToast();

  function openItem(item: CustomerNotificationItem) {
    startTransition(async () => {
      if (!item.read_at) {
        const result = await markPilgrimNotificationReadById(item.id);
        if (!result.ok) { toast.error({ title: "Couldn’t update notification", description: "Please refresh and try again." }); return; }
      }
      router.push(hrefFor(item));
      router.refresh();
    });
  }

  function readAll() {
    startTransition(async () => {
      const result = await markAllPilgrimNotificationsRead();
      if (!result.ok) { toast.error({ title: "Couldn’t mark notifications as read", description: "Please try again." }); return; }
      toast.success({ title: "All caught up", description: "All notifications and announcements are marked as read." });
      router.refresh();
    });
  }

  return <div className="space-y-5">
    <div><p className="text-[10px] font-semibold uppercase tracking-[.19em] text-[#9c7835]">Your journey updates</p><h1 className="mt-2 font-heading text-2xl font-semibold text-[#33251c] sm:text-3xl">Notifications</h1><p className="mt-2 text-sm text-[#806e5e]">Announcements, payment updates, and messages about your profile and programs.</p></div>
    <section className="overflow-hidden rounded-2xl border border-[#e9dfd1] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eee7dd] p-5"><div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-[#f5edda] text-[#947331]"><Bell size={18} /></span><div><h2 className="font-heading text-base font-semibold">Your inbox</h2><p className="mt-1 text-xs text-[#897767]">Announcements are included here, too.</p></div></div><div className="flex items-center gap-2"><span className="rounded-full bg-[#f5f0e6] px-2.5 py-1.5 text-[10px] font-bold text-[#80632b]">{unreadCount} unread</span><button type="button" disabled={!unreadCount || pending} onClick={readAll} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#e5d8c7] px-3 text-[10px] font-semibold text-[#705b48] transition hover:bg-[#faf7f1] disabled:cursor-not-allowed disabled:opacity-45">{pending ? <LoaderCircle size={13} className="animate-spin" /> : <CheckCheck size={13} />} Read all</button></div></div>
      {items.length ? <ul className="divide-y divide-[#f0ebe4]">{items.map((item) => <li key={item.id}><button type="button" disabled={pending} onClick={() => openItem(item)} className={`flex w-full items-start gap-3 p-4 text-left transition hover:bg-[#fcfaf6] sm:px-5 ${item.read_at ? "" : "bg-[#fdfbf6]"}`}><IconFor entity={item.entity} /><span className="min-w-0 flex-1"><span className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm font-semibold text-[#423226]">{item.title}</strong><time className="text-[10px] text-[#998876]">{new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.created_at))}</time></span><span className="mt-1 block text-xs leading-5 text-[#786757]">{item.body}</span></span>{item.read_at ? <Check size={15} className="mt-2 shrink-0 text-[#28735f]" aria-label="Read" /> : <span className="mt-2 size-2 shrink-0 rounded-full bg-[#d59d24]" aria-label="Unread" />}</button></li>)}</ul> : <div className="p-10 text-center"><CheckCheck size={24} className="mx-auto text-[#28735f]" /><h3 className="mt-3 text-sm font-semibold">You’re all caught up</h3><p className="mt-1 text-xs text-[#887665]">New announcements and journey updates will appear here.</p></div>}
    </section>
  </div>;
}
