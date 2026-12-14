import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/dashboard/layout/empty-state";
import { PageHeader } from "@/components/dashboard/layout/page-header";
import { ParcelTable } from "@/components/dashboard/parcels/parcel-table";

interface ParcelQueuePageProps {
  title: string;
  description: string;
  emptyTitle: string;
  emptyDescription: string;
  icon: LucideIcon;
}

export function ParcelQueuePage({
  title,
  description,
  emptyTitle,
  emptyDescription,
  icon,
}: ParcelQueuePageProps) {
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Operator" title={title} description={description} />

      <Card className="bg-white">
        <CardContent>
          <ParcelTable
            parcels={[]}
            empty={
              <EmptyState
                icon={icon}
                title={emptyTitle}
                description={emptyDescription}
                className="border-0 bg-transparent py-12"
              />
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
