"use client";

import { ArrowLeft, ArrowRight, Quote } from "lucide-react";
import { useState } from "react";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";

const stories = [
  { title: "A story of guidance", text: "Pilgrim testimonials will appear here once approved by Romfawz customers." },
  { title: "A journey remembered", text: "This space is ready for a real customer story and their permission to share it." },
  { title: "Support along the way", text: "Add a verified testimonial here when one is available for publication." },
];

export function TestimonialsSection() {
  const [index, setIndex] = useState(0);
  const story = stories[index];
  const move = (direction: number) => setIndex((current) => (current + direction + stories.length) % stories.length);
  return <Section id="testimonials" className="relative overflow-hidden bg-[#eee5d6] text-espresso">
    <div aria-hidden="true" className="absolute -right-20 -top-24 size-80 rounded-full border border-gold/25" />
    <Container className="relative grid items-center gap-12 lg:grid-cols-[0.8fr_1.2fr]">
      <Reveal className="max-w-md">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald">Shared with permission</p>
        <h2 className="mt-4 font-heading text-4xl font-semibold sm:text-5xl">Every journey leaves a story.</h2>
        <p className="mt-5 text-base leading-7 text-cocoa/70">We value the experiences of the people who travel with us. Real stories will be added here with their permission.</p>
        <div className="mt-8 flex gap-3">
          <button type="button" onClick={() => move(-1)} aria-label="Previous testimonial" className="grid size-11 place-items-center rounded-full border border-cocoa/25 text-cocoa transition hover:border-emerald hover:bg-emerald hover:text-white"><ArrowLeft size={18} /></button>
          <button type="button" onClick={() => move(1)} aria-label="Next testimonial" className="grid size-11 place-items-center rounded-full border border-cocoa/25 text-cocoa transition hover:border-emerald hover:bg-emerald hover:text-white"><ArrowRight size={18} /></button>
          <span aria-live="polite" className="ml-2 self-center text-xs tabular-nums text-cocoa/85">0{index + 1} / 0{stories.length}</span>
        </div>
      </Reveal>
      <Reveal delay={0.12}>
      <article aria-live="polite" className="relative rounded-[1.75rem] bg-espresso p-8 text-ivory shadow-[0_25px_60px_rgba(43,24,16,0.16)] sm:p-12">
        <Quote size={30} className="text-gold" aria-hidden="true" />
        <p className="mt-8 font-heading text-2xl leading-relaxed sm:text-3xl">{story.text}</p>
        <div className="mt-9 flex items-center justify-between border-t border-white/15 pt-5">
          <span className="text-sm font-medium text-champagne">{story.title}</span>
          <span className="rounded-full border border-white/15 px-3 py-1 text-[10px] uppercase tracking-[0.15em] text-ivory/50">Customer stories</span>
        </div>
      </article>
      </Reveal>
    </Container>
  </Section>;
}
