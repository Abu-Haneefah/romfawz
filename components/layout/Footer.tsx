import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { Container } from "@/components/ui/Container";

const footerLinks = [
  ["About us", "#about"],
  ["Our services", "#services"],
  ["Packages", "#packages"],
  ["Journey gallery", "#journey-gallery"],
  ["Frequently asked questions", "#faq"],
];

export function Footer() {
  return (
    <footer
      id="contact"
      className="border-t border-ivory/10 bg-[#21120d] py-14 text-ivory"
    >
      <Container>
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Link
              href="#home"
              aria-label="Romfawz home"
              className="relative mb-5 block h-14 w-44"
            >
              <Image
                src="/romfawz-logo-original.png"
                alt="Romfawz Travels and Tours"
                fill
                sizes="176px"
                className="object-contain object-left"
              />
            </Link>
            <p className="max-w-sm text-sm leading-7 text-ivory/65">
              Your journey of faith, thoughtfully guided. We support pilgrims
              through every step of their Hajj and Umrah journey.
            </p>
            <p className="mt-5 text-sm text-ivory/60">
              Follow our journey on social media.
            </p>
          </div>
          <div>
            <h2 className="font-heading text-sm font-semibold uppercase tracking-[0.16em] text-champagne">
              Explore
            </h2>
            <ul className="mt-5 space-y-3">
              {footerLinks.map(([label, href]) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="text-sm text-ivory/65 hover:text-ivory"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-heading text-sm font-semibold uppercase tracking-[0.16em] text-champagne">
              Get in touch
            </h2>
            <ul className="mt-5 space-y-4 text-sm text-ivory/65">
              <li className="flex items-center gap-3">
                <Mail size={17} className="text-gold" />
                <a href="mailto:info@romfawz.com">romfawzglobal@gmail.com</a>
              </li>
              <li className="flex items-center gap-3">
                <Phone size={17} className="text-gold" />
                <a href="" target="_blank">
                  +234 808 066 2694
                </a>
              </li>
              <li className="flex items-center gap-3">
                <MapPin size={17} className="text-gold" />
                <span>Nigeria</span>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-12 border-t border-ivory/10 pt-6 text-xs text-ivory/70">
          © Romfawz Travels &amp; Tours. All rights reserved.
        </div>
      </Container>
    </footer>
  );
}
