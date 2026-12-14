import { Send } from "lucide-react";

import { ParcelQueuePage } from "@/components/dashboard/parcels/parcel-queue";

export default function ReadyToSendPage() {
  return (
    <ParcelQueuePage
      title="Ready to send"
      description="Parcels packed and waiting for dispatch from your branch."
      emptyTitle="Nothing ready to send"
      emptyDescription="Parcels cleared for dispatch will appear here."
      icon={Send}
    />
  );
}
