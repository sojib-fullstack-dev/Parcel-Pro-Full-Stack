import { PackageSearch } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/dashboard/layout/empty-state";
import { PageHeader } from "@/components/dashboard/layout/page-header";
import { ParcelTable } from "@/components/dashboard/parcels/parcel-table";

export default function AdminParcelsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin"
        title="Manage parcels"
        description="Parcel records across every ParcelPro branch."
      />

      <Card className="bg-white">
        <CardContent>
          <ParcelTable
            parcels={[]}
            empty={
              <EmptyState
                icon={PackageSearch}
                title="No parcel records yet"
                description="Booked parcels and their movement across branches will appear here."
                className="border-0 bg-transparent py-12"
              />
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
