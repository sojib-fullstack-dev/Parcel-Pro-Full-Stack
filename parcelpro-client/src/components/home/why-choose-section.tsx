import {
  Building,
  Lock,
  MapPin,
  Route,
  ShieldCheck,
  Wallet,
  Clock,
} from "lucide-react";

import { SectionHeader } from "@/components/shared/section-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  FEATURED_BRANCHES,
  WHY_CHOOSE_FEATURES,
} from "@/data/homepage-data";
import type { WhyChooseItem } from "@/types/home";

import { FadeIn, StaggerGroup, StaggerItem } from "./home-motion";

const FEATURE_ICONS: Record<WhyChooseItem["iconName"], typeof ShieldCheck> = {
  "shield-check": ShieldCheck,
  route: Route,
  wallet: Wallet,
  clock: Clock,
  building: Building,
  lock: Lock,
};

const FEATURE_COLORS = [
  "bg-[#EAF1FF] text-[#2453B5] ring-[#C9D9FF]",
  "bg-[#FFF2D6] text-[#9A6200] ring-[#F6D99A]",
  "bg-[#E9F7F1] text-[#19724F] ring-[#B8E8D2]",
  "bg-[#FFF0EC] text-[#C94F39] ring-[#FFC9BB]",
  "bg-[#EAF1FF] text-[#2876D2] ring-[#C9D9FF]",
  "bg-[#F1ECFF] text-[#7252B5] ring-[#D8CCFF]",
];

export function WhyChooseSection() {
  return (
    <section
      id="why-parcelpro"
      className="scroll-mt-20 border-t border-[#DCE7FA] bg-[#F7F9FD] py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <SectionHeader
            eyebrow="Why Choose ParcelPro"
            title="Built for accountability, clarity, and scale"
            description="Unlike informal courier spreadsheets, ParcelPro enforces structured verification at every handoff—protecting both customers and merchants."
          />
        </FadeIn>

        <StaggerGroup className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {WHY_CHOOSE_FEATURES.map((feature, index) => {
            const Icon = FEATURE_ICONS[feature.iconName];

            return (
              <StaggerItem key={feature.id} className="h-full">
                <Card className="h-full border-slate-200/90 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#9AB8FF] hover:shadow-md">
                  <CardContent className="p-6">
                    <div
                      className={`flex size-11 items-center justify-center rounded-xl ring-1 ${FEATURE_COLORS[index]}`}
                    >
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 text-base font-bold text-slate-900">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              </StaggerItem>
            );
          })}
        </StaggerGroup>

        {/* Active Branch Network Highlight */}
        <FadeIn className="mt-16">
          <div
            id="branches"
            className="scroll-mt-24 rounded-3xl border border-[#C9D9FF] bg-[#EAF1FF] p-6 shadow-sm sm:p-8 lg:p-10"
          >
          <div className="flex flex-col justify-between gap-4 border-b border-[#C9D9FF] pb-6 md:flex-row md:items-end">
            <div>
              <Badge
                variant="secondary"
                className="border border-[#B8E8D2] bg-[#E9F7F1] text-[#19724F]"
              >
                Branch Network
              </Badge>
              <h3 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">
                Strategic hubs across key districts
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Drop off and receive parcels through dedicated ParcelPro
                branches with verified operator custody.
              </p>
            </div>
            <p className="text-xs font-medium text-slate-500">
              Sample regional hubs &bull; Full directory syncs via Branches API
            </p>
          </div>

          <StaggerGroup className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURED_BRANCHES.map((branch) => (
              <StaggerItem key={branch.code} className="h-full">
                <div className="h-full rounded-2xl border border-white bg-white/80 p-4 transition-colors hover:border-[#9AB8FF] hover:bg-white">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2453B5]">
                      <MapPin className="size-3.5" aria-hidden="true" />
                      {branch.district}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-slate-500">
                      {branch.code}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-bold text-slate-900">
                    {branch.hubName}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">{branch.area}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerGroup>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}

