import { ArrowDown, ArrowUpRight, ClipboardList, FileCheck2, HeartHandshake, Plane } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";

const steps = [
  { title: "Tell us what you need", text: "Share your preferred service and travel period.", Icon: ClipboardList },
  { title: "Plan with our team", text: "Review options, documents and the next steps together.", Icon: HeartHandshake },
  { title: "Prepare your documents", text: "Get support as you work through the necessary details.", Icon: FileCheck2 },
  { title: "Travel with guidance", text: "Stay connected with your group and our support team.", Icon: Plane },
];

export function HowItWorksSection() {
  return <Section id="how-it-works" className="bg-ivory text-espresso">
    <Container>
      <Reveal className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald">A clear path forward</p>
        <h2 className="mt-4 font-heading text-4xl font-semibold sm:text-5xl">Four steps. One team beside you.</h2>
      </Reveal>
      <div className="relative mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="absolute left-[12%] right-[12%] top-8 hidden h-px bg-sand/70 lg:block" />
        {steps.map(({ title, text, Icon }, index) => <Reveal key={title} delay={index * 0.08} className="relative">
          <article className="h-full rounded-2xl border border-sand/40 bg-white p-6 sm:p-7">
            <div className="relative z-10 flex items-center justify-between">
              <span className="grid size-16 place-items-center rounded-full border-4 border-ivory bg-emerald text-ivory shadow-[0_0_0_1px_rgba(15,92,77,.2)]"><Icon size={23} strokeWidth={1.7} /></span>
              <span className="font-heading text-4xl font-semibold text-sand/70">0{index + 1}</span>
            </div>
            <h3 className="mt-6 font-heading text-lg font-semibold">{title}</h3>
            <p className="mt-2 text-sm leading-6 text-cocoa/65">{text}</p>
            {index < steps.length - 1 && <ArrowDown size={16} className="absolute -bottom-3 left-1/2 z-10 rotate-[-90deg] text-gold lg:hidden" />}
          </article>
        </Reveal>)}
      </div>
      <a href="#register-interest" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-emerald hover:text-cocoa">Start with a conversation <ArrowUpRight size={16} /></a>
    </Container>
  </Section>;
}
