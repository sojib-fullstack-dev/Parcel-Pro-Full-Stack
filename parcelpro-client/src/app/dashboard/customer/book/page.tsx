import Link from "next/link";
import { ArrowRight, Building2 } from "lucide-react";

import {
  ParcelBookingForm,
  type BranchOption,
} from "@/components/dashboard/booking/parcel-booking-form";
import { PageHeader } from "@/components/dashboard/layout/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const BOOKING_STEPS = [
  {
    step: "1",
    title: "Enter parcel details",
    description:
      "Choose the route, add sender and receiver information, and enter the parcel weight.",
  },
  {
    step: "2",
    title: "Confirm and get a tracking ID",
    description:
      "The delivery charge is calculated automatically. A unique tracking ID is created when you book.",
  },
  {
    step: "3",
    title: "Drop at the origin branch",
    description:
      "Hand the parcel to branch staff and keep the tracking ID to follow its journey.",
  },
];

interface BranchResult {
  branches: BranchOption[];
  failed: boolean;
}

async function getActiveBranches(): Promise<BranchResult> {
  try {
    const response = await fetch(`${API_URL}/api/v1/branches/active`, {
      cache: "no-store",
    });

    if (!response.ok) {
      return { branches: [], failed: true };
    }

    const body = (await response.json()) as { data?: BranchOption[] };

    return {
      branches: Array.isArray(body.data) ? body.data : [],
      failed: false,
    };
  } catch {
    return { branches: [], failed: true };
  }
}

export default async function CustomerBookParcelPage() {
  const { branches, failed } = await getActiveBranches();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customer"
        title="Book a parcel"
        description="Book a delivery and get your tracking ID instantly."
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <ParcelBookingForm branches={branches} loadFailed={failed} />

        <Card className="bg-white">
          <CardHeader>
            <CardTitle className="text-lg">How booking works</CardTitle>
            <CardDescription>
              Three steps from booking to tracking.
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
