import {
  CheckCircle2,
  ClipboardCheck,
  MapPin,
  PackageOpen,
} from "lucide-react";

import { SectionHeader } from "@/components/shared/section-header";
import { WORKFLOW_STEPS } from "@/data/homepage-data";
import type { WorkflowStep } from "@/types/home";

const STEP_ICONS: Record<WorkflowStep["iconName"], typeof ClipboardCheck> = {
  "clipboard-check": ClipboardCheck,
  "package-open": PackageOpen,
  "map-pin": MapPin,
  "check-circle-2": CheckCircle2,
};

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-20 border-y border-slate-200/80 bg-slate-50/70 py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="How It Works"
          title="Four controlled steps from booking to doorstep"
          description="Every parcel follows a strict, operator-verified lifecycle so senders and receivers always know where a shipment stands."
        />

        <div className="relative mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {/* Desktop connector line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-11 right-[12%] left-[12%] hidden h-0.5 bg-gradient-to-r from-teal-200 via-teal-400 to-emerald-200 lg:block"
          />

          {WORKFLOW_STEPS.map((item) => {
            const Icon = STEP_ICONS[item.iconName];

            return (
              <div
                key={item.step}
                className="group relative flex flex-col items-start rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-teal-200 hover:shadow-lg"
              >
                <div className="mb-5 flex w-full items-center justify-between">
                  <div className="relative z-10 flex size-12 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm shadow-teal-600/25 transition-transform duration-300 group-hover:scale-105">
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <span className="font-mono text-xs font-bold tracking-widest text-slate-400">
                    STEP {item.step}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

