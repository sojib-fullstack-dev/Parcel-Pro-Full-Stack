import { ClipboardList } from "lucide-react";

import { ParcelQueuePage } from "@/components/dashboard/parcels/parcel-queue";

export default function OperatorParcelsPage() {
  return (
    <ParcelQueuePage
      title="Parcel list"
      description="All parcels currently handled by your branch."
      emptyTitle="No parcels at your branch"
      emptyDescription="Parcels recorded by branch staff will appear in this list."
      icon={ClipboardList}
    />
  );
}
