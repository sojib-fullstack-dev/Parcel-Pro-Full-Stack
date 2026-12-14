import { PackageCheck } from "lucide-react";

import { ParcelQueuePage } from "@/components/dashboard/parcels/parcel-queue";

export default function DeliveredParcelsPage() {
  return (
    <ParcelQueuePage
      title="Delivered"
      description="Parcels successfully handed over to recipients."
      emptyTitle="No delivered parcels"
      emptyDescription="Completed deliveries for your branch will be listed here."
      icon={PackageCheck}
    />
  );
}
