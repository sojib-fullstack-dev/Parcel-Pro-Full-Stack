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

const FEATURE_ICONS: Record<WhyChooseItem["iconName"], typeof ShieldCheck> = {
  "shield-check": ShieldCheck,
  route: Route,
  wallet: Wallet,
  clock: Clock,
  building: Building,
  lock: Lock,
};

export function WhyChooseSection() {
  return (
    <section
      id="why-parcelpro"
      className="scroll-mt-20 border-t border-slate-200/80 bg-slate-50/70 py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Why Choose ParcelPro"
          title="Built for accountability, clarity, and scale"
          description="Unlike informal courier spreadsheets, ParcelPro enforces structured verification at every handoff—protecting both customers and merchants."
        />

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {WHY_CHOOSE_FEATURES.map((feature) => {
            const Icon = FEATURE_ICONS[feature.iconName];

            return (
              <Card
                key={feature.id}
                className="border-slate-200/90 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md"
              >
                <CardContent className="p-6">
                  <div className="flex size-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-100">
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
            );
          })}
        </div>

        {/* Active Branch Network Highlight */}
        <div
          id="branches"
          className="scroll-mt-24 mt-16 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8 lg:p-10"
        >
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-6 md:flex-row md:items-end">
            <div>
              <Badge
                variant="secondary"
                className="border border-teal-200 bg-teal-50 text-teal-700"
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

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURED_BRANCHES.map((branch) => (
              <div
                key={branch.code}
                className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 transition-colors hover:border-teal-200 hover:bg-teal-50/30"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700">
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
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

