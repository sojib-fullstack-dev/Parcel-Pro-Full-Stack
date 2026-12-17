import { Inbox } from "lucide-react";

import { OperatorParcelQueue } from "@/components/dashboard/operator/operator-parcel-queue";

export default function IncomingParcelsPage() {
  return (
    <OperatorParcelQueue
      title="Incoming parcels"
      description="Booked parcels waiting to be received at your origin branch, plus parcels arriving from other branches."
      direction="incoming"
      emptyTitle="No incoming parcels"
      emptyDescription="Newly booked parcels at your origin branch and inbound parcels will appear here."
      icon={Inbox}
    />
  );
}
