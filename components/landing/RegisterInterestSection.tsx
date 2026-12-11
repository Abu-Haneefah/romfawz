import { ArrowRight, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";

export function RegisterInterestSection() {
  return <Section id="register-interest" className="bg-[#f3ecdf] text-espresso">
    <Container>
      <Reveal className="mx-auto max-w-3xl rounded-[1.75rem] border border-gold/25 bg-ivory p-7 text-center shadow-[0_20px_60px_rgba(43,24,16,0.08)] sm:p-12">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-gold/15 text-emerald"><ShieldCheck size={22} /></span>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.24em] text-emerald">Begin here</p>
        <h2 className="mt-3 font-heading text-3xl font-semibold leading-tight sm:text-4xl">Start your journey with Romfawz.</h2>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-cocoa/70">Create your pilgrim account with Google, then complete your Hajj or Umrah profile at your own pace.</p>
        <Link href="/login" className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-espresso px-6 py-3 text-sm font-semibold text-ivory transition hover:bg-emerald">Sign up with Google <ArrowRight size={16} /></Link>
      </Reveal>
    </Container>
  </Section>;
}
