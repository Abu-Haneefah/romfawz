import Image from "next/image";
import { ArrowUpRight, Check } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { siteMedia } from "@/lib/site-media";

const promises = [
  "Clear guidance from registration to return",
  "Help coordinating travel essentials",
  "Warm, respectful support throughout",
];

export function AboutSection() {
  return (
    <Section id="about" className="overflow-hidden bg-ivory text-espresso">
      <Container className="grid items-center gap-14 lg:grid-cols-[0.95fr_1.05fr] lg:gap-20">
        <Reveal>
          <Badge className="bg-gold/20 text-cocoa">A journey with care</Badge>
          <h2 className="mt-6 max-w-xl font-heading text-4xl font-semibold leading-tight sm:text-5xl">
            A little more peace of mind,{" "}
            <span className="text-emerald">every step.</span>
          </h2>
          <p className="mt-6 max-w-xl text-base leading-8 text-cocoa/75">
            Romfawz Travels and Tours helps you prepare for Hajj and Umrah with
            thoughtful guidance, practical travel support and a team that stays
            close throughout the journey.
          </p>
          <ul className="mt-7 space-y-3">
            {promises.map((promise) => (
              <li
                key={promise}
                className="flex items-start gap-3 text-sm leading-6 text-cocoa"
              >
                <Check size={18} className="mt-0.5 shrink-0 text-emerald" />
                {promise}
              </li>
            ))}
          </ul>
          <Button
            href="#services"
            variant="primary"
            className="mt-8"
            style={{ backgroundColor: "#E3A92F", color: "#2B1810" }}
          >
            Discover our services <ArrowUpRight size={16} className="ml-2" />
          </Button>
        </Reveal>
        <Reveal delay={0.12} className="relative mx-auto w-full max-w-xl">
          <div className="relative aspect-[1.05/1] overflow-hidden rounded-[2rem] bg-sand/30 shadow-[0_30px_80px_rgba(43,24,16,0.15)]">
            <Image
              src={siteMedia.landscape.src}
              alt={siteMedia.landscape.alt}
              unoptimized
              fill
              sizes="(max-width: 1024px) 90vw, 44vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-espresso/60 via-transparent to-transparent" />
            <p className="absolute bottom-6 left-6 max-w-xs font-heading text-xl leading-7 text-white sm:bottom-8 sm:left-8 sm:text-2xl">
              Space to pause. Support to keep moving.
            </p>
          </div>
          <div className="absolute -bottom-8 -left-4 w-[45%] overflow-hidden rounded-2xl border-4 border-ivory bg-ivory shadow-xl sm:-left-10">
            <div className="relative aspect-[1.3/1]">
              <Image
                src={siteMedia.flight.src}
                alt={siteMedia.flight.alt}
                unoptimized
                fill
                sizes="(max-width: 640px) 38vw, 220px"
                className="object-cover"
              />
            </div>
            <p className="px-3 py-2 text-xs font-medium text-cocoa sm:px-4 sm:py-3">
              The journey begins with one step
            </p>
          </div>
          <div
            aria-hidden="true"
            className="absolute -right-5 -top-5 -z-10 size-28 rounded-full border border-gold/45 sm:-right-9 sm:-top-8 sm:size-40"
          />
        </Reveal>
      </Container>
    </Section>
  );
}
