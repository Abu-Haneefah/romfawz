"use client";

import Image from "next/image";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { createClient } from "@/lib/supabase/browser";

const links = [
  ["About", "/#about"], ["Programs", "/#packages"],
  ["Gallery", "/#journey-gallery"], ["Contact", "/#contact"],
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [account, setAccount] = useState<{ name: string; avatar: string | null; role: "customer" | "super_admin" } | null>(null);

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return;
    const supabase = createClient();
    let alive = true;
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !alive) { if (alive) setAccount(null); return; }
      const { data: profile } = await supabase.from("profiles").select("full_name,avatar_url,role").eq("id", user.id).maybeSingle();
      if (alive && (profile?.role === "customer" || profile?.role === "super_admin")) setAccount({ name: profile.full_name || user.email || "Pilgrim", avatar: profile.avatar_url, role: profile.role });
      else if (alive) setAccount(null);
    };
    void load();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => { void load(); });
    return () => { alive = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const closeMenu = () => setOpen(false);
  return (
    <header className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${scrolled ? "border-ivory/10 bg-espresso/95 shadow-lg backdrop-blur-md" : "border-transparent bg-transparent"}`}>
      <Container className="flex h-[76px] items-center justify-between gap-6">
        <Link href="/#home" aria-label="Romfawz home" className="relative z-10 block h-12 w-36 shrink-0">
          <Image src="/romfawz-logo-original.png" alt="Romfawz Travels and Tours" fill priority sizes="144px" className="object-contain object-left" />
        </Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-5 xl:flex">
          {links.map(([label, href]) => <Link key={label} href={href} className="text-sm text-ivory/85 transition-colors hover:text-champagne">{label}</Link>)}
        </nav>
        <div className="hidden xl:block">{account ? <Link href={account.role === "super_admin" ? "/admin" : "/dashboard"} aria-label={account.role === "super_admin" ? "Return to the admin dashboard" : "Open your pilgrim dashboard"} title={account.role === "super_admin" ? "Admin dashboard" : "Pilgrim dashboard"} className="flex size-10 items-center justify-center overflow-hidden rounded-full border-2 border-gold bg-cocoa text-sm font-semibold text-champagne ring-offset-2 transition hover:ring-2 hover:ring-gold">{account.avatar ? <Image src={account.avatar} alt="Account profile" width={40} height={40} className="size-full object-cover" unoptimized /> : account.name.slice(0, 1).toUpperCase()}</Link> : <Button href="/login">Sign up</Button>}</div>
        <button type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-navigation" onClick={() => setOpen(!open)} className="relative z-10 inline-flex size-11 items-center justify-center rounded-full text-ivory hover:bg-ivory/10 focus-visible:outline-2 focus-visible:outline-champagne xl:hidden">
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </Container>
      {open && <div id="mobile-navigation" className="fixed inset-0 top-0 z-0 bg-espresso px-6 pb-8 pt-24 xl:hidden">
        <nav aria-label="Mobile navigation" className="mx-auto flex max-w-lg flex-col">
          {links.map(([label, href]) => <Link key={label} href={href} onClick={closeMenu} className="border-b border-ivory/10 py-4 text-lg text-ivory hover:text-champagne">{label}</Link>)}
          {account ? <Link href={account.role === "super_admin" ? "/admin" : "/dashboard"} onClick={closeMenu} className="mt-6 flex min-h-12 items-center gap-3 rounded-xl bg-white/10 px-4 text-sm font-semibold text-ivory"><span className="flex size-8 items-center justify-center overflow-hidden rounded-full bg-cocoa text-champagne">{account.avatar ? <Image src={account.avatar} alt="" width={32} height={32} className="size-full object-cover" unoptimized /> : account.name.slice(0, 1).toUpperCase()}</span> {account.role === "super_admin" ? "Admin dashboard" : "My pilgrim dashboard"}</Link> : <Button href="/login" className="mt-6" onClick={closeMenu}>Sign up with Google</Button>}
        </nav>
      </div>}
    </header>
  );
}
