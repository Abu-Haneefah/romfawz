"use client";

import Image from "next/image";
import { ArrowRight, Check, Clock3 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { siteMedia } from "@/lib/site-media";

const packages = [
  {
    type: "Hajj",
    season: "Hajj season",
    title: "A guided Hajj journey",
    description: "A considered itinerary with support from preparation through your return.",
    duration: "Dates and duration confirmed with each departure",
    image: siteMedia.goldenFlight,
    inclusions: ["Registration guidance", "Visa assistance", "Stay and meal coordination", "Group guidance"],
  },
  {
    type: "Umrah",
    season: "Umrah departures",
    title: "An Umrah journey, at your pace",
    description: "Flexible travel support shaped around your preferred period and needs.",
    duration: "Flexible departure options",
    image: siteMedia.lodging,
    inclusions: ["Registration guidance", "Visa assistance", "Accommodation support", "Transport coordination"],
  },
];

export function PackagesSection() {
  const [selected, setSelected] = useState("All journeys");
  const visiblePackages = packages.filter((item) => selected === "All journeys" || item.type === selected);
  return <Section id="packages" className="bg-espresso text-ivory">
    <Container>
      <Reveal className="flex flex-col justify-between gap-7 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-champagne">Find your way</p>
          <h2 className="mt-4 font-heading text-4xl font-semibold sm:text-5xl">Journeys made around you.</h2>
          <p className="mt-5 max-w-xl text-base leading-7 text-ivory/65">Every departure is different. Talk with our team for current dates, inclusions and a tailored quote.</p>
        </div>
        <div role="group" aria-label="Filter journeys" className="flex flex-wrap gap-2">
          {["All journeys", "Hajj", "Umrah"].map((filter) => <button key={filter} type="button" onClick={() => setSelected(filter)} aria-pressed={selected === filter} className={`rounded-full border px-4 py-2.5 text-sm transition ${selected === filter ? "border-gold bg-gold text-espresso" : "border-ivory/20 text-ivory/70 hover:border-gold/70 hover:text-ivory"}`}>{filter}</button>)}
        </div>
      </Reveal>
      <div className="mt-12 grid gap-6 lg:grid-cols-2">
        {visiblePackages.map((item, index) => <Reveal key={item.type} delay={index * 0.08}>
          <article className="overflow-hidden rounded-[1.5rem] border border-ivory/10 bg-[#35231c]">
            <div className="relative h-60 overflow-hidden sm:h-72">
              <Image src={item.image.src} alt={item.image.alt} fill sizes="(max-width: 1024px) 95vw, 46vw" className="object-cover transition duration-700 hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-espresso/80 via-transparent to-espresso/10" />
              <span className="absolute left-5 top-5 rounded-full border border-white/25 bg-espresso/60 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-champagne backdrop-blur">{item.season}</span>
              <p className="absolute bottom-5 left-6 font-heading text-2xl font-semibold text-white sm:bottom-6 sm:left-7 sm:text-3xl">{item.type} with Romfawz</p>
            </div>
            <div className="p-6 sm:p-8">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div><h3 className="font-heading text-xl font-semibold">{item.title}</h3><p className="mt-2 max-w-lg text-sm leading-6 text-ivory/60">{item.description}</p></div>
                <div className="shrink-0 rounded-xl bg-espresso/55 px-4 py-3 sm:text-right"><span className="block text-[9px] uppercase tracking-[0.18em] text-ivory/45">Pricing</span><span className="mt-1 block text-sm font-semibold text-champagne">Request a quote</span></div>
              </div>
              <div className="mt-5 flex items-center gap-2 text-xs leading-5 text-ivory/55"><Clock3 size={15} className="shrink-0 text-gold" />{item.duration}</div>
              <ul className="mt-5 grid gap-2 sm:grid-cols-2">{item.inclusions.map((inclusion) => <li key={inclusion} className="flex items-center gap-2 text-xs text-ivory/70"><Check size={14} className="text-champagne" />{inclusion}</li>)}</ul>
              <Button href="#register-interest" className="mt-7 w-full">Register interest <ArrowRight size={16} className="ml-2" /></Button>
            </div>
          </article>
        </Reveal>)}
      </div>
    </Container>
  </Section>;
}
