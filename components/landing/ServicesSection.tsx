import { BedDouble, Bus, ClipboardCheck, Compass, Headset, Plane, Soup, Stamp } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";

const services = [
  { title: "Hajj registration", text: "Guidance through your registration and preparation.", Icon: ClipboardCheck },
  { title: "Umrah registration", text: "Support for planning a meaningful Umrah journey.", Icon: Compass },
  { title: "Visa processing", text: "Help understanding documents and visa requirements.", Icon: Stamp },
  { title: "Accommodation", text: "Stay options coordinated around your itinerary.", Icon: BedDouble },
  { title: "Meals", text: "Meal arrangements planned as part of your trip.", Icon: Soup },
  { title: "Transport and flights", text: "Travel connections and ground transport support.", Icon: Plane },
  { title: "Ziyarah", text: "Help planning visits to places of historical significance.", Icon: Bus },
  { title: "Guidance and support", text: "A team available to help as your journey unfolds.", Icon: Headset },
];

export function ServicesSection() {
  return <Section id="services" className="bg-[#f3ecdf] text-espresso">
    <Container>
      <Reveal className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald">Thoughtful support</p>
        <h2 className="mt-4 font-heading text-4xl font-semibold sm:text-5xl">The details, taken care of.</h2>
        <p className="mt-5 text-base leading-7 text-cocoa/70">Practical help for the parts of travel that can feel like a lot to manage alone.</p>
      </Reveal>
      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {services.map(({ title, text, Icon }, index) => <Reveal key={title} delay={(index % 4) * 0.04} className="h-full">
          <article className="group h-full rounded-2xl border border-cocoa/10 bg-ivory p-6 transition duration-300 hover:-translate-y-1 hover:border-gold/70 hover:shadow-[0_16px_36px_rgba(43,24,16,0.08)]">
            <span className="grid size-12 place-items-center rounded-2xl bg-emerald/10 text-emerald transition group-hover:bg-emerald group-hover:text-ivory"><Icon size={21} strokeWidth={1.7} /></span>
            <h3 className="mt-5 font-heading text-lg font-semibold">{title}</h3>
            <p className="mt-2 text-sm leading-6 text-cocoa/65">{text}</p>
          </article>
        </Reveal>)}
      </div>
    </Container>
  </Section>;
}
