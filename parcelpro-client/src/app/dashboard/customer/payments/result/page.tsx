import Link from "next/link";
import { Ban, CheckCircle2, XCircle } from "lucide-react";

import { PageHeader } from "@/components/dashboard/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type PaymentResultStatus = "success" | "failed" | "cancelled";

const RESULT_CONTENT: Record<
  PaymentResultStatus,
  {
    title: string;
    description: string;
    icon: typeof CheckCircle2;
    iconClass: string;
    wrapperClass: string;
  }
> = {
  success: {
    title: "Payment successful",
    description:
      "Your payment has been verified. The parcel booking is now confirmed.",
    icon: CheckCircle2,
    iconClass: "text-teal-600",
    wrapperClass: "bg-teal-50 ring-teal-100",
  },
  failed: {
    title: "Payment failed",
    description:
      "The payment was not completed. You can try again from My parcels.",
    icon: XCircle,
    iconClass: "text-rose-600",
    wrapperClass: "bg-rose-50 ring-rose-100",
  },
  cancelled: {
    title: "Payment cancelled",
    description:
      "You cancelled the payment. The parcel is still waiting for payment.",
    icon: Ban,
    iconClass: "text-amber-600",
    wrapperClass: "bg-amber-50 ring-amber-100",
  },
};

export default async function PaymentResultPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    tran_id?: string;
    parcel?: string;
    tracking?: string;
  }>;
}) {
  const params = await searchParams;
  const status: PaymentResultStatus =
    params.status === "success"
      ? "success"
      : params.status === "cancelled"
        ? "cancelled"
        : "failed";
  const content = RESULT_CONTENT[status];
  const Icon = content.icon;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customer"
        title="Payment result"
        description="The latest status of your SSLCommerz payment."
      />

      <Card className="mx-auto max-w-xl bg-white">
        <CardContent className="flex flex-col items-center py-10 text-center">
          <span
            className={`flex size-14 items-center justify-center rounded-full ring-1 ${content.wrapperClass}`}
          >
            <Icon
              className={`size-7 ${content.iconClass}`}
              aria-hidden="true"
            />
          </span>

          <h2 className="mt-4 text-xl font-semibold text-slate-900">
            {content.title}
          </h2>
          <p className="mt-2 max-w-sm text-sm text-slate-600">
            {content.description}
          </p>

          {(params.tracking || params.tran_id) && (
            <div className="mt-5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm">
              {params.tracking && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-500">Tracking ID</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {params.tracking}
                  </span>
                </div>
              )}
              {params.tran_id && (
                <div className="mt-2 flex items-center justify-between gap-3">
                  <span className="text-slate-500">Transaction</span>
                  <span className="truncate font-mono text-xs text-slate-700">
                    {params.tran_id}
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="mt-6 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
            {params.parcel ? (
              <Button
                className="bg-teal-600 text-white hover:bg-teal-700"
                render={
                  <Link
                    href={`/dashboard/customer/parcels/${params.parcel}`}
                  />
                }
              >
                View parcel
              </Button>
            ) : null}

            <Button
              variant="outline"
              className="border-slate-200"
              render={<Link href="/dashboard/customer/parcels" />}
            >
              Back to my parcels
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
