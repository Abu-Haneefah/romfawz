import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";

export default function PilgrimLoginPage() {
  return <main className="min-h-screen bg-[#f5efe4] px-4 py-8 text-espresso sm:px-8">
    <div className="mx-auto grid min-h-[calc(100svh-4rem)] max-w-6xl overflow-hidden rounded-[2rem] bg-white shadow-[0_30px_100px_-45px_rgba(43,24,16,.5)] lg:grid-cols-[1.05fr_.95fr]">
      <section className="relative hidden min-h-[660px] flex-col justify-between overflow-hidden bg-espresso p-12 text-ivory lg:flex">
        <Image src="/romfawz-logo-original.png" alt="Romfawz Travels and Tours" width={145} height={70} className="relative z-10 h-14 w-auto object-contain object-left" priority />
        <div aria-hidden="true" className="absolute inset-0 opacity-45"><Image src="https://images.unsplash.com/photo-1565330770968-0240c0046ce3?auto=format&fit=crop&w=1400&q=80" alt="" fill sizes="50vw" unoptimized className="object-cover object-center" /></div>
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_65%_45%,rgba(227,169,47,.27),transparent_42%),linear-gradient(145deg,#2b1810_18%,#482b1c_100%)]" />
        <div className="relative z-10 max-w-md"><span className="text-[11px] font-semibold uppercase tracking-[.28em] text-champagne">YOUR PILGRIMAGE, THOUGHTFULLY GUIDED</span><h1 className="mt-5 font-heading text-4xl font-semibold leading-tight">Begin your journey with confidence.</h1><p className="mt-5 max-w-sm text-sm leading-7 text-ivory/65">Sign in securely, complete your Hajj or Umrah profile at your own pace, and keep your travel details together in one place.</p><div className="mt-9 flex items-center gap-3 text-xs text-ivory/55"><ShieldCheck size={17} className="text-champagne" /> Your information is kept in your private pilgrim account</div></div>
        <p className="relative z-10 text-xs text-ivory/35">Your journey of faith, thoughtfully guided.</p>
      </section>
      <section className="flex items-center justify-center px-5 py-12 sm:px-12 lg:px-16"><div className="w-full max-w-md">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-[#745b4b] transition hover:text-espresso"><ArrowLeft size={16} /> Back to Romfawz</Link>
        <div className="mt-12"><p className="text-[11px] font-semibold uppercase tracking-[.22em] text-[#9d7830]">Pilgrim account</p><h2 className="mt-3 font-heading text-3xl font-semibold tracking-tight sm:text-[2.6rem]">Welcome</h2><p className="mt-3 text-sm leading-6 text-[#806d5d]">Use your Google account to continue to your Romfawz dashboard.</p></div>
        <div className="mt-8"><Suspense fallback={<div className="h-12 animate-pulse rounded-xl bg-[#f1e7d6]" />}><GoogleSignInButton /></Suspense></div>
        <p className="mt-8 border-t border-[#eee6dc] pt-5 text-center text-[11px] leading-5 text-[#897767]">By continuing, you agree to provide accurate details for your Hajj or Umrah application. Need help? <a href="https://wa.me/2349132249904" className="font-semibold text-[#0f5c4d]">Contact our team</a>.</p>
      </div></section>
    </div>
  </main>;
}
