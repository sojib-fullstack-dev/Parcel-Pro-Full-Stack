import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/dashboard/layout/page-header";
import { OperatorParcelDetails } from "@/components/dashboard/operator/operator-parcel-details";
import { Button } from "@/components/ui/button";

export default async function OperatorParcelDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operator"
        title="Parcel details"
        description="Process this parcel and review its sender, receiver, route and tracking history."
        actions={
          <Button
            variant="outline"
            className="gap-2 border-slate-200 text-slate-700"
            render={<Link href="/dashboard/operator/parcels" />}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to parcel list
          </Button>
        }
      />

      <OperatorParcelDetails parcelId={id} />
    </div>
  );
}
