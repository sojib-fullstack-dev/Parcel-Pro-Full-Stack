import Link from "next/link";
import { ArrowRight, Building2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FeeEstimator } from "@/components/dashboard/booking/fee-estimator";
import { PageHeader } from "@/components/dashboard/layout/page-header";

const BOOKING_STEPS = [
  {
    step: "1",
    title: "Estimate the fee",
    description:
      "Choose the origin, destination and parcel weight to see the rate.",
  },
  {
    step: "2",
    title: "Visit a branch",
    description:
      "Hand your parcel to branch staff, who will weigh it and confirm the charge.",
  },
  {
    step: "3",
    title: "Track from your dashboard",
    description:
      "Once recorded, the tracking ID and status updates appear in My Parcels.",
  },
];

export default function CustomerBookParcelPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customer"
        title="Book a parcel"
        description="Estimate your delivery charge before dropping the parcel at a ParcelPro branch."
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <FeeEstimator />

        <Card className="bg-white">
          <CardHeader>
            <CardTitle className="text-lg">How booking works</CardTitle>
            <CardDescription>
              Three steps from estimate to tracking.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <ol className="space-y-4">
              {BOOKING_STEPS.map((item) => (
                <li key={item.step} className="flex gap-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-semibold text-teal-700 ring-1 ring-teal-100">
                    {item.step}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                      {item.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <Button
              variant="outline"
              size="sm"
              className="w-full gap-1.5 border-slate-200"
              render={<Link href="/#branches" />}
            >
              <Building2 className="size-4" aria-hidden="true" />
              Find a branch
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
