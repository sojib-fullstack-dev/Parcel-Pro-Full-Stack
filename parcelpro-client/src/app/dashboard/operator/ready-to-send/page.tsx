import { Send } from "lucide-react";

import { OperatorParcelQueue } from "@/components/dashboard/operator/operator-parcel-queue";

export default function ReadyToSendPage() {
  return (
    <OperatorParcelQueue
      title="Ready to send"
      description="Parcels received at your branch and waiting for dispatch to their destination branch."
      direction="ready-to-send"
      emptyTitle="Nothing ready to send"
      emptyDescription="Parcels received at origin and waiting for dispatch will appear here."
      icon={Send}
    />
  );
}
