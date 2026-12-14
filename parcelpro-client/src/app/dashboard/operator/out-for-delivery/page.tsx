import { Truck } from "lucide-react";

import { ParcelQueuePage } from "@/components/dashboard/parcels/parcel-queue";

export default function OutForDeliveryPage() {
  return (
    <ParcelQueuePage
      title="Out for delivery"
      description="Parcels currently on a delivery route."
      emptyTitle="No parcels out for delivery"
      emptyDescription="Active delivery runs and their parcels will appear here."
      icon={Truck}
    />
  );
}
