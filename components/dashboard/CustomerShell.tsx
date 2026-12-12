"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { Bell, BriefcaseBusiness, CheckCircle2, CircleUserRound, CreditCard, FileCheck2, LayoutDashboard, LifeBuoy, LoaderCircle, LogOut, Menu, Megaphone, ShieldAlert, X } from "lucide-react";
import { useState } from "react";
import { createClient } from "@/lib/supabase/browser";
import { CustomerProfileMenu } from "@/components/dashboard/CustomerProfileMenu";
import { CustomerNotifications, type CustomerNotificationItem } from "@/components/dashboard/CustomerNotifications";
import { useToast } from "@/components/ui/ToastProvider";

type Props = { children: React.ReactNode; user: { id: string; email: string; name: string; avatar: string | null }; completion: number; profileComplete: boolean; notifications: CustomerNotificationItem[]; unreadNotificationCount: number };
const nav = [
  { label: "Overview", href: "/dashboard", Icon: LayoutDashboard, min: 0 },
  { label: "Profile & Passport", href: "/dashboard/profile", Icon: CircleUserRound, min: 0 },
  { label: "Packages", href: "/dashboard/packages", Icon: BriefcaseBusiness, min: 50 },
  { label: "My Applications", href: "/dashboard/applications", Icon: FileCheck2, min: 100 },
  { label: "Documents", href: "/dashboard/documents", Icon: FileCheck2, min: 100 },
  { label: "Payments", href: "/dashboard/payments", Icon: CreditCard, min: 100 },
  { label: "Notifications", href: "/dashboard/notifications", Icon: Megaphone, min: 0 },
  { label: "Support", href: "/dashboard/support", Icon: LifeBuoy, min: 0 },
];

export function CustomerShell({ children, user, completion, profileComplete, notifications, unreadNotificationCount }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [showLogout, setShowLogout] = useState(false);
  async function logout() {
    setLoggingOut(true);
    const { error } = await createClient().auth.signOut();
    if (error) { setLoggingOut(false); toast.error({ title: "Couldn’t sign out", description: "Please try again." }); return; }
    toast.success({ title: "Signed out", description: "You have safely signed out of your Romfawz account." });
    router.replace("/login");
    router.refresh();
  }
  return <div className="min-h-screen bg-[#f7f3eb] text-[#2b211c] lg:pl-[246px]">
    <aside className={`fixed inset-y-0 left-0 z-40 flex w-[246px] flex-col bg-[#24150f] text-[#f9f3e8] transition-transform duration-300 max-lg:w-[min(84vw,300px)] ${menuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
      <div className="flex h-[76px] items-center justify-between border-b border-white/10 px-6"><Link href="/dashboard" aria-label="Romfawz pilgrim dashboard" className="relative h-10 w-32"><Image src="/romfawz-logo-original.png" alt="Romfawz" fill sizes="128px" className="object-contain object-left" /></Link><button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} className="rounded-lg p-2 text-white/65 hover:bg-white/10 lg:hidden"><X size={19} /></button></div>
      <div className="px-5 pb-2 pt-7 text-[10px] font-bold uppercase tracking-[.2em] text-[#c79e49]">Pilgrim workspace</div>
      <nav aria-label="Pilgrim navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-2">{nav.map(({ label, href, Icon, min }) => {
        const locked = completion < min || (min >= 100 && !profileComplete);
        const active = href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
        return locked ? <div key={href} aria-disabled="true" title={`Complete your profile to at least ${min}% to unlock ${label.toLowerCase()}.`} className="flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-[13px] font-medium text-white/30"><Icon size={16} strokeWidth={1.8} />{label}<ShieldAlert size={13} className="ml-auto" /></div> : <Link key={href} href={href} onClick={() => setMenuOpen(false)} aria-current={active ? "page" : undefined} className={`flex min-h-11 items-center gap-3 rounded-xl border px-3.5 text-[13px] font-medium transition ${active ? "border-[#e3a92f]/25 bg-[#e3a92f]/15 text-[#f4d17b] shadow-[inset_3px_0_0_#e3a92f]" : "border-transparent text-white/65 hover:bg-white/[.06] hover:text-white"}`}><Icon size={16} strokeWidth={1.8} />{label}{href === "/dashboard/notifications" && <Bell size={13} className="ml-auto text-[#e3a92f]" />}</Link>;
      })}</nav>
      <div className="border-t border-white/10 p-3"><Link href="/dashboard/profile" className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-white/[.06]"><span className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#69462a] text-xs font-semibold text-[#f6d783]">{user.avatar ? <Image src={user.avatar} alt="" fill sizes="36px" unoptimized className="object-cover" /> : user.name.slice(0, 1).toUpperCase()}</span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-white">{user.name}</span><span className="mt-0.5 block text-[10px] text-white/45">Pilgrim account</span></span></Link><button type="button" onClick={() => setShowLogout(true)} className="mt-1 flex min-h-9 w-full items-center gap-2 rounded-lg px-3 text-[11px] text-white/60 transition hover:bg-white/[.06] hover:text-white"><LogOut size={14} /> Sign out</button></div>
    </aside>
    {menuOpen && <button aria-label="Close pilgrim menu overlay" onClick={() => setMenuOpen(false)} className="fixed inset-0 z-30 bg-black/40 lg:hidden" />}
    <div className="min-h-screen"><header className="sticky top-0 z-20 flex h-[76px] items-center justify-between gap-2 border-b border-[#e9e0d3] bg-[#fbf8f2]/95 px-4 backdrop-blur sm:px-8"><div className="flex min-w-0 items-center gap-2 sm:gap-3"><button type="button" aria-label="Open pilgrim menu" onClick={() => setMenuOpen(true)} className="shrink-0 rounded-lg p-2 text-[#634d3d] hover:bg-[#eee6da] lg:hidden"><Menu size={19} /></button><div className="min-w-0"><span className="block truncate text-[10px] font-bold uppercase tracking-[.18em] text-[#9a7630]">Romfawz pilgrim portal</span><span className="mt-1 block truncate text-sm font-semibold text-[#34251c]">Your journey workspace</span></div></div><div className="flex shrink-0 items-center gap-1.5 sm:gap-3"><Link href="/" className="hidden rounded-lg border border-[#e4d8c7] px-3 py-2 text-xs font-medium text-[#715d4a] transition hover:bg-white sm:block">View website</Link><CustomerNotifications items={notifications} unreadCount={unreadNotificationCount} /><Link href="/dashboard/profile" aria-label={`Profile completion ${completion}%`} className="flex items-center gap-1.5 rounded-xl bg-white px-2 py-2 ring-1 ring-[#eee6da] transition hover:ring-[#d5bd8a] sm:gap-2 sm:px-3"><span className="hidden text-[10px] font-semibold text-[#705b48] sm:inline">Profile</span><span className="h-1.5 w-10 overflow-hidden rounded-full bg-[#eee6da] sm:w-16"><span className="block h-full rounded-full bg-[#d5a02b]" style={{ width: `${completion}%` }} /></span><span className="text-[10px] font-bold text-[#80632b]">{completion}%</span>{profileComplete && <CheckCircle2 size={14} className="text-[#28735f]" />}</Link><CustomerProfileMenu name={user.name} avatar={user.avatar} /></div></header><main className="mx-auto w-full max-w-[1500px] p-4 sm:p-7 lg:p-9">{children}</main></div>
    {showLogout && typeof document !== "undefined" && createPortal(<div className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-[#1d120d]/65 p-4 sm:p-6"><section role="dialog" aria-modal="true" aria-labelledby="pilgrim-logout-title" className="my-auto max-h-[calc(100dvh-2rem)] w-full max-w-sm overflow-y-auto rounded-2xl bg-[#fffdf9] p-5 text-[#33251c] shadow-2xl sm:p-6"><div className="flex items-start justify-between"><span className="flex size-11 items-center justify-center rounded-xl bg-[#f6ecda] text-[#8b6420]"><LogOut size={18} /></span><button type="button" aria-label="Close confirmation" disabled={loggingOut} onClick={() => setShowLogout(false)} className="rounded-lg p-1.5 text-[#897968] hover:bg-[#f2ece3]"><X size={18} /></button></div><h2 id="pilgrim-logout-title" className="mt-5 font-heading text-xl font-semibold text-espresso">Sign out?</h2><p className="mt-2 text-sm leading-6 text-[#796958]">Your saved profile draft will be waiting when you return.</p><div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" disabled={loggingOut} onClick={() => setShowLogout(false)} className="h-11 w-full rounded-xl border border-[#e8ded0] text-sm font-medium text-[#665342] hover:bg-[#f8f4ec] sm:w-auto sm:px-4">Stay signed in</button><button type="button" disabled={loggingOut} onClick={() => void logout()} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#2b1810] px-4 text-sm font-semibold text-white hover:bg-[#452a1d] disabled:opacity-70 sm:w-auto">{loggingOut ? <><LoaderCircle size={15} className="animate-spin" /> Signing out</> : "Sign out"}</button></div></section></div>, document.body)}
  </div>;
}
