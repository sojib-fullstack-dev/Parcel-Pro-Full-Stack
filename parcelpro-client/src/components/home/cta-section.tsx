import { ArrowRight, Calculator, PackageCheck } from "lucide-react";

import { Button } from "@/components/ui/button";

import { FadeIn } from "./home-motion";

export function CtaSection() {
  return (
    <section id="cta" className="bg-[#FFF6E6] py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeIn y={28}>
          <div className="relative overflow-hidden rounded-3xl bg-[#E85B43] px-6 py-12 shadow-2xl shadow-[#C64532]/20 sm:px-12 sm:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full border-[3rem] border-white/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#FFD68A]/20 blur-3xl"
          />

          <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/15 px-3 py-1 text-xs font-semibold text-white">
                <PackageCheck className="size-3.5" aria-hidden="true" />
                Ready for modern courier operations
              </div>
              <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Ship smarter with ParcelPro today
              </h2>
              <p className="text-base leading-relaxed text-white/90">
                Calculate your delivery cost in seconds or explore our branch
                network designed for fast, reliable parcel delivery across
                Bangladesh.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                size="lg"
                className="h-12 gap-2 rounded-xl bg-[#FFD68A] px-6 text-sm font-semibold text-[#503500] shadow-lg shadow-[#9A6200]/20 hover:bg-[#FFE4AD]"
                render={<a href="#calculator" />}
              >
                <Calculator className="size-4" aria-hidden="true" />
                Calculate Delivery Fee
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="h-12 gap-2 rounded-xl border-white/50 bg-white/10 px-6 text-sm font-semibold text-white hover:bg-white/20 hover:text-white"
                render={<a href="#track-parcel" />}
              >
                Track a Parcel
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}

