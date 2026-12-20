import { Banknote, Check, Truck, Zap } from "lucide-react";

import { SectionHeader } from "@/components/shared/section-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SERVICES } from "@/data/homepage-data";
import type { ServiceItem } from "@/types/home";
import { cn } from "cn";

import { FadeIn, StaggerGroup, StaggerItem } from "./home-motion";

const SERVICE_ICONS: Record<ServiceItem["iconName"], typeof Zap> = {
  zap: Zap,
  truck: Truck,
  banknote: Banknote,
};

const SERVICE_COLORS = [
  {
    icon: "bg-[#F26B4F] text-white shadow-[#C64532]/20",
    badge: "border-[#FFC9BB] bg-[#FFF0EC] text-[#B63D2B]",
    check: "text-[#F26B4F]",
  },
  {
    icon: "bg-[#2876D2] text-white shadow-[#1746A2]/20",
    badge: "border-[#C9D9FF] bg-[#EAF1FF] text-[#2453B5]",
    check: "text-[#2876D2]",
  },
  {
    icon: "bg-[#37A879] text-white shadow-[#19724F]/20",
    badge: "border-[#B8E8D2] bg-[#E9F7F1] text-[#19724F]",
    check: "text-[#37A879]",
  },
];

export function ServicesSection() {
  return (
    <section
      id="services"
      className="scroll-mt-20 bg-white py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <SectionHeader
            eyebrow="Our Services"
            title="Delivery solutions built for speed and certainty"
            description="Choose the fulfillment tier that fits your shipment—whether urgent intra-city dispatch, nationwide standard delivery, or verified Cash on Delivery."
          />
        </FadeIn>

        <StaggerGroup className="mt-12 grid gap-6 md:grid-cols-3">
          {SERVICES.map((service, index) => {
            const Icon = SERVICE_ICONS[service.iconName];
            const colors = SERVICE_COLORS[index];

            return (
              <StaggerItem key={service.id} className="h-full">
                <Card
                  className={cn(
                    "group relative flex h-full flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl",
                    service.featured
                      ? "border-[#FFC9BB] bg-[#FFF9F6] shadow-md shadow-[#F26B4F]/10"
                      : "border-slate-200/90 bg-white shadow-sm hover:border-[#9AB8FF]"
                  )}
                >
                  <CardHeader className="space-y-4 p-6 pb-3">
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={cn(
                          "flex size-12 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-105",
                          colors.icon
                        )}
                      >
                        <Icon className="size-6" aria-hidden="true" />
                      </div>
                      <Badge
                        className={cn(
                          "border text-xs font-semibold",
                          colors.badge
                        )}
                      >
                        {service.badge}
                      </Badge>
                    </div>

                    <div>
                      <CardTitle className="text-xl font-bold text-slate-900">
                        {service.title}
                      </CardTitle>
                      <p className="mt-1 text-xs font-semibold tracking-wide text-[#2453B5] uppercase">
                        {service.turnaround}
                      </p>
                    </div>
                  </CardHeader>

                  <CardContent className="flex flex-1 flex-col justify-between gap-6 p-6 pt-2">
                    <p className="text-sm leading-relaxed text-slate-600">
                      {service.description}
                    </p>

                    <ul className="space-y-2.5 border-t border-slate-100 pt-4 text-sm text-slate-700">
                      {service.highlights.map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <Check
                            className={`mt-0.5 size-4 shrink-0 ${colors.check}`}
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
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

