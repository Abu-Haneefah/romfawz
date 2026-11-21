import { BadgeCheck, Compass, Headset, PlaneTakeoff } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";

const points = [
  { label: "Pilgrimage travel support", Icon: BadgeCheck },
  { label: "Visa assistance", Icon: Compass },
  { label: "Guided group journeys", Icon: PlaneTakeoff },
  { label: "Support at every step", Icon: Headset },
];

export function TrustBar() {
  return <section aria-label="Our service commitments" className="relative z-10 border-y border-sand/20 bg-ivory">
    <Container className="grid grid-cols-2 gap-y-5 py-6 sm:grid-cols-4 sm:py-7">
      {points.map(({ label, Icon }, index) => <Reveal key={label} delay={index * 0.06} className="flex items-center gap-3 text-cocoa">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gold/15 text-emerald"><Icon size={17} strokeWidth={1.8} /></span>
        <span className="text-xs font-medium leading-5 sm:text-sm">{label}</span>
      </Reveal>)}
    </Container>
  </section>;
}
