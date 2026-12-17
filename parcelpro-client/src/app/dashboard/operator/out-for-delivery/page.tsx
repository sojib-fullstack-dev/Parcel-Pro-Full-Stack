import { Truck } from "lucide-react";

import { OperatorParcelQueue } from "@/components/dashboard/operator/operator-parcel-queue";

export default function OutForDeliveryPage() {
  return (
    <OperatorParcelQueue
      title="Out for delivery"
      description="Parcels at your destination branch ready to go out, and parcels currently on a delivery run."
      direction="out-for-delivery"
      emptyTitle="No parcels for delivery"
      emptyDescription="Parcels that have arrived at your destination branch will appear here to start delivery."
      icon={Truck}
    />
  );
}
