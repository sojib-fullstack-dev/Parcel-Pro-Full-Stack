import { ClipboardList } from "lucide-react";

import { OperatorParcelQueue } from "@/components/dashboard/operator/operator-parcel-queue";

export default function OperatorParcelsPage() {
  return (
    <OperatorParcelQueue
      title="Parcel list"
      description="All parcels currently handled by your branch."
      direction="all"
      emptyTitle="No parcels at your branch"
      emptyDescription="Parcels assigned to your branch will appear in this list."
      icon={ClipboardList}
    />
  );
}
