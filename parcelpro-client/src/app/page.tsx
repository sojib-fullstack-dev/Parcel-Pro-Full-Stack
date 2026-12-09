import { CtaSection } from "@/components/home/cta-section";
import { FeeCalculatorSection } from "@/components/home/fee-calculator-section";
import { HeroSection } from "@/components/home/hero-section";
import { HowItWorksSection } from "@/components/home/how-it-works-section";
import { ServicesSection } from "@/components/home/services-section";
import { StatsSection } from "@/components/home/stats-section";
import { WhyChooseSection } from "@/components/home/why-choose-section";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <StatsSection />
        <ServicesSection />
        <HowItWorksSection />
        <FeeCalculatorSection />
        <WhyChooseSection />
        <CtaSection />
      </main>
      <Footer />
    </div>
  );
}
