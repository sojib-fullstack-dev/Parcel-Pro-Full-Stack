import { PackageX } from "lucide-react";

import { ParcelQueuePage } from "@/components/dashboard/parcels/parcel-queue";

export default function FailedDeliveryPage() {
  return (
    <ParcelQueuePage
      title="Failed delivery"
      description="Parcels that could not be delivered and need follow-up."
      emptyTitle="No failed deliveries"
      emptyDescription="Unsuccessful delivery attempts will appear here for review."
      icon={PackageX}
    />
  );
}
