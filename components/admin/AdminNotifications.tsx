"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Activity, Bell, ChevronRight, CreditCard, FileCheck2, UserRound } from "lucide-react";
import { useState, useTransition } from "react";
import { markAdminNotificationReadById } from "@/app/admin/actions";

export type AdminNotificationItem = {
  id: string;
  title: string;
  body: string;
  entity: string | null;
  entity_id: string | null;
  read_at: string | null;
  created_at: string;
};

function itemHref(item: AdminNotificationItem) {
  if (item.entity === "payment" && item.entity_id) return `/admin/payments/${item.entity_id}`;
  if (item.entity === "application") return "/admin/applications";
  if (item.entity === "pilgrim_profile" && item.entity_id) return `/admin/customers/${item.entity_id}`;
  return "/admin/notifications";
}

function ItemIcon({ entity }: { entity: string | null }) {
  const Icon = entity === "payment" ? CreditCard : entity === "application" ? FileCheck2 : entity === "pilgrim_profile" ? UserRound : Activity;
  return <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#f6f0e4] text-[#947331]"><Icon size={14} /></span>;
}

export function AdminNotifications({ items, unreadCount }: { items: AdminNotificationItem[]; unreadCount: number }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function openItem(item: AdminNotificationItem) {
    setOpen(false);
    if (item.read_at) {
      router.push(itemHref(item));
      return;
    }
    startTransition(async () => {
      const result = await markAdminNotificationReadById(item.id);
      if (result.ok) {
        router.refresh();
        router.push(itemHref(item));
      }
    });
  }

  return <div className="relative">
    <button type="button" aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"} aria-expanded={open} aria-haspopup="dialog" onClick={() => { setOpen((value) => !value); router.refresh(); }} className={`relative rounded-lg p-2 transition ${open ? "bg-[#f0e8dc] text-[#46352a]" : "text-[#725e4d] hover:bg-[#eee6da]"}`}><Bell size={18} />{unreadCount > 0 && <span className="absolute -right-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full bg-[#d59d24] px-1 text-[9px] font-bold leading-4 text-[#2b1810]">{unreadCount > 9 ? "9+" : unreadCount}</span>}</button>
    {open && <><button type="button" aria-label="Close notifications" onClick={() => setOpen(false)} className="fixed inset-0 z-30 cursor-default" /><section role="dialog" aria-label="Workspace notifications" className="absolute right-0 top-full z-40 mt-3 w-[min(92vw,370px)] overflow-hidden rounded-2xl border border-[#e8ded1] bg-white text-[#3b2c22] shadow-[0_20px_60px_-20px_rgba(43,24,16,.4)]"><div className="flex items-center justify-between border-b border-[#eee7dd] bg-[#faf8f4] px-4 py-3"><div><h2 className="text-sm font-semibold">Notifications</h2><p className="mt-0.5 text-[10px] text-[#8f7d6b]">Recent pilgrim and payment updates</p></div><span className="rounded-full bg-[#f1e7d6] px-2 py-1 text-[9px] font-bold text-[#87672a]">{unreadCount} unread</span></div>{items.length ? <ul className="max-h-80 divide-y divide-[#f1ece5] overflow-y-auto">{items.map((item) => <li key={item.id}><button type="button" disabled={pending} onClick={() => openItem(item)} className={`flex w-full gap-3 px-4 py-3 text-left transition hover:bg-[#fcfaf6] disabled:opacity-60 ${item.read_at ? "" : "bg-[#fdfbf6]"}`}><ItemIcon entity={item.entity} /><span className="min-w-0 flex-1"><strong className="block truncate text-xs font-semibold">{item.title}</strong><span className="mt-1 block line-clamp-2 text-[10px] leading-4 text-[#93816e]">{item.body}</span><time className="mt-1 block text-[9px] text-[#a19180]">{new Date(item.created_at).toISOString().slice(0, 16).replace("T", " ")} UTC</time></span>{item.read_at ? <ChevronRight size={14} className="mt-2 shrink-0 text-[#a08e7c]" /> : <span aria-label="Unread" className="mt-2 size-2 shrink-0 rounded-full bg-[#d59d24]" />}</button></li>)}</ul> : <p className="px-4 py-7 text-center text-xs text-[#8b7969]">No notifications yet.</p>}<Link href="/admin/notifications" onClick={() => setOpen(false)} className="flex items-center justify-between border-t border-[#eee7dd] px-4 py-3 text-xs font-semibold text-[#745a30] transition hover:bg-[#faf8f4]">View all notifications <ChevronRight size={15} /></Link></section></>}
  </div>;
}
