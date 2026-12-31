import type { Metadata } from "next";
import { publicSiteUrl } from "@/lib/search-metadata";
import HeroExperience from "@/components/landing/HeroExperience";
import JourneyBridge from "@/components/landing/JourneyBridge";
import JourneyExperience from "@/components/landing/JourneyExperience";
import MasjidAlHaramExperience from "@/components/landing/MasjidAlHaramExperience";
import { TrustBar } from "@/components/landing/TrustBar";
import { AboutSection } from "@/components/landing/AboutSection";
import { ServicesSection } from "@/components/landing/ServicesSection";
import { PackagesSection } from "@/components/landing/PackagesSection";
import { HowItWorksSection } from "@/components/landing/HowItWorksSection";
import { JourneyCarouselSection } from "@/components/landing/JourneyCarouselSection";
import { FaqSection } from "@/components/landing/FaqSection";
import { RegisterInterestSection } from "@/components/landing/RegisterInterestSection";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";

export const metadata: Metadata = { alternates: { canonical: publicSiteUrl } };

export default function Home() {
  return <main>
    <HeroExperience />
    <JourneyBridge />
    <PackagesSection />
    <JourneyExperience />
    <MasjidAlHaramExperience />
    <TrustBar />
    <AboutSection />
    <ServicesSection />
    <HowItWorksSection />
    <JourneyCarouselSection />
    <FaqSection />
    <RegisterInterestSection />
    <WhatsAppButton />
  </main>;
}
import type { Metadata } from "next";
import { publicSiteUrl } from "@/lib/search-metadata";
