import {
  CheckCircle2,
  ClipboardCheck,
  MapPin,
  PackageOpen,
} from "lucide-react";

import { SectionHeader } from "@/components/shared/section-header";
import { WORKFLOW_STEPS } from "@/data/homepage-data";
import type { WorkflowStep } from "@/types/home";

import { FadeIn, StaggerGroup, StaggerItem } from "./home-motion";

const STEP_ICONS: Record<WorkflowStep["iconName"], typeof ClipboardCheck> = {
  "clipboard-check": ClipboardCheck,
  "package-open": PackageOpen,
  "map-pin": MapPin,
  "check-circle-2": CheckCircle2,
};

const STEP_COLORS = [
  "bg-[#F26B4F] shadow-[#C64532]/20",
  "bg-[#2876D2] shadow-[#1746A2]/20",
  "bg-[#37A879] shadow-[#19724F]/20",
  "bg-[#E8A72E] shadow-[#9A6200]/20",
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-20 border-y border-[#DCE7FA] bg-[#F0F5FF] py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <SectionHeader
            eyebrow="How It Works"
            title="Four controlled steps from booking to doorstep"
            description="Every parcel follows a strict, operator-verified lifecycle so senders and receivers always know where a shipment stands."
          />
        </FadeIn>

        <StaggerGroup className="relative mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {/* Desktop connector line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-11 right-[12%] left-[12%] hidden h-0.5 bg-gradient-to-r from-teal-200 via-teal-400 to-emerald-200 lg:block"
          />

          {WORKFLOW_STEPS.map((item, index) => {
            const Icon = STEP_ICONS[item.iconName];

            return (
              <StaggerItem key={item.step} className="h-full">
                <div className="group relative flex h-full flex-col items-start rounded-2xl border border-[#DCE7FA] bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#9AB8FF] hover:shadow-lg">
                  <div className="mb-5 flex w-full items-center justify-between">
                    <div
                      className={`relative z-10 flex size-12 items-center justify-center rounded-xl text-white shadow-sm transition-transform duration-300 group-hover:scale-105 ${STEP_COLORS[index]}`}
                    >
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <span className="rounded-full bg-[#EAF1FF] px-2.5 py-1 text-xs font-bold text-[#2453B5]">
                      Step {item.step}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerGroup>
      </div>
    </section>
  );
}

