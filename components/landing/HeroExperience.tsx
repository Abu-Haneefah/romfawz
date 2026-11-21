"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Suspense, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";

const HeroScene = dynamic(() => import("@/components/three/HeroScene"), {
  ssr: false,
  loading: () => null,
});

function StaticBackdrop() {
  return <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_45%,rgba(227,169,47,0.22),transparent_35%),radial-gradient(ellipse_at_50%_110%,rgba(15,92,77,0.35),transparent_45%),linear-gradient(135deg,#2b1810_0%,#160f18_52%,#2b1810_100%)]">
    <Image src="/romfawz-logo-original.png" alt="" width={360} height={120} className="absolute right-[8%] top-1/2 hidden w-[min(26vw,360px)] -translate-y-1/2 opacity-[0.07] lg:block" />
    <svg viewBox="0 0 360 360" className="absolute right-[-12px] top-[12%] w-[min(48vw,220px)] opacity-75 md:hidden" fill="none" aria-hidden="true">
      <circle cx="194" cy="184" r="146" stroke="#E3A92F" strokeOpacity=".22" />
      <circle cx="194" cy="184" r="116" stroke="#F3E8D4" strokeOpacity=".15" strokeDasharray="3 10" />
      <path d="M47 104c70-59 159-62 235-7" stroke="#E3A92F" strokeWidth="2" strokeDasharray="5 8" />
      <path d="m266 89 23 4-15 18 1-11-9-11Z" fill="#F3E8D4" />
      <path d="M137 174h114v91H137z" fill="#151117" stroke="#D1AA57" strokeWidth="3" />
      <path d="M137 188h114v12H137z" fill="#D1AA57" />
      <path d="M137 213h114" stroke="#F3E8D4" strokeOpacity=".36" strokeWidth="2" />
      <path d="m126 174 11-11h114l11 11H126Z" fill="#211B23" stroke="#D1AA57" strokeWidth="2" />
      <path d="M128 265h132" stroke="#E3A92F" strokeOpacity=".6" />
    </svg>
  </div>;
}

export default function HeroExperience() {
  const sectionRef = useRef<HTMLElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState(false);
  const [motionAllowed, setMotionAllowed] = useState(false);

  useEffect(() => {
    const target = document.getElementById("home");
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), { threshold: 0.05 });
    observer.observe(target);
    const updateVisibility = () => setActive(document.visibilityState === "visible" && !!target.getBoundingClientRect().height && target.getBoundingClientRect().top < window.innerHeight && target.getBoundingClientRect().bottom > 0);
    document.addEventListener("visibilitychange", updateVisibility);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => {
      const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
      const capableDesktop = window.matchMedia("(min-width: 768px)").matches && (navigator.hardwareConcurrency || 8) > 4 && !connection?.saveData;
      setMotionAllowed(!reduceMotion.matches && capableDesktop);
    };
    updateMotion();
    reduceMotion.addEventListener("change", updateMotion);
    window.addEventListener("resize", updateMotion);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", updateVisibility);
      reduceMotion.removeEventListener("change", updateMotion);
      window.removeEventListener("resize", updateMotion);
    };
  }, []);

  useEffect(() => {
    if (!motionAllowed || reduceMotion || !sectionRef.current || !copyRef.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const context = gsap.context(() => {
      gsap.to(copyRef.current, {
        y: -72,
        opacity: 0,
        scale: 0.97,
        ease: "none",
        scrollTrigger: {
          trigger: sectionRef.current!,
          start: "top top",
          end: "bottom top",
          scrub: 0.8,
        },
      });
    }, sectionRef);
    return () => context.revert();
  }, [motionAllowed, reduceMotion]);

  return (
    <section ref={sectionRef} id="home" className="relative isolate flex min-h-[100svh] items-center overflow-hidden bg-espresso text-ivory">
      <StaticBackdrop />
      <div className="absolute inset-0" aria-hidden="true">
        {motionAllowed && <Suspense fallback={null}><HeroScene active={active} motionAllowed={motionAllowed} /></Suspense>}
      </div>
      <div className="absolute inset-0 bg-gradient-to-r from-espresso via-espresso/80 to-espresso/15" aria-hidden="true" />
      <div className="absolute inset-0 bg-gradient-to-t from-espresso/65 via-transparent to-espresso/20" aria-hidden="true" />
      <div ref={copyRef} className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-16 pt-32 sm:px-8 lg:px-10">
        <motion.div className="max-w-2xl" initial={false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], staggerChildren: 0.12 }}>
          <motion.p initial={false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.08 }} className="mb-5 text-xs font-semibold uppercase tracking-[0.28em] text-champagne sm:text-sm">Romfawz Travels &amp; Tours</motion.p>
          <motion.h1 initial={false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.18, ease: [0.22, 1, 0.36, 1] }} className="font-heading text-4xl font-semibold leading-[1.12] tracking-tight text-ivory sm:text-5xl lg:text-7xl">
            Your Journey of Faith, <span className="text-champagne">Perfectly Guided.</span>
          </motion.h1>
          <motion.p initial={false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.34 }} className="mt-6 max-w-xl text-base leading-7 text-ivory/75 sm:text-lg sm:leading-8">
            Begin your Hajj or Umrah journey with thoughtful support for registration, visa, accommodation, meals and guidance at every step.
          </motion.p>
          <motion.div initial={false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.46 }} className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Button href="#contact">Register Interest</Button>
            <Button href="#packages" variant="secondary">View Packages</Button>
          </motion.div>
        </motion.div>
      </div>
      <div className="pointer-events-none absolute bottom-7 right-8 hidden items-center gap-3 text-[10px] uppercase tracking-[0.24em] text-ivory/45 md:flex">
        <span className="h-px w-10 bg-gold/60" /> A journey held in light
      </div>
    </section>
  );
}
