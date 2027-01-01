"use client";

import Image from "next/image";
import { ArrowRight, Check, Clock3 } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";

export type LandingPackage = { id: string; type: string; season: string; title: string; description: string; duration: string; image_url: string; inclusions: string[]; price: number; currency: string; discountPercent?: number; originalPrice?: number };

export function PackagesGrid({ packages }: { packages: LandingPackage[] }) {
  const [selected, setSelected] = useState("All journeys");
  const filters = useMemo(() => ["All journeys", ...Array.from(new Set(packages.map((item) => item.type))).map((type) => type[0].toUpperCase() + type.slice(1))], [packages]);
  const visiblePackages = packages.filter((item) => selected === "All journeys" || item.type.toLowerCase() === selected.toLowerCase());
  return <Section id="packages" className="bg-espresso text-ivory">
    <Container>
      <Reveal className="flex flex-col justify-between gap-7 md:flex-row md:items-end">
        <div className="max-w-2xl"><p className="text-xs font-semibold uppercase tracking-[0.24em] text-champagne">Find your journey</p><h2 className="mt-4 font-heading text-4xl font-semibold sm:text-5xl">Journeys made around you.</h2><p className="mt-5 max-w-xl text-base leading-7 text-ivory/65">Explore available Hajj and Umrah programs, then talk with our team about the details.</p></div>
        {filters.length > 1 && <div role="group" aria-label="Filter journeys" className="flex flex-wrap gap-2">{filters.map((filter) => <button key={filter} type="button" onClick={() => setSelected(filter)} aria-pressed={selected === filter} className={`rounded-full border px-4 py-2.5 text-sm transition ${selected === filter ? "border-gold bg-gold text-espresso" : "border-ivory/20 text-ivory/70 hover:border-gold/70 hover:text-ivory"}`}>{filter}</button>)}</div>}
      </Reveal>
      {visiblePackages.length ? <div className="mt-12 grid gap-6 lg:grid-cols-2">{visiblePackages.map((item, index) => <Reveal key={item.id} delay={index * 0.08}>
        <article className="overflow-hidden rounded-[1.5rem] border border-ivory/10 bg-[#35231c]">
          <div className="relative h-60 overflow-hidden sm:h-72"><Image src={item.image_url} alt={`${item.title} travel imagery`} fill sizes="(max-width: 1024px) 95vw, 46vw" unoptimized className="object-cover transition duration-700 hover:scale-105" /><div className="absolute inset-0 bg-gradient-to-t from-espresso/80 via-transparent to-espresso/10" /><span className="absolute left-5 top-5 rounded-full border border-white/25 bg-espresso/60 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-champagne backdrop-blur">{item.season}</span><p className="absolute bottom-5 left-6 font-heading text-2xl font-semibold text-white sm:bottom-6 sm:left-7 sm:text-3xl">{item.type} with Romfawz</p></div>
          <div className="p-6 sm:p-8"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start"><div><h3 className="font-heading text-xl font-semibold">{item.title}</h3><p className="mt-2 max-w-lg text-sm leading-6 text-ivory/60">{item.description}</p></div><div className="shrink-0 rounded-xl bg-espresso/55 px-4 py-3 sm:text-right"><span className="block text-[9px] uppercase tracking-[0.18em] text-ivory/45">{item.price > 0 ? "Package from" : "Pricing"}</span>{Boolean(item.discountPercent) && <span className="mt-1 block text-[10px] font-semibold text-champagne">{item.discountPercent}% bonanza discount</span>}{Boolean(item.originalPrice) && <del className="block text-xs text-ivory/55">{new Intl.NumberFormat("en-NG", { style: "currency", currency: item.currency, maximumFractionDigits: 0 }).format(item.originalPrice || 0)}</del>}<span className="mt-1 block text-sm font-semibold text-champagne">{item.price > 0 ? new Intl.NumberFormat("en-NG", { style: "currency", currency: item.currency, maximumFractionDigits: 0 }).format(item.price) : "Request a quote"}</span></div></div>
            <div className="mt-5 flex items-center gap-2 text-xs leading-5 text-ivory/55"><Clock3 size={15} className="shrink-0 text-gold" />{item.duration}</div><ul className="mt-5 grid gap-2 sm:grid-cols-2">{item.inclusions.map((inclusion, inclusionIndex) => <li key={`${item.id}-${inclusionIndex}`} className="flex items-center gap-2 text-xs text-ivory/70"><Check size={14} className="text-champagne" />{inclusion}</li>)}</ul><Button href={`/programs/${encodeURIComponent(item.id)}`} className="mt-7 w-full">View program details &amp; register <ArrowRight size={16} className="ml-2" /></Button>
          </div>
        </article>
      </Reveal>)}</div> : <div className="mt-12 rounded-2xl border border-white/10 bg-white/[.04] p-8 text-sm text-ivory/65">New journeys will appear here as soon as they are announced.</div>}
    </Container>
  </Section>;
}
