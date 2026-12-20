import { Building2, Clock, PackageCheck, Smile } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { PLATFORM_STATS } from "@/data/homepage-data";
import type { StatItem } from "@/types/home";

import { StaggerGroup, StaggerItem } from "./home-motion";

const STAT_ICONS: Record<StatItem["iconName"], typeof PackageCheck> = {
  "package-check": PackageCheck,
  "building-2": Building2,
  smile: Smile,
  clock: Clock,
};

const STAT_COLORS = [
  "bg-[#EAF1FF] text-[#2453B5] ring-[#C9D9FF]",
  "bg-[#FFF2D6] text-[#9A6200] ring-[#F6D99A]",
  "bg-[#E9F7F1] text-[#19724F] ring-[#B8E8D2]",
  "bg-[#FFF0EC] text-[#C94F39] ring-[#FFC9BB]",
];

export function StatsSection() {
  return (
    <section
      aria-label="Platform Statistics"
      className="relative z-10 -mt-10 pb-14 sm:-mt-12 sm:pb-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <StaggerGroup className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PLATFORM_STATS.map((stat, index) => {
            const Icon = STAT_ICONS[stat.iconName];

            return (
              <StaggerItem key={stat.id} className="h-full">
                <Card className="h-full border-slate-200/90 bg-white shadow-md shadow-slate-200/40 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#9AB8FF] hover:shadow-lg">
                  <CardContent className="flex items-start gap-4 p-5 sm:p-6">
                    <div
                      className={`flex size-12 shrink-0 items-center justify-center rounded-xl ring-1 ${STAT_COLORS[index]}`}
                    >
                      <Icon className="size-6" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                        {stat.value}
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-slate-800">
                        {stat.label}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {stat.helper}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </StaggerItem>
            );
          })}
        </StaggerGroup>
      </div>
    </section>
  );
}

