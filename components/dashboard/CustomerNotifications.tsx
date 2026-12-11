"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Activity, Bell, Check, ChevronRight, Megaphone, UserRound, Wallet } from "lucide-react";
import { useState, useTransition } from "react";
import { markPilgrimNotificationReadById } from "@/app/dashboard/actions";

export type CustomerNotificationItem = {
  id: string;
  title: string;
  body: string;
  entity: string | null;
  entity_id: string | null;
  read_at: string | null;
  created_at: string;
};

function notificationHref(item: CustomerNotificationItem) {
  if (item.entity === "application" && item.entity_id) return `/dashboard/applications/${item.entity_id}`;
  if (item.entity === "payment") return "/dashboard/payments";
  if (item.entity === "pilgrim_profile") return "/dashboard/profile";
  if (item.entity === "announcement" && item.entity_id) return `/dashboard/announcements#announcement-${item.entity_id}`;
  return "/dashboard/notifications";
}

function NotificationIcon({ entity }: { entity: string | null }) {
  const Icon = entity === "announcement" ? Megaphone : entity === "payment" ? Wallet : entity === "pilgrim_profile" ? UserRound : Activity;
  return <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f6f0e4] text-[#947331]"><Icon size={15} /></span>;
}

export function CustomerNotifications({ items, unreadCount }: { items: CustomerNotificationItem[]; unreadCount: number }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function openNotification(item: CustomerNotificationItem) {
    setOpen(false);
    if (!item.read_at) {
      startTransition(async () => {
        await markPilgrimNotificationReadById(item.id);
        router.refresh();
        router.push(notificationHref(item));
      });
      return;
    }
    router.push(notificationHref(item));
  }

  function toggleNotifications() {
    setOpen((value) => !value);
    router.refresh();
  }

  return <div className="relative">
    <button type="button" aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"} aria-expanded={open} aria-haspopup="dialog" onClick={toggleNotifications} className={`relative rounded-xl p-2.5 transition ${open ? "bg-[#f0e8dc] text-[#46352a]" : "text-[#725e4d] hover:bg-[#eee6da]"}`}>
      <Bell size={18} />
      {unreadCount > 0 && <span className="absolute -right-1 -top-1 flex min-w-[17px] items-center justify-center rounded-full bg-[#d59d24] px-1 text-[9px] font-bold leading-[17px] text-[#2b1810]">{unreadCount > 9 ? "9+" : unreadCount}</span>}
    </button>
    {open && <>
      <button type="button" aria-label="Close notifications" onClick={() => setOpen(false)} className="fixed inset-0 z-30 cursor-default" />
      <section role="dialog" aria-label="Your notifications" className="absolute right-0 top-full z-40 mt-3 w-[min(92vw,370px)] overflow-hidden rounded-2xl border border-[#e8ded1] bg-white text-[#3b2c22] shadow-[0_20px_60px_-20px_rgba(43,24,16,.35)]">
        <div className="flex items-center justify-between border-b border-[#eee7dd] bg-[#faf8f4] px-4 py-3.5">
          <div><h2 className="text-sm font-semibold">Notifications</h2><p className="mt-0.5 text-[10px] text-[#8f7d6b]">Your latest journey updates</p></div>
          {unreadCount > 0 && <span className="rounded-full bg-[#f1e7d6] px-2 py-1 text-[9px] font-bold text-[#87672a]">{unreadCount} new</span>}
        </div>
        {items.length ? <ul className="max-h-[min(65vh,380px)] divide-y divide-[#f1ece5] overflow-y-auto">{items.map((item) => <li key={item.id}>
          <button type="button" disabled={pending} onClick={() => openNotification(item)} className={`flex w-full gap-3 px-4 py-3.5 text-left transition hover:bg-[#fcfaf6] disabled:opacity-60 ${item.read_at ? "" : "bg-[#fdfbf6]"}`}>
            <NotificationIcon entity={item.entity} />
            <span className="min-w-0 flex-1"><strong className="block truncate text-xs font-semibold">{item.title}</strong><span className="mt-1 line-clamp-2 block text-[11px] leading-4 text-[#83715f]">{item.body}</span><time className="mt-1.5 block text-[9px] text-[#a19180]">{new Date(item.created_at).toISOString().slice(0, 16).replace("T", " ")} UTC</time></span>
            {item.read_at ? <ChevronRight size={14} className="mt-2 shrink-0 text-[#a08e7c]" /> : <span aria-label="Unread" className="mt-2 size-2 shrink-0 rounded-full bg-[#d59d24]" />}
          </button>
        </li>)}</ul> : <div className="px-5 py-9 text-center"><span className="mx-auto flex size-10 items-center justify-center rounded-full bg-[#f6f0e4] text-[#947331]"><Check size={18} /></span><p className="mt-3 text-xs font-semibold text-[#514131]">You’re all caught up</p><p className="mt-1 text-[10px] text-[#948271]">New payments, announcements, and account updates will appear here.</p></div>}
        <Link href="/dashboard/notifications" onClick={() => setOpen(false)} className="flex items-center justify-between border-t border-[#eee7dd] px-4 py-3 text-xs font-semibold text-[#745a30] transition hover:bg-[#faf8f4]">View all notifications <ChevronRight size={15} /></Link>
      </section>
    </>}
  </div>;
}
