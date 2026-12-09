import { Banknote, Check, Truck, Zap } from "lucide-react";

import { SectionHeader } from "@/components/shared/section-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SERVICES } from "@/data/homepage-data";
import type { ServiceItem } from "@/types/home";
import { cn } from "cn";

const SERVICE_ICONS: Record<ServiceItem["iconName"], typeof Zap> = {
  zap: Zap,
  truck: Truck,
  banknote: Banknote,
};

export function ServicesSection() {
  return (
    <section
      id="services"
      className="scroll-mt-20 bg-white py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Our Services"
          title="Delivery solutions built for speed and certainty"
          description="Choose the fulfillment tier that fits your shipment—whether urgent intra-city dispatch, nationwide standard delivery, or verified Cash on Delivery."
        />

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {SERVICES.map((service) => {
            const Icon = SERVICE_ICONS[service.iconName];

            return (
              <Card
                key={service.id}
                className={cn(
                  "group relative flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl",
                  service.featured
                    ? "border-teal-300 bg-gradient-to-b from-teal-50/50 via-white to-white shadow-md shadow-teal-100/50"
                    : "border-slate-200/90 bg-white shadow-sm hover:border-slate-300"
                )}
              >
                <CardHeader className="space-y-4 p-6 pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={cn(
                        "flex size-12 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-105",
                        service.featured
                          ? "bg-teal-600 text-white shadow-sm shadow-teal-600/30"
                          : "bg-slate-100 text-slate-800 group-hover:bg-teal-50 group-hover:text-teal-700"
                      )}
                    >
                      <Icon className="size-6" aria-hidden="true" />
                    </div>
                    <Badge
                      variant={service.featured ? "default" : "secondary"}
                      className={cn(
                        "text-xs font-semibold",
                        service.featured
                          ? "bg-teal-600 text-white"
                          : "bg-slate-100 text-slate-700"
                      )}
                    >
                      {service.badge}
                    </Badge>
                  </div>

                  <div>
                    <CardTitle className="text-xl font-bold text-slate-900">
                      {service.title}
                    </CardTitle>
                    <p className="mt-1 text-xs font-semibold tracking-wide text-teal-700 uppercase">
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
                          className="mt-0.5 size-4 shrink-0 text-teal-600"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

