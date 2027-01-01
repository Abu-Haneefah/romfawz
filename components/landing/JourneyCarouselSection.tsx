"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowDownRight, ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";

const defaultSlides = [
  { image: 1, title: "A moment before the Kaaba", description: "Standing together in the Haram, close to the heart of the pilgrimage." },
  { image: 2, title: "A shared moment in Makkah", description: "The sacred courtyard brings pilgrims from every place into one journey." },
  { image: 3, title: "The Kaaba, close at heart", description: "A personal memory framed by the beauty and scale of Masjid al-Haram." },
  { image: 4, title: "A quiet pause in the Haram", description: "Space to take in the moment and reflect on the journey." },
  { image: 5, title: "Pilgrims gathered in prayer", description: "The movement, light, and spirit of Makkah after sunset." },
  { image: 6, title: "Together on the journey", description: "Romfawz pilgrims sharing a meaningful moment beside the Kaaba." },
  { image: 7, title: "The wide horizon at Arafat", description: "A day of reflection beneath the open sky on the Hajj journey." },
  { image: 8, title: "A welcome in Madinah", description: "A peaceful stop together as the journey continues beyond Makkah." },
  { image: 9, title: "Travel with confidence", description: "Thoughtful Hajj and Umrah guidance from Romfawz Travels and Tours." },
  { image: 10, title: "A night beneath the minarets", description: "The Haram glowing after dark, with pilgrims moving through the courtyard." },
  { image: 11, title: "A memory to carry home", description: "A pilgrim pauses for a photograph with the Kaaba in view." },
  { image: 12, title: "The details all around us", description: "Take a closer look at the light and craftsmanship of the sacred mosque." },
  { image: 13, title: "A moment of gratitude", description: "Personal memories made along a journey of faith." },
];

export type GallerySlide = { id: string; image_url: string; title: string; description: string };
const fallbackSlides: GallerySlide[] = defaultSlides.map((slide) => ({ ...slide, id: String(slide.image), image_url: `/carousel-img/${slide.image}.jpeg` }));

const slideMotion = {
  initial: { opacity: 0, x: 18 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -14 },
};

export function JourneyCarouselSection({ slides = fallbackSlides }: { slides?: GallerySlide[] }) {
  const slideCount = slides.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduceMotion = useReducedMotion();
  const slide = slides[index];
  const move = (step: number) => setIndex((current) => (current + step + slides.length) % slides.length);

  useEffect(() => {
    if (paused || reduceMotion) return;
    if (!slideCount) return;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % slideCount), 6000);
    return () => window.clearInterval(timer);
  }, [paused, reduceMotion, slideCount]);

  return <Section id="journey-gallery" className="relative overflow-hidden bg-[#211711] py-20 text-[#fbf7ef] sm:py-28">
    <div aria-hidden="true" className="pointer-events-none absolute -left-32 top-16 size-80 rounded-full border border-[#d6a63c]/15" />
    <div aria-hidden="true" className="pointer-events-none absolute -right-24 bottom-0 size-[28rem] rounded-full bg-[#9b6d25]/10 blur-3xl" />
    <Container className="relative">
      <div className="mb-9 flex flex-col justify-between gap-5 md:mb-12 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <p className="text-[10px] font-bold uppercase tracking-[.24em] text-[#e3b34e]">Real moments from our journeys</p>
          <h2 className="mt-4 font-heading text-3xl font-semibold leading-tight sm:text-4xl md:text-5xl">A little closer to the places that matter.</h2>
          <p className="mt-4 max-w-xl text-sm leading-7 text-white/60 sm:text-base">Step into moments shared by Romfawz pilgrims in Makkah, Madinah, and along the Hajj journey.</p>
        </div>
        <a href="#packages" className="group inline-flex w-fit items-center gap-2 rounded-full border border-white/20 px-5 py-3 text-xs font-semibold text-white/85 transition hover:border-[#e3b34e] hover:bg-white/[.06]">Explore programs <ArrowDownRight size={15} className="text-[#e3b34e] transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" /></a>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_250px] lg:items-stretch">
        <div className="relative min-w-0 overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#30241c] shadow-[0_35px_90px_-40px_rgba(0,0,0,.8)]" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false); }}>
          <div className="relative w-full aspect-[4/5] sm:aspect-[1.45] sm:min-h-[430px] lg:aspect-[1.5] lg:min-h-[520px]">
            <AnimatePresence mode="wait">
              <motion.div key={slide.id} className="absolute inset-0" initial={reduceMotion ? { opacity: 0 } : slideMotion.initial} animate={slideMotion.animate} exit={slideMotion.exit} transition={{ duration: reduceMotion ? 0.15 : 0.7, ease: [0.22, 1, 0.36, 1] }}>
                <Image src={slide.image_url} alt="" fill unoptimized sizes="(max-width: 1024px) 100vw, 75vw" className="scale-110 object-cover opacity-35 blur-2xl" />
                <div className="absolute inset-0 bg-black/15" />
                <div className="absolute inset-0 p-2 sm:p-0">
                  <div className="relative h-full w-full">
                    <Image src={slide.image_url} alt={slide.title} fill unoptimized priority={index === 0} sizes="(max-width: 1024px) 92vw, 75vw" className="object-contain object-center" />
                  </div>
                </div>
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#180f0b]/40 via-transparent to-[#180f0b]/35 sm:from-[#180f0b]/90 sm:via-transparent sm:to-transparent" />
              </motion.div>
            </AnimatePresence>
            <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-2 p-3.5 sm:p-6">
              <span className="min-w-0 truncate rounded-full border border-white/20 bg-black/35 px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[.16em] text-white/90 backdrop-blur-md">Romfawz journey · {String(index + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}</span>
              <button type="button" onClick={() => setPaused((value) => !value)} aria-label={paused ? "Play carousel" : "Pause carousel"} className="grid size-10 shrink-0 place-items-center rounded-full border border-white/25 bg-black/35 text-white backdrop-blur-md transition hover:bg-white/20">{paused ? <Play size={15} /> : <Pause size={15} />}</button>
            </div>
          </div>
          <div className="relative z-10 flex items-end justify-between gap-4 border-t border-white/10 bg-[#241913] p-4 sm:pointer-events-none sm:absolute sm:inset-x-0 sm:bottom-0 sm:border-t-0 sm:bg-transparent sm:p-8">
            <div className="min-w-0 max-w-2xl"><AnimatePresence mode="wait"><motion.div key={slide.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: reduceMotion ? 0.12 : 0.35 }}><p className="text-[9px] font-bold uppercase tracking-[.22em] text-[#e7bd62]">A moment from the journey</p><h3 className="mt-1.5 font-heading text-lg font-semibold leading-snug sm:mt-2 sm:text-3xl">{slide.title}</h3><p className="mt-1.5 max-w-xl text-xs leading-5 text-white/75 sm:mt-2 sm:text-sm sm:leading-6">{slide.description}</p></motion.div></AnimatePresence></div>
            <div className="hidden shrink-0 gap-2 sm:pointer-events-auto sm:flex"><button type="button" onClick={() => move(-1)} aria-label="Previous image" className="grid size-11 place-items-center rounded-full border border-white/30 bg-black/20 text-white transition hover:border-white hover:bg-white/15"><ArrowLeft size={17} /></button><button type="button" onClick={() => move(1)} aria-label="Next image" className="grid size-11 place-items-center rounded-full bg-[#e3a92f] text-[#2b1810] transition hover:bg-[#f2c758]"><ArrowRight size={17} /></button></div>
          </div>
        </div>

        <aside className="flex min-w-0 flex-col rounded-[1.5rem] border border-white/10 bg-white/[.045] p-5 sm:p-6">
          <div className="flex items-center justify-between lg:block"><p className="text-[9px] font-bold uppercase tracking-[.2em] text-[#caa34b]">The gallery</p><p className="text-xs tabular-nums text-white/45 lg:mt-3"><span className="text-white">{String(index + 1).padStart(2, "0")}</span> / {String(slides.length).padStart(2, "0")}</p></div>
          <p className="mt-2 hidden text-xs leading-5 text-white/50 lg:block">Select a frame to explore another moment from the journey.</p>
          <div className="mt-4 grid grid-cols-6 gap-2 sm:grid-cols-7 lg:mt-7 lg:grid-cols-3">
            {slides.map((item, itemIndex) => <button key={item.id} type="button" onClick={() => setIndex(itemIndex)} aria-label={`Show image ${itemIndex + 1}: ${item.title}`} aria-current={itemIndex === index ? "true" : undefined} className={`relative aspect-square overflow-hidden rounded-lg transition duration-300 ${itemIndex === index ? "ring-2 ring-[#e3b34e] ring-offset-2 ring-offset-[#2b1e17]" : "opacity-55 hover:opacity-100"}`}><Image src={item.image_url} alt="" fill unoptimized sizes="(max-width: 1024px) 12vw, 70px" className="object-cover" /></button>)}
          </div>
          <div className="mt-auto hidden border-t border-white/10 pt-5 lg:block"><p className="text-[9px] font-semibold uppercase tracking-[.17em] text-white/40">Move at your pace</p><p className="mt-2 text-xs leading-5 text-white/60">The carousel pauses when you focus or hover. Use the arrows or choose a frame anytime.</p></div>
          <div className="mt-4 flex justify-between sm:hidden"><button type="button" onClick={() => move(-1)} aria-label="Previous image" className="inline-flex h-10 items-center gap-2 rounded-full border border-white/25 px-4 text-xs font-semibold text-white"><ArrowLeft size={14} /> Previous</button><button type="button" onClick={() => move(1)} aria-label="Next image" className="inline-flex h-10 items-center gap-2 rounded-full bg-[#e3a92f] px-4 text-xs font-semibold text-[#2b1810]">Next <ArrowRight size={14} /></button></div>
        </aside>
      </div>
    </Container>
  </Section>;
}
