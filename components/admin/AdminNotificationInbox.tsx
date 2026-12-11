"use client";

import { useRouter } from "next/navigation";
import { Activity, Bell, Check, CheckCheck, CreditCard, FileCheck2, LoaderCircle, UserRound } from "lucide-react";
import { useTransition } from "react";
import { markAdminNotificationReadById, markAllAdminNotificationsRead } from "@/app/admin/actions";
import { useToast } from "@/components/ui/ToastProvider";
import type { AdminNotificationItem } from "@/components/admin/AdminNotifications";

function hrefFor(item: AdminNotificationItem) {
  if (item.entity === "payment" && item.entity_id) return `/admin/payments/${item.entity_id}`;
  if (item.entity === "application") return "/admin/applications";
  if (item.entity === "pilgrim_profile" && item.entity_id) return `/admin/customers/${item.entity_id}`;
  return "/admin/activity";
}

function IconFor({ entity }: { entity: string | null }) {
  const Icon = entity === "payment" ? CreditCard : entity === "application" ? FileCheck2 : entity === "pilgrim_profile" ? UserRound : Activity;
  return <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#f5edda] text-[#947331]"><Icon size={17} /></span>;
}

export function AdminNotificationInbox({ items, unreadCount }: { items: AdminNotificationItem[]; unreadCount: number }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const toast = useToast();

  function openItem(item: AdminNotificationItem) {
    startTransition(async () => {
      if (!item.read_at) {
        const result = await markAdminNotificationReadById(item.id);
        if (!result.ok) { toast.error({ title: "Couldn’t update notification", description: "Please refresh and try again." }); return; }
      }
      router.push(hrefFor(item));
      router.refresh();
    });
  }

  function readAll() {
    startTransition(async () => {
      const result = await markAllAdminNotificationsRead();
      if (!result.ok) { toast.error({ title: "Couldn’t mark notifications as read", description: "Please try again." }); return; }
      toast.success({ title: "All caught up", description: "All admin notifications are marked as read." });
      router.refresh();
    });
  }

  return <section className="overflow-hidden rounded-2xl border border-[#e9dfd1] bg-white">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eee7dd] p-5"><div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-[#f5edda] text-[#947331]"><Bell size={18} /></span><div><h2 className="font-heading text-base font-semibold">Your notifications</h2><p className="mt-1 text-xs text-[#897767]">Payment, application, and profile updates</p></div></div><div className="flex items-center gap-2"><span className="rounded-full bg-[#f5f0e6] px-2.5 py-1.5 text-[10px] font-bold text-[#80632b]">{unreadCount} unread</span><button type="button" disabled={!unreadCount || pending} onClick={readAll} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#e5d8c7] px-3 text-[10px] font-semibold text-[#705b48] transition hover:bg-[#faf7f1] disabled:cursor-not-allowed disabled:opacity-45">{pending ? <LoaderCircle size={13} className="animate-spin" /> : <CheckCheck size={13} />} Read all</button></div></div>
    {items.length ? <ul className="divide-y divide-[#f0ebe4]">{items.map((item) => <li key={item.id}><button type="button" disabled={pending} onClick={() => openItem(item)} className={`flex w-full items-start gap-3 p-4 text-left transition hover:bg-[#fcfaf6] sm:px-5 ${item.read_at ? "" : "bg-[#fdfbf6]"}`}><IconFor entity={item.entity} /><span className="min-w-0 flex-1"><span className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm font-semibold text-[#423226]">{item.title}</strong><time className="text-[10px] text-[#998876]">{new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.created_at))}</time></span><span className="mt-1 block text-xs leading-5 text-[#786757]">{item.body}</span></span>{item.read_at ? <Check size={15} className="mt-2 shrink-0 text-[#28735f]" aria-label="Read" /> : <span className="mt-2 size-2 shrink-0 rounded-full bg-[#d59d24]" aria-label="Unread" />}</button></li>)}</ul> : <div className="p-10 text-center"><CheckCheck size={24} className="mx-auto text-[#28735f]" /><h3 className="mt-3 text-sm font-semibold">You’re all caught up</h3><p className="mt-1 text-xs text-[#887665]">New pilgrim activity will appear here.</p></div>}
  </section>;
}
