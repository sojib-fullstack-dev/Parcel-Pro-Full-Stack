import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/dashboard/layout/page-header";
import { CustomerParcelDetails } from "@/components/dashboard/parcels/customer-parcel-details";
import { Button } from "@/components/ui/button";

export default async function CustomerParcelDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customer"
        title="Parcel details"
        description="Full information about this booking, sender, receiver and route."
        actions={
          <Button
            variant="outline"
            className="gap-2 border-slate-200 text-slate-700"
            render={<Link href="/dashboard/customer/parcels" />}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to my parcels
          </Button>
        }
      />

      <CustomerParcelDetails parcelId={id} />
    </div>
  );
}
