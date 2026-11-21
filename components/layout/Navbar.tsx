"use client";

import Image from "next/image";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

const links = [
  ["Home", "#home"], ["About", "#about"], ["Services", "#services"],
  ["Packages", "#packages"], ["Testimonials", "#testimonials"],
  ["FAQ", "#faq"], ["Contact", "#contact"],
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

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
        <Link href="#home" aria-label="Romfawz home" className="relative z-10 block h-12 w-36 shrink-0">
          <Image src="/romfawz-logo-original.png" alt="Romfawz Travels and Tours" fill priority sizes="144px" className="object-contain object-left" />
        </Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-5 xl:flex">
          {links.map(([label, href]) => <Link key={label} href={href} className="text-sm text-ivory/85 transition-colors hover:text-champagne">{label}</Link>)}
        </nav>
        <div className="hidden xl:block"><Button href="#register-interest">Register</Button></div>
        <button type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-navigation" onClick={() => setOpen(!open)} className="relative z-10 inline-flex size-11 items-center justify-center rounded-full text-ivory hover:bg-ivory/10 focus-visible:outline-2 focus-visible:outline-champagne xl:hidden">
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </Container>
      {open && <div id="mobile-navigation" className="fixed inset-0 top-0 z-0 bg-espresso px-6 pb-8 pt-24 xl:hidden">
        <nav aria-label="Mobile navigation" className="mx-auto flex max-w-lg flex-col">
          {links.map(([label, href]) => <Link key={label} href={href} onClick={closeMenu} className="border-b border-ivory/10 py-4 text-lg text-ivory hover:text-champagne">{label}</Link>)}
          <Button href="#register-interest" className="mt-6" onClick={closeMenu}>Register</Button>
        </nav>
      </div>}
    </header>
  );
}
