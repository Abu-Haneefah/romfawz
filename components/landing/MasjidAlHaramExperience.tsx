"use client";

import dynamic from "next/dynamic";
import { ArrowLeft, ArrowRight, Grip, Maximize, Minimize, MoveUpRight } from "lucide-react";
import { Suspense, useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { masjidViewpoints } from "@/lib/masjid-viewpoints";

const MasjidAlHaramScene = dynamic(() => import("@/components/three/MasjidAlHaramScene"), { ssr: false, loading: () => null });

export default function MasjidAlHaramExperience() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const progress = useRef({ value: 0 });
  const look = useRef({ yaw: 0, pitch: 0 });
  const drag = useRef<{ pointerId: number; x: number; y: number } | null>(null);
  const scrollTriggerApi = useRef<{ getById: (id: string) => { start: number; end: number } | null | undefined } | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);
  const [forceInteractive, setForceInteractive] = useState(false);
  const [loadScene, setLoadScene] = useState(false);
  const [active, setActive] = useState(false);
  const [viewpoint, setViewpoint] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [showDetailedModel, setShowDetailedModel] = useState(false);

  useEffect(() => {
    const syncFullscreen = () => setFullscreen(document.fullscreenElement === stageRef.current);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.fullscreenElement) setFullscreen(false);
    };
    document.addEventListener("fullscreenchange", syncFullscreen);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("fullscreenchange", syncFullscreen);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    const updateMode = () => {
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
      const lowPower = (navigator.hardwareConcurrency || 8) <= 4 || Boolean(connection?.saveData);
      setFallbackMode(!forceInteractive && (reducedMotion || lowPower));
    };
    updateMode();
    window.addEventListener("resize", updateMode);
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    preference.addEventListener("change", updateMode);
    return () => {
      window.removeEventListener("resize", updateMode);
      preference.removeEventListener("change", updateMode);
    };
  }, [forceInteractive]);

  useEffect(() => {
    if (fallbackMode || !sectionRef.current) return;
    const target = sectionRef.current;
    const preload = new IntersectionObserver(([entry]) => setLoadScene(entry.isIntersecting), { rootMargin: "350px 0px" });
    const visibility = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting && document.visibilityState === "visible"), { threshold: 0.05 });
    preload.observe(target);
    visibility.observe(target);
    const updateVisibility = () => setActive(document.visibilityState === "visible" && target.getBoundingClientRect().top < window.innerHeight && target.getBoundingClientRect().bottom > 0);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      preload.disconnect();
      visibility.disconnect();
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, [fallbackMode]);

  useEffect(() => {
    if (fallbackMode || !loadScene || showDetailedModel || !sectionRef.current || !stageRef.current) return;
    let cancelled = false;
    let revert: (() => void) | undefined;
    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([gsapModule, scrollModule]) => {
      if (cancelled || !sectionRef.current || !stageRef.current) return;
      const { gsap } = gsapModule;
      gsap.registerPlugin(scrollModule.ScrollTrigger);
      scrollTriggerApi.current = scrollModule.ScrollTrigger;
      const context = gsap.context(() => {
        gsap.to(progress.current, {
          value: 1,
          ease: "none",
          scrollTrigger: {
            id: "masjid-walkthrough",
            trigger: sectionRef.current!,
            start: "top top",
            end: "+=440%",
            scrub: 0.8,
            pin: stageRef.current!,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              progress.current.value = self.progress;
              setViewpoint(Math.min(masjidViewpoints.length - 1, Math.round(self.progress * (masjidViewpoints.length - 1))));
            },
          },
        });
      }, sectionRef);
      revert = () => context.revert();
    });
    return () => { cancelled = true; revert?.(); scrollTriggerApi.current = null; };
  }, [fallbackMode, loadScene, showDetailedModel]);

  const navigateToView = useCallback((index: number) => {
    look.current = { yaw: 0, pitch: 0 };
    if (fullscreen) {
      progress.current.value = index / (masjidViewpoints.length - 1);
      setViewpoint(index);
      return;
    }
    const trigger = scrollTriggerApi.current?.getById("masjid-walkthrough");
    const fraction = index / (masjidViewpoints.length - 1);
    if (trigger) {
      window.scrollTo({ top: trigger.start + (trigger.end - trigger.start) * fraction, behavior: "smooth" });
    } else {
      progress.current.value = fraction;
      setViewpoint(index);
    }
  }, [fullscreen]);

  const toggleFullscreen = async () => {
    const stage = stageRef.current;
    if (!stage) return;
    if (document.fullscreenElement === stage) {
      await document.exitFullscreen();
      return;
    }
    if (fullscreen) {
      setFullscreen(false);
      return;
    }
    if (stage.requestFullscreen) {
      try {
        await stage.requestFullscreen();
        return;
      } catch {
        // Fall back to the in-page full-window layout below.
      }
    }
    setFullscreen(true);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("[data-tour-control]")) return;
    drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current || drag.current.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    look.current.yaw = ((look.current.yaw - dx * 0.004 + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    look.current.pitch = Math.max(-0.4, Math.min(0.55, look.current.pitch - dy * 0.003));
  };
  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId === event.pointerId) drag.current = null;
  };

  const current = masjidViewpoints[viewpoint];
  return <section ref={sectionRef} id="masjid-al-haram" className="bg-[#f3ecdf] text-espresso">
    {fallbackMode ? <div className="mx-auto min-h-[100svh] max-w-7xl px-5 py-8 sm:px-8 sm:py-24 lg:px-10">
      <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald">An architectural view</p>
          <h2 className="mt-4 max-w-xl font-heading text-4xl font-semibold leading-tight sm:text-5xl">Walk through Masjid al-Haram.</h2>
        </div>
        <p className="max-w-2xl text-sm leading-7 text-cocoa/80">A stylized walkthrough of the courtyard, arcades and minarets. This visual illustration is designed for orientation and is not a measured architectural survey.</p>
      </div>
      <div className="mt-8 overflow-hidden rounded-3xl border border-sand/50 bg-gradient-to-br from-[#faf5ea] via-[#efe4d1] to-[#dfd0b1] p-4 sm:p-8">
        <svg viewBox="0 0 900 380" role="img" aria-label="Illustration of the central courtyard, arcades and minarets" className="mx-auto max-h-[340px] w-full">
          <path d="M145 247 450 90 755 247 450 354Z" fill="#dfd2bc" stroke="#bda980" strokeWidth="3" />
          <path d="M200 226 450 98 700 226 450 331Z" fill="#eee5d6" stroke="#c8b68e" strokeWidth="4" />
          <path d="M200 226 450 98 700 226" fill="none" stroke="#8d7652" strokeWidth="12" strokeLinejoin="round" />
          <path d="M230 226v-40q0-17 18-26t18 8v39m37-39v-39q0-18 20-28t20 8v39m36-40V88q0-18 20-28t20 8v40m36-41V68q0-16 20-26t20 8v40m36-40V88q0-18 20-28t20 8v39m36-39v39m36-39v39" fill="none" stroke="#c2ae86" strokeWidth="7" />
          <path d="M228 229 450 116l223 113v29L450 374 228 258Z" fill="#e9ddc9" stroke="#baa77f" strokeWidth="4" />
          <path d="M330 275 450 214l120 61v36l-120 63-120-63Z" fill="#241b15" stroke="#b99552" strokeWidth="3" />
          <path d="m330 275 120 61 120-61v15l-120 63-120-63Z" fill="#d4a640" />
          <g fill="#d0bd99" stroke="#a88e5e" strokeWidth="3"><path d="M210 203v-87h16v87m-24-87 16-31 16 31Zm470 24V53h16v174m-24-150 16-31 16 31ZM146 250v-91h16v83m-24-83 16-31 16 31Zm590 0v-91h16v83m-24-83 16-31 16 31Z" /></g>
          <path d="M184 228 450 92l266 136M160 248 450 100l290 148" fill="none" stroke="#e3a92f" strokeOpacity=".56" strokeWidth="2" />
        </svg>
      </div>
      <div className="mt-5 flex justify-center">
        <button type="button" onClick={() => { setForceInteractive(true); setFallbackMode(false); }} className="min-h-11 shrink-0 rounded-full bg-espresso px-5 py-3 text-sm font-semibold text-ivory transition hover:bg-emerald focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald">Start the 3D walkthrough</button>
      </div>
    </div> : <div
      ref={stageRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      className={`relative flex touch-pan-y select-none items-center overflow-hidden bg-[#f3ecdf] ${fullscreen ? "fixed inset-0 z-[100] h-[100dvh] min-h-[100dvh] w-screen" : "min-h-[100svh]"}`}
    >
      <div aria-hidden="true" className="absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_58%_52%,rgba(227,169,47,0.2),transparent_43%),linear-gradient(135deg,#e8decc,#faf5ea_56%,#e2d6c1)]" />
        {loadScene && <Suspense fallback={null}><MasjidAlHaramScene active={active} progress={progress} look={look} /></Suspense>}
      </div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-espresso/45 via-transparent to-espresso/55" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-center px-4 pt-5 sm:justify-start sm:px-8 sm:pt-8">
        <div className="pointer-events-auto flex max-w-md items-start gap-3 rounded-2xl border border-white/20 bg-[#17121b]/80 p-4 text-ivory shadow-xl backdrop-blur-md sm:gap-4 sm:p-6">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-champagne">{showDetailedModel ? "Full architectural model" : "A guided 3D walk"}</p>
            <h2 className="mt-2 font-heading text-xl font-semibold leading-tight sm:text-3xl">{showDetailedModel ? "Explore the full Masjid model." : "Walk through Masjid al-Haram."}</h2>
            <p className="mt-2 text-sm leading-6 text-ivory/80">{showDetailedModel ? "Drag to look around. Use the model controls for first-person movement and full screen." : "Drag to look around. Scroll or choose a viewpoint to move through the courtyard and arcades."}</p>
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <button type="button" data-tour-control onClick={() => setShowDetailedModel((shown) => !shown)} className="min-h-11 rounded-full border border-white/25 px-4 text-xs font-semibold text-ivory transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne">{showDetailedModel ? "Guided walk" : "Detailed model"}</button>
            <button type="button" data-tour-control onClick={toggleFullscreen} aria-label={fullscreen ? "Exit full screen" : "Enter full screen"} title={fullscreen ? "Exit full screen" : "Enter full screen"} className="grid size-11 shrink-0 place-items-center rounded-full border border-white/25 text-ivory transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne">
              {fullscreen ? <Minimize size={19} aria-hidden="true" /> : <Maximize size={19} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col items-center px-3 pb-5 sm:pb-8">
        {showDetailedModel ? <div className="pointer-events-auto flex w-full max-w-3xl items-center justify-between gap-4 rounded-2xl border border-white/25 bg-[#17121b]/85 p-4 text-ivory shadow-2xl backdrop-blur-lg">
          <div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-champagne">3D model by <a href="https://sketchfab.com/nuralam018" target="_blank" rel="noopener noreferrer" className="underline decoration-gold/70 underline-offset-2">nuralam018</a> on Sketchfab</p><p className="mt-1 truncate text-xs text-ivory/75">If the full model is slow on your device, return to the lightweight guided walk.</p></div>
          <button type="button" data-tour-control onClick={() => setShowDetailedModel(false)} className="min-h-11 shrink-0 rounded-full bg-gold px-4 py-2 text-xs font-semibold text-espresso transition hover:bg-champagne focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne">Guided walk</button>
        </div> : <div className="pointer-events-auto w-full max-w-3xl rounded-2xl border border-white/25 bg-[#17121b]/85 p-3 text-ivory shadow-2xl backdrop-blur-lg sm:p-4">
          <div className="mb-3 flex items-center justify-between gap-3 px-1">
            <div aria-live="polite" aria-atomic="true" className="min-w-0">
              <p className="truncate text-[10px] font-semibold uppercase tracking-[0.2em] text-champagne">View 0{viewpoint + 1} / 0{masjidViewpoints.length}</p>
              <p className="truncate font-heading text-base font-semibold sm:text-lg">{current.label}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-ivory/75"><Grip size={14} aria-hidden="true" /><span className="hidden sm:inline">Drag to look</span><MoveUpRight size={14} aria-hidden="true" /></div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" data-tour-control aria-label="Previous viewpoint" onClick={() => navigateToView(Math.max(0, viewpoint - 1))} disabled={viewpoint === 0} className="grid size-10 shrink-0 place-items-center rounded-full border border-white/20 text-ivory transition hover:bg-white/10 disabled:opacity-40"><ArrowLeft size={18} /></button>
            <nav aria-label="Masjid al-Haram viewpoints" className="flex min-w-0 flex-1 items-center justify-start gap-1.5 overflow-x-auto py-1 sm:justify-center sm:gap-2">
              {masjidViewpoints.map((item, index) => <button key={item.label} type="button" data-tour-control onClick={() => navigateToView(index)} aria-current={index === viewpoint ? "step" : undefined} aria-label={`Go to view ${index + 1}: ${item.label}`} className={`size-2.5 shrink-0 rounded-full transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-champagne sm:size-3 ${index === viewpoint ? "bg-champagne ring-4 ring-gold/25" : "bg-ivory/45 hover:bg-ivory"}`} />)}
            </nav>
            <button type="button" data-tour-control aria-label="Next viewpoint" onClick={() => navigateToView(Math.min(masjidViewpoints.length - 1, viewpoint + 1))} disabled={viewpoint === masjidViewpoints.length - 1} className="grid size-10 shrink-0 place-items-center rounded-full border border-white/20 text-ivory transition hover:bg-white/10 disabled:opacity-40"><ArrowRight size={18} /></button>
          </div>
          <p className="mt-2 px-1 text-xs leading-5 text-ivory/75">{current.detail} <span className="hidden sm:inline"> · Stylized 3D reconstruction for visual orientation.</span></p>
        </div>}
        <p className="mt-2 text-center text-[10px] uppercase tracking-[0.18em] text-white/85">{showDetailedModel ? "Drag to look · use WASD or arrow keys to walk · model supports full screen" : "Scroll to walk · drag to explore · use arrows to move between views"}</p>
      </div>
      {showDetailedModel && <div className="absolute inset-0 z-[1] bg-[#17121b]">
        <iframe
          title="Interactive detailed model of Masjid al-Haram by nuralam018 on Sketchfab"
          src="https://sketchfab.com/models/7d84e450db6240bd9add035640ba2005/embed?autostart=1&navigation=fps&ui_infos=0&ui_controls=1&ui_watermark=1&ui_theme=dark&dnt=1"
          className="h-full w-full border-0"
          allow="autoplay; fullscreen; xr-spatial-tracking"
          allowFullScreen
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
        />
      </div>}
    </div>}
  </section>;
}
