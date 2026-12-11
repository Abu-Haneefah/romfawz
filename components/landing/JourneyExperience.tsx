"use client";

import dynamic from "next/dynamic";
import { Compass, FileText, Heart, MapPin, Plane, Stamp } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Suspense, useEffect, useRef, useState } from "react";

const JourneyScene = dynamic(() => import("@/components/three/JourneyScene"), { ssr: false, loading: () => null });

const chapters = [
  { eyebrow: "01 / PREPARE", title: "Register", text: "Start with a conversation. We will help you choose a journey and understand each step ahead.", Icon: FileText },
  { eyebrow: "02 / GET READY", title: "Your visa", text: "Our team helps coordinate the paperwork and practical details, so you can prepare with confidence.", Icon: Stamp },
  { eyebrow: "03 / TAKE FLIGHT", title: "The journey begins", text: "From departure to arrival, our team keeps your travel plans connected and clear.", Icon: Plane },
  { eyebrow: "04 / MAKKAH", title: "A moment to remember", text: "Arrive in Makkah with accommodation, local support and thoughtful guidance in place.", Icon: MapPin },
  { eyebrow: "05 / MADINAH", title: "Time for reflection", text: "Continue your journey with support as you visit Madinah and its places of remembrance.", Icon: Compass },
  { eyebrow: "06 / RETURN", title: "Carry it with you", text: "Return home with the support of your group and memories to hold close.", Icon: Heart },
];

function ChapterStack() {
  return <div className="grid gap-4 md:grid-cols-2">
    {chapters.map(({ eyebrow, title, text, Icon }) => <article key={title} className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.045] p-6 transition-colors hover:bg-white/[0.075] sm:p-8">
      <div className="mb-8 flex items-center justify-between">
        <span className="text-[10px] font-semibold tracking-[0.24em] text-champagne">{eyebrow}</span>
        <span className="grid size-11 place-items-center rounded-full border border-gold/30 bg-gold/10 text-champagne"><Icon size={19} strokeWidth={1.6} /></span>
      </div>
      <h3 className="font-heading text-2xl font-medium text-ivory">{title}</h3>
      <p className="mt-3 max-w-md text-sm leading-6 text-ivory/65">{text}</p>
    </article>)}
  </div>;
}

export default function JourneyExperience() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const progress = useRef({ value: 0 });
  const reduceMotion = useReducedMotion();
  const [chapterIndex, setChapterIndex] = useState(0);
  const [useStack, setUseStack] = useState(true);

  useEffect(() => {
    const updateMode = () => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const mobile = window.matchMedia("(max-width: 767px)").matches;
      const lowPower = (navigator.hardwareConcurrency || 8) <= 4 || ("connection" in navigator && Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData));
      setUseStack(reduced || mobile || lowPower);
    };
    updateMode();
    window.addEventListener("resize", updateMode);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    motion.addEventListener("change", updateMode);
    return () => { window.removeEventListener("resize", updateMode); motion.removeEventListener("change", updateMode); };
  }, []);

  useEffect(() => {
    if (useStack || !sectionRef.current || !stageRef.current) return;
    let cancelled = false;
    let revert: (() => void) | undefined;
    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([gsapModule, scrollModule]) => {
      if (cancelled || !sectionRef.current || !stageRef.current) return;
      const { gsap } = gsapModule;
      gsap.registerPlugin(scrollModule.ScrollTrigger);
      const context = gsap.context(() => {
        gsap.to(progress.current, {
          value: 1,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current!,
            start: "top top",
            end: "+=520%",
            scrub: 1,
            pin: stageRef.current!,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              progress.current.value = self.progress;
              setChapterIndex(Math.min(chapters.length - 1, Math.floor(self.progress * chapters.length)));
            },
          },
        });
      }, sectionRef);
      revert = () => context.revert();
    });
    return () => { cancelled = true; revert?.(); };
  }, [useStack]);

  const chapter = chapters[chapterIndex];
  return <section ref={sectionRef} id="journey" className="relative overflow-hidden bg-[#17121b] text-ivory">
    {useStack ? <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:px-10">
      <div className="mb-10 max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-champagne">The journey</p>
        <h2 className="mt-4 font-heading text-4xl font-medium leading-tight sm:text-5xl">Every step, <span className="text-champagne">held with care.</span></h2>
        <p className="mt-5 text-base leading-7 text-ivory/65">From your first registration to the journey home, we are here to help you feel prepared.</p>
      </div>
      <ChapterStack />
      <a href="#contact" className="mt-8 inline-flex min-h-11 items-center justify-center rounded-full bg-gold px-5 py-3 text-sm font-semibold text-espresso">Start your journey</a>
    </div> : <div ref={stageRef} className="relative flex min-h-[100svh] items-center overflow-hidden">
      <div className="absolute inset-0 opacity-70"><Suspense fallback={null}><JourneyScene progress={progress} /></Suspense></div>
      <div className="absolute inset-0 bg-gradient-to-r from-[#17121b] via-[#17121b]/90 to-[#17121b]/15" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#17121b]/55 via-transparent to-[#17121b]/30" />
      <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-10 px-5 py-28 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:px-10">
        <div className="max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-champagne">The journey | {chapter.eyebrow}</p>
          <div className="mt-5 min-h-32 sm:min-h-36">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={chapter.title} initial={reduceMotion ? false : { opacity: 0, y: 16, filter: "blur(5px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={reduceMotion ? undefined : { opacity: 0, y: -10, filter: "blur(3px)" }} transition={{ duration: 0.32, ease: "easeOut" }}>
                <h2 className="font-heading text-4xl font-medium leading-[1.15] sm:text-5xl lg:text-6xl">{chapter.title}</h2>
                <p className="mt-5 max-w-md text-base leading-7 text-ivory/70">{chapter.text}</p>
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="mt-9 flex items-center gap-2" aria-label={`Chapter ${chapterIndex + 1} of ${chapters.length}`}>
            {chapters.map((item, index) => <span key={item.title} className={`h-1 rounded-full transition-all duration-300 ${index === chapterIndex ? "w-10 bg-gold" : "w-4 bg-ivory/25"}`} />)}
          </div>
          <p className="mt-3 text-[10px] uppercase tracking-[0.2em] text-ivory/70">Scroll to continue | 0{chapterIndex + 1} / 06</p>
        </div>
        <div aria-hidden="true" className="hidden min-h-[420px] lg:block" />
      </div>
      <a href="#contact" className={`absolute bottom-8 right-8 z-10 rounded-full bg-gold px-5 py-3 text-sm font-semibold text-espresso transition-opacity ${chapterIndex === chapters.length - 1 ? "opacity-100" : "pointer-events-none opacity-0"}`}>Start your journey</a>
    </div>}
  </section>;
}
