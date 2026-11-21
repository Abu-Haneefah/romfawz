import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { LeadForm } from "@/components/landing/LeadForm";

export function RegisterInterestSection() {
  return <Section id="register-interest" className="bg-[#f3ecdf] text-espresso">
    <Container className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
      <Reveal className="max-w-lg">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald">Begin here</p>
        <h2 className="mt-4 font-heading text-4xl font-semibold leading-tight sm:text-5xl">Tell us about the journey you have in mind.</h2>
        <p className="mt-5 text-base leading-7 text-cocoa/70">Share a few details and our team can help you explore the next steps for Hajj or Umrah.</p>
        <div className="mt-8 rounded-2xl border border-gold/35 bg-gold/10 p-5">
          <p className="font-heading text-lg font-semibold">A real conversation, at your pace.</p>
          <p className="mt-2 text-sm leading-6 text-cocoa/70">There is no obligation when you register your interest.</p>
        </div>
      </Reveal>
      <Reveal delay={0.08} className="rounded-[1.5rem] border border-sand/50 bg-ivory p-6 shadow-[0_20px_60px_rgba(43,24,16,0.08)] sm:p-9">
        <LeadForm />
      </Reveal>
    </Container>
  </Section>;
}
