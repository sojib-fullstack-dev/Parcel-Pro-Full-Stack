import { ArrowRight, Calculator, PackageCheck } from "lucide-react";

import { Button } from "@/components/ui/button";

export function CtaSection() {
  return (
    <section id="cta" className="bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-slate-900 px-6 py-12 shadow-2xl shadow-slate-900/15 sm:px-12 sm:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-teal-500/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-emerald-500/15 blur-3xl"
          />

          <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-500/30 bg-teal-500/10 px-3 py-1 text-xs font-semibold text-teal-300">
                <PackageCheck className="size-3.5" aria-hidden="true" />
                Ready for modern courier operations
              </div>
              <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Ship smarter with ParcelPro today
              </h2>
              <p className="text-base leading-relaxed text-slate-300">
                Calculate your delivery cost in seconds or explore our branch
                network designed for fast, reliable parcel delivery across
                Bangladesh.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                size="lg"
                className="h-12 gap-2 rounded-xl bg-teal-500 px-6 text-sm font-semibold text-slate-950 shadow-lg shadow-teal-500/20 hover:bg-teal-400"
                render={<a href="#calculator" />}
              >
                <Calculator className="size-4" aria-hidden="true" />
                Calculate Delivery Fee
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="h-12 gap-2 rounded-xl border-slate-700 bg-slate-800/60 px-6 text-sm font-semibold text-white hover:bg-slate-800 hover:text-white"
                render={<a href="#track-parcel" />}
              >
                Track a Parcel
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

