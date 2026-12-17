import { PackageCheck } from "lucide-react";

import { OperatorParcelQueue } from "@/components/dashboard/operator/operator-parcel-queue";

export default function DeliveredParcelsPage() {
  return (
    <OperatorParcelQueue
      title="Delivered"
      description="Parcels successfully handed over to recipients at your branch."
      direction="delivered"
      emptyTitle="No delivered parcels"
      emptyDescription="Completed deliveries for your branch will be listed here."
      icon={PackageCheck}
    />
  );
}
