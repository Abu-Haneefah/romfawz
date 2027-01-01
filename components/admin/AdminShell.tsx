"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Boxes, BriefcaseBusiness, CreditCard, FileCheck2, Images, LayoutDashboard, LifeBuoy, Megaphone, Menu, Settings2, Users, X } from "lucide-react";
import { useState } from "react";
import { AdminProfileMenu } from "@/components/admin/AdminProfileMenu";
import { AdminToast } from "@/components/admin/AdminToast";
import { Suspense } from "react";
import { AdminNotifications, type AdminNotificationItem } from "@/components/admin/AdminNotifications";

const nav = [
  ["Overview", "/admin", LayoutDashboard], ["Payments", "/admin/payments", CreditCard], ["Programs", "/admin/packages", BriefcaseBusiness],
  ["Homepage gallery", "/admin/gallery", Images],
  ["Pilgrims", "/admin/customers", Users], ["Applications", "/admin/applications", FileCheck2], ["Documents", "/admin/documents", Boxes],
  ["Leads / Interest", "/admin/leads", LifeBuoy], ["Announcements", "/admin/announcements", Megaphone], ["Activity log", "/admin/activity", Activity], ["Settings", "/admin/settings/bank-accounts", Settings2],
] as const;

export type AdminProfile = { id: string; full_name: string | null; avatar_url: string | null; email?: string | null };

export function AdminShell({ children, profile, notifications, unreadNotificationCount, pendingPilgrimReviewCount }: { children: React.ReactNode; profile: AdminProfile; notifications: AdminNotificationItem[]; unreadNotificationCount: number; pendingPilgrimReviewCount: number }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  return <div className="min-h-screen bg-[#f7f3eb] text-[#2b211c] lg:pl-[246px]"><Suspense fallback={null}><AdminToast /></Suspense>
    <aside className={`fixed inset-y-0 left-0 z-40 flex w-[246px] flex-col bg-[#24150f] text-[#f9f3e8] transition-transform duration-300 max-lg:w-[min(82vw,280px)] ${menuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
      <div className="flex h-[76px] items-center justify-between border-b border-white/10 px-6"><Link href="/admin" aria-label="Romfawz admin overview" className="relative h-10 w-32"><Image src="/romfawz-logo-original.png" alt="Romfawz" fill sizes="128px" className="object-contain object-left" /></Link><button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} className="rounded-lg p-2 text-white/65 hover:bg-white/10 lg:hidden"><X size={19} /></button></div>
      <div className="px-5 pb-2 pt-7 text-[10px] font-bold uppercase tracking-[.2em] text-[#c79e49]">Admin workspace</div>
      <nav aria-label="Admin navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-2">{nav.map(([label, href, Icon]) => {
        const active = href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
        return <Link key={href} href={href} onClick={() => setMenuOpen(false)} aria-current={active ? "page" : undefined} className={`flex min-h-11 items-center gap-3 rounded-xl border px-3.5 text-[13px] font-medium transition ${active ? "border-[#e3a92f]/25 bg-[#e3a92f]/15 text-[#f4d17b] shadow-[inset_3px_0_0_#e3a92f]" : "border-transparent text-white/65 hover:bg-white/[.06] hover:text-white"}`}><Icon size={16} strokeWidth={1.8} />{label}{href === "/admin/customers" && pendingPilgrimReviewCount > 0 && <span className="ml-auto inline-flex min-w-5 items-center justify-center rounded-full bg-[#e3a92f] px-1.5 py-0.5 text-[10px] font-bold leading-none text-[#24150f]" aria-label={`${pendingPilgrimReviewCount} pilgrim profiles need review`}>{pendingPilgrimReviewCount}</span>}{href === "/admin/payments" && <span className="ml-auto size-1.5 rounded-full bg-[#e3a92f]" aria-label="Payment area" />}</Link>;
      })}</nav>
      <div className="border-t border-white/10 p-3"><AdminProfileMenu profile={profile} variant="sidebar" /></div>
    </aside>
    {menuOpen && <button aria-label="Close admin menu overlay" onClick={() => setMenuOpen(false)} className="fixed inset-0 z-30 bg-black/40 lg:hidden" />}
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between gap-2 border-b border-[#e9e0d3] bg-[#fbf8f2]/95 px-4 backdrop-blur sm:px-8">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3"><button type="button" aria-label="Open admin menu" onClick={() => setMenuOpen(true)} className="shrink-0 rounded-lg p-2 text-[#634d3d] hover:bg-[#eee6da] lg:hidden"><Menu size={19} /></button><div className="min-w-0"><span className="block truncate text-[10px] font-bold uppercase tracking-[.18em] text-[#9a7630]">Romfawz admin</span><span className="mt-1 block truncate text-sm font-semibold text-[#34251c]">Management workspace</span></div></div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3"><Link href="/" className="hidden rounded-lg border border-[#e4d8c7] px-3 py-2 text-xs font-medium text-[#715d4a] transition hover:bg-white sm:block">View website</Link><AdminNotifications items={notifications} unreadCount={unreadNotificationCount} /><AdminProfileMenu profile={profile} variant="header" /></div>
      </header>
      <main className="mx-auto w-full max-w-[1500px] p-4 sm:p-7 lg:p-9">{children}</main>
    </div>
  </div>;
}
