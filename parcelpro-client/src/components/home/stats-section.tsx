import { Building2, Clock, PackageCheck, Smile } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { PLATFORM_STATS } from "@/data/homepage-data";
import type { StatItem } from "@/types/home";

const STAT_ICONS: Record<StatItem["iconName"], typeof PackageCheck> = {
  "package-check": PackageCheck,
  "building-2": Building2,
  smile: Smile,
  clock: Clock,
};

export function StatsSection() {
  return (
    <section
      aria-label="Platform Statistics"
      className="relative z-10 -mt-10 pb-14 sm:-mt-12 sm:pb-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PLATFORM_STATS.map((stat) => {
            const Icon = STAT_ICONS[stat.iconName];

            return (
              <Card
                key={stat.id}
                className="border-slate-200/90 bg-white shadow-md shadow-slate-200/40 transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-lg"
              >
                <CardContent className="flex items-start gap-4 p-5 sm:p-6">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 ring-1 ring-teal-100">
                    <Icon className="size-6" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                      {stat.value}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-800">
                      {stat.label}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">{stat.helper}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

