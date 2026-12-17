import { PackageX } from "lucide-react";

import { OperatorParcelQueue } from "@/components/dashboard/operator/operator-parcel-queue";

export default function FailedDeliveryPage() {
  return (
    <OperatorParcelQueue
      title="Failed delivery"
      description="Parcels that could not be delivered and are back at your destination branch for another attempt."
      direction="failed-delivery"
      emptyTitle="No failed deliveries"
      emptyDescription="Unsuccessful delivery attempts that need follow-up will appear here."
      icon={PackageX}
    />
  );
}
