import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarDays, Check, Clock3, Users } from "lucide-react";
import { ProgramRegistrationPanel } from "@/components/dashboard/ProgramRegistrationPanel";
import { discountedPrice, programPricingSchema, type ProgramTier } from "@/lib/program-pricing";

export type ProgramDetails = {
  id: string;
  type: string;
  title: string;
  description: string;
  price: number;
  currency: string;
  start_date: string | null;
  end_date: string | null;
  duration_days: number | null;
  capacity: number | null;
  inclusions: string[];
  image_url: string;
  pricing_mode?: "fixed" | "tiers" | "quote";
  pricing_tiers?: ProgramTier[] | unknown;
  image_urls?: unknown;
  discount_percent?: number | string | null;
  original_price?: number | string | null;
};

function formatDate(value: string | null) {
  if (!value) return null;
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-NG", { dateStyle: "long" }).format(date);
}

export function ProgramDetailsView({ program, returnHref, returnLabel, isAuthenticated, canRegister, returning = false, paymentPlan = "full", installments = 4 }: {
  program: ProgramDetails;
  returnHref: string;
  returnLabel: string;
  isAuthenticated: boolean;
  canRegister: boolean;
  returning?: boolean;
  paymentPlan?: "full" | "installments";
  installments?: number;
}) {
  const price = program.price > 0 ? new Intl.NumberFormat("en-NG", { style: "currency", currency: program.currency, maximumFractionDigits: 0 }).format(program.price) : "Request a quote";
  const dateRange = program.start_date ? `${formatDate(program.start_date)}${program.end_date ? ` – ${formatDate(program.end_date)}` : ""}` : "Dates shared on enquiry";
  const registerable = /^[0-9a-f-]{36}$/i.test(program.id);
  const parsedTiers = programPricingSchema.safeParse({ mode: "tiers", tiers: program.pricing_tiers || [] });
  const tiers = program.pricing_mode === "tiers" && parsedTiers.success ? parsedTiers.data.tiers : [];
  const quoteOnly = program.pricing_mode === "quote" || program.price <= 0;
  const discount = Number(program.discount_percent || 0);
  const money = (value: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: program.currency, maximumFractionDigits: 2 }).format(value);
  const gallery = Array.isArray(program.image_urls) ? program.image_urls.filter((url): url is string => typeof url === "string" && url.startsWith("https://") && url !== program.image_url) : [];

  return <div className="min-h-screen bg-[#f7f2e9] pb-16 text-[#35271d]">
    <div className="relative min-h-[420px] overflow-hidden bg-[#2b1810] sm:min-h-[500px]">
      <Image src={program.image_url} alt={`${program.title} program`} fill priority sizes="100vw" unoptimized className="object-cover opacity-75" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#2b1810]/90 via-[#2b1810]/55 to-[#2b1810]/10" />
      <div className="relative mx-auto flex min-h-[420px] max-w-7xl flex-col justify-between px-5 py-9 sm:min-h-[500px] sm:px-10 sm:py-12">
        <Link href={returnHref} className="inline-flex w-fit items-center gap-2 rounded-full border border-white/25 bg-[#2b1810]/25 px-4 py-2 text-xs font-semibold text-white backdrop-blur transition hover:bg-white/10"><ArrowLeft size={15} /> {returnLabel}</Link>
        <div className="max-w-3xl pb-3 text-white"><p className="text-[10px] font-bold uppercase tracking-[.22em] text-[#f3cc6b]">{program.type} with Romfawz</p><h1 className="mt-4 font-heading text-4xl font-semibold sm:text-6xl">{program.title}</h1><p className="mt-5 max-w-2xl text-sm leading-7 text-white/75 sm:text-base">{program.description}</p></div>
      </div>
    </div>
    <div className="mx-auto grid max-w-7xl gap-6 px-5 pt-8 sm:px-10 lg:grid-cols-[1fr_360px] lg:pt-12">
      <section className="space-y-6"><div className="grid gap-3 sm:grid-cols-3">
        <article className="rounded-2xl border border-[#e9dfd1] bg-white p-5"><CalendarDays size={18} className="text-[#a27a2c]" /><p className="mt-3 text-[10px] font-semibold uppercase tracking-wider text-[#897767]">Departure</p><p className="mt-1 text-sm font-semibold">{dateRange}</p></article>
        <article className="rounded-2xl border border-[#e9dfd1] bg-white p-5"><Clock3 size={18} className="text-[#a27a2c]" /><p className="mt-3 text-[10px] font-semibold uppercase tracking-wider text-[#897767]">Duration</p><p className="mt-1 text-sm font-semibold">{program.duration_days ? `${program.duration_days} days` : "Confirmed with departure"}</p></article>
        <article className="rounded-2xl border border-[#e9dfd1] bg-white p-5"><Users size={18} className="text-[#a27a2c]" /><p className="mt-3 text-[10px] font-semibold uppercase tracking-wider text-[#897767]">Availability</p><p className="mt-1 text-sm font-semibold">{program.capacity ? `${program.capacity} places` : "Ask about availability"}</p></article>
      </div>
      {gallery.length > 0 && <section className="rounded-2xl border border-[#e9dfd1] bg-white p-6"><h2 className="font-heading text-xl font-semibold">Program gallery</h2><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{gallery.map((url, index) => <a key={url} href={url} target="_blank" rel="noreferrer" className="relative aspect-[4/3] overflow-hidden rounded-xl bg-[#eee4d6]"><Image src={url} alt={`${program.title} photo ${index + 1}`} fill sizes="(max-width: 640px) 45vw, 25vw" unoptimized className="object-cover transition hover:scale-105" /></a>)}</div></section>}
      <article className="rounded-2xl border border-[#e9dfd1] bg-white p-6 sm:p-8"><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#9b7835]">Included in this program</p><h2 className="mt-2 font-heading text-2xl font-semibold">Your journey, thoughtfully supported</h2>{program.inclusions.length ? <ul className="mt-6 grid gap-4 sm:grid-cols-2">{program.inclusions.map((inclusion, index) => <li key={`${program.id}-inclusion-${index}`} className="flex items-start gap-3 text-sm leading-6 text-[#6f5d4c]"><span className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#edf4ef] text-[#28735f]"><Check size={12} /></span>{inclusion}</li>)}</ul> : <p className="mt-4 text-sm text-[#806e5e]">Our travel team can share the detailed itinerary and services for this program.</p>}<p className="mt-7 border-t border-[#eee6db] pt-5 text-xs leading-6 text-[#897767]">Program details can vary by departure. Our team will confirm the itinerary, travel requirements, accommodation, and available options with you.</p></article></section>
      <aside className="h-fit rounded-2xl border border-[#e9dfd1] bg-white p-6 shadow-[0_12px_40px_-30px_rgba(43,24,16,.5)] lg:sticky lg:top-6"><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#9b7835]">Program price</p><p className="mt-2 font-heading text-3xl font-semibold">{tiers.length ? `From ${price}` : price}</p>{discount > 0 && <p className="mt-2 text-xs text-[#80632b]"><span className="rounded-full bg-[#f7edce] px-2 py-1 font-semibold">{discount}% off</span> <del>{money(Number(program.original_price || 0))}</del></p>}<p className="mt-2 text-xs leading-5 text-[#897767]">{program.price > 0 ? "Price per pilgrim. Review the program and choose how you want to pay before you register." : "Contact Romfawz for current pricing and departure options."}</p>{tiers.length > 0 && <div className="mt-5 space-y-3">{tiers.map((tier, index) => <div key={index} className="rounded-xl border border-[#e9dfd1] p-3"><h3 className="font-semibold">{tier.name}</h3>{tier.rooms.map((room, j) => <p key={j} className="mt-1 text-xs text-[#796958]">{room.label} · {discount > 0 && <del className="mr-2">{money(Number(room.price))}</del>}{money(discountedPrice(Number(room.price), discount))}</p>)}</div>)}</div>}{registerable ? <ProgramRegistrationPanel tiers={tiers} quoteOnly={quoteOnly} packageId={program.id} title={program.title} price={program.price} currency={program.currency} isAuthenticated={isAuthenticated} canRegister={canRegister} returning={returning} initialPlan={paymentPlan} initialCount={installments} /> : <a href="https://wa.me/2349132249904" className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#e3a92f] px-5 py-3 text-sm font-semibold text-[#2b1810] transition hover:bg-[#f3cc6b]">Ask about this journey <ArrowRight size={16} /></a>}</aside>
    </div>
  </div>;
}
