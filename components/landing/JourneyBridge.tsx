"use client";

import { useEffect, useRef } from "react";

export default function JourneyBridge() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const lightRef = useRef<SVGCircleElement>(null);

  useEffect(() => {
    const path = pathRef.current;
    const section = sectionRef.current;
    const light = lightRef.current;
    if (!path || !section || !light) return;
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let context: { revert: () => void } | undefined;
    let cancelled = false;
    let hasEntered = false;
    let initialized = false;
    const setup = async () => {
      if (cancelled || initialized || motionPreference.matches || !hasEntered) return;
      const [gsapModule, scrollModule] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (cancelled || motionPreference.matches) return;
      const { gsap } = gsapModule;
      gsap.registerPlugin(scrollModule.ScrollTrigger);
      initialized = true;
      context = gsap.context(() => {
        const length = path.getTotalLength();
        path.style.strokeDasharray = `${length}`;
        path.style.strokeDashoffset = `${length}`;
        scrollModule.ScrollTrigger.create({
          trigger: section,
          start: "top bottom",
          end: "bottom top",
          scrub: 0.6,
          onUpdate: (self) => {
            const drawn = self.progress * length;
            path.style.strokeDashoffset = `${length - drawn}`;
            const point = path.getPointAtLength(drawn);
            light.setAttribute("cx", `${point.x}`);
            light.setAttribute("cy", `${point.y}`);
            light.setAttribute("opacity", `${Math.sin(self.progress * Math.PI) * 0.95}`);
          },
        });
      }, section);
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      hasEntered = true;
      observer.disconnect();
      void setup();
    }, { rootMargin: "0px", threshold: 0.01 });
    observer.observe(section);
    const updateMotion = () => {
      if (motionPreference.matches) {
        context?.revert();
        context = undefined;
        initialized = false;
        path.style.strokeDasharray = "none";
        path.style.strokeDashoffset = "0";
        light.setAttribute("opacity", "0");
      } else {
        void setup();
      }
    };
    motionPreference.addEventListener("change", updateMotion);
    updateMotion();
    return () => { cancelled = true; observer.disconnect(); motionPreference.removeEventListener("change", updateMotion); context?.revert(); };
  }, []);

  return <div ref={sectionRef} aria-hidden="true" className="relative -mt-px h-48 overflow-hidden bg-[linear-gradient(180deg,#2b1810_0%,#21151b_56%,#17121b_100%)] sm:h-60">
    <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-espresso/40 to-transparent" />
    <svg viewBox="0 0 1000 300" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
      <defs>
        <filter id="journey-glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="5" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      <path d="M 820 -12 C 870 92 657 112 585 166 C 530 208 523 249 500 315" fill="none" stroke="#e3a92f" strokeOpacity=".7" strokeWidth="1.5" />
      <path ref={pathRef} d="M 820 -12 C 870 92 657 112 585 166 C 530 208 523 249 500 315" fill="none" stroke="#f3cc6b" strokeWidth="2.5" filter="url(#journey-glow)" />
      <circle ref={lightRef} cx="820" cy="0" r="5" fill="#fff2c8" filter="url(#journey-glow)" />
      <circle cx="500" cy="285" r="42" fill="#e3a92f" opacity=".07" />
    </svg>
    <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-3 whitespace-nowrap text-[9px] font-medium uppercase tracking-[0.28em] text-ivory/70 sm:bottom-7">
      <span className="h-px w-8 bg-gold/35" /> The path unfolds <span className="h-px w-8 bg-gold/35" />
    </div>
  </div>;
}
