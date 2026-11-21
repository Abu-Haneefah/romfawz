import { ChevronDown } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";

const questions = [
  { question: "What documents will I need?", answer: "Requirements depend on your service and travel period. Our team will share a current checklist when you enquire." },
  { question: "Can you help with visa processing?", answer: "Yes. Romfawz provides visa assistance and can explain the documents and steps relevant to your planned journey." },
  { question: "When should I register?", answer: "It is helpful to get in touch early, especially for Hajj season. Contact us to discuss current availability and timelines." },
  { question: "How do payments work?", answer: "Payment schedules vary by package and departure. Our team will explain the current terms before you make a commitment." },
  { question: "Can I travel with a group or family?", answer: "Tell us who you are travelling with when you enquire. We will discuss group arrangements and any relevant requirements." },
  { question: "Are there age or health requirements?", answer: "Requirements can vary by season and official guidance. Please tell us about any needs when you enquire so we can share the current information." },
  { question: "How large are the travel groups?", answer: "Group sizes depend on the departure. Our team can share current group details when you discuss a package." },
  { question: "What if I need to change or cancel?", answer: "Change and cancellation terms depend on the selected package and its suppliers. We will make the applicable terms clear before booking." },
];

export function FaqSection() {
  return <Section id="faq" className="bg-ivory text-espresso">
    <Container className="grid gap-12 lg:grid-cols-[0.7fr_1.3fr]">
      <Reveal className="max-w-md">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald">Good to know</p>
        <h2 className="mt-4 font-heading text-4xl font-semibold sm:text-5xl">Questions, answered.</h2>
        <p className="mt-5 text-base leading-7 text-cocoa/70">If you need a little more detail, our team is happy to talk through the next step.</p>
        <a href="#contact" className="mt-6 inline-flex text-sm font-semibold text-emerald hover:text-cocoa">Ask us a question <span className="ml-2" aria-hidden="true">↗</span></a>
      </Reveal>
      <div className="divide-y divide-sand/50 border-y border-sand/50">
        {questions.map(({ question, answer }, index) => <Reveal key={question} delay={index * 0.025}>
          <details className="group py-1" open={index === 0}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-heading text-base font-semibold marker:hidden sm:text-lg">
              {question}<ChevronDown size={19} className="shrink-0 text-emerald transition-transform group-open:rotate-180" />
            </summary>
            <p className="max-w-2xl pb-5 pr-8 text-sm leading-7 text-cocoa/70">{answer}</p>
          </details>
        </Reveal>)}
      </div>
    </Container>
  </Section>;
}
