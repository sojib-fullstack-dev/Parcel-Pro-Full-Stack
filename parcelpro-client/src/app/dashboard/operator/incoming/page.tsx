import { Inbox } from "lucide-react";

import { ParcelQueuePage } from "@/components/dashboard/parcels/parcel-queue";

export default function IncomingParcelsPage() {
  return (
    <ParcelQueuePage
      title="Incoming parcels"
      description="Parcels received at your branch and waiting to be processed."
      emptyTitle="No incoming parcels"
      emptyDescription="Newly received parcels will be listed here for intake."
      icon={Inbox}
    />
  );
}
