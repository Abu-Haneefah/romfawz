import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

type Props = { searchParams: Promise<{ error?: string }> };

const messages: Record<string, string> = {
  configuration: "Admin sign-in is unavailable because the Supabase URL or publishable key is missing or invalid. Check the Vercel environment variables and try again after redeploying.",
  credentials: "We couldn’t sign you in with those details. Check your email and password and try again.",
  unauthorized: "This account does not have super admin access.",
};

export default function AdminLogin({ searchParams }: Props) {
  return <main className="min-h-screen bg-[#f5efe4] px-4 py-8 text-espresso sm:px-8">
    <div className="mx-auto grid min-h-[calc(100svh-4rem)] max-w-6xl overflow-hidden rounded-[2rem] bg-white shadow-[0_30px_100px_-45px_rgba(43,24,16,.5)] lg:grid-cols-[1.05fr_.95fr]">
      <section className="relative hidden min-h-[680px] flex-col justify-between overflow-hidden bg-espresso p-12 text-ivory lg:flex">
        <Image src="/romfawz-logo-original.png" alt="Romfawz Travels and Tours" width={145} height={70} className="relative z-10 h-14 w-auto object-contain object-left" priority />
        <div aria-hidden="true" className="absolute inset-0 opacity-45"><Image src="https://images.unsplash.com/photo-1565330770968-0240c0046ce3?auto=format&fit=crop&w=1400&q=80" alt="" fill sizes="50vw" unoptimized className="object-cover object-center" /></div>
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_65%_45%,rgba(227,169,47,.27),transparent_42%),linear-gradient(145deg,#2b1810_18%,#482b1c_100%)]" />
        <div aria-hidden="true" className="absolute right-[-8%] top-[20%] h-[390px] w-[390px] rotate-[-8deg] opacity-80">
          <div className="absolute inset-x-[18%] bottom-[13%] h-[58%] border-x border-[#e6bc63]/50 bg-gradient-to-r from-[#0c0b0b] via-[#211813] to-[#080808] shadow-[0_30px_90px_rgba(0,0,0,.45)]" />
          <div className="absolute inset-x-[18%] bottom-[55%] h-[6%] border-y border-[#f3cc6b] bg-[#c99325] shadow-[0_0_30px_rgba(227,169,47,.3)]" />
          <div className="absolute inset-x-[12%] bottom-[11%] h-[5%] rounded-full bg-[#f3cc6b]/55 blur-xl" />
          <div className="absolute inset-x-[18%] bottom-[71%] h-[13%] bg-gradient-to-b from-[#211a16] to-transparent" />
          <div className="absolute inset-x-[11%] bottom-[13%] h-[59%] border border-[#e8cd93]/10" />
        </div>
        <div className="relative z-10 max-w-md">
          <span className="text-[11px] font-semibold uppercase tracking-[.28em] text-champagne">ROMFAWZ · ADMINISTRATION</span>
          <h1 className="mt-5 font-heading text-4xl font-semibold leading-tight">Welcome back, admin.</h1>
          <p className="mt-5 max-w-sm text-sm leading-7 text-ivory/65">A calm place to support every pilgrim’s journey, review payments and keep upcoming departures on track.</p>
          <div className="mt-9 flex items-center gap-3 text-xs text-ivory/55"><ShieldCheck size={17} className="text-champagne" /> Secure access for authorized Romfawz administrators</div>
        </div>
        <p className="relative z-10 text-xs text-ivory/35">Your journey of faith, thoughtfully guided.</p>
      </section>

      <section className="flex items-center justify-center px-5 py-12 sm:px-12 lg:px-16">
        <div className="w-full max-w-md">
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-[#745b4b] transition hover:text-espresso"><ArrowLeft size={16} /> Back to Romfawz</Link>
          <div className="mt-10">
            <p className="text-[11px] font-semibold uppercase tracking-[.22em] text-[#9d7830]">Admin portal</p>
            <h2 className="mt-3 font-heading text-3xl font-semibold tracking-tight sm:text-[2.6rem]">Welcome back</h2>
            <p className="mt-3 text-sm leading-6 text-[#806d5d]">Sign in to continue to your dashboard.</p>
          </div>
          <Suspense fallback={null}><LoginError searchParams={searchParams} /></Suspense>
          <AdminLoginForm />
          <div className="mt-7 flex gap-3 rounded-xl bg-[#f8f4ec] p-4 text-xs leading-5 text-[#725e4d]"><ShieldCheck size={17} className="mt-0.5 shrink-0 text-[#0f5c4d]" /><p>Admin permissions are verified securely after sign in. Every review and payment decision is recorded.</p></div>
        </div>
      </section>
    </div>
  </main>;
}

async function LoginError({ searchParams }: Props) {
  const { error } = await searchParams;
  if (!error) return null;
  return <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-800">{messages[error] ?? "Please try again."}</div>;
}
