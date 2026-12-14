import Link from "next/link";
import { Package, PackagePlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/dashboard/layout/empty-state";
import { PageHeader } from "@/components/dashboard/layout/page-header";
import { ParcelTable } from "@/components/dashboard/parcels/parcel-table";

export default function CustomerParcelsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customer"
        title="My parcels"
        description="Every parcel you book, with its latest tracking status."
        actions={
          <Button
            className="h-9 gap-2 bg-teal-600 text-white hover:bg-teal-700"
            render={<Link href="/dashboard/customer/book" />}
          >
            <PackagePlus className="size-4" aria-hidden="true" />
            Book a parcel
          </Button>
        }
      />

      <Card className="bg-white">
        <CardContent>
          <ParcelTable
            parcels={[]}
            empty={
              <EmptyState
                icon={Package}
                title="No parcels yet"
                description="Your booked parcels and their tracking status will appear here."
                action={
                  <Button
                    size="sm"
                    className="bg-teal-600 text-white hover:bg-teal-700"
                    render={<Link href="/dashboard/customer/book" />}
                  >
                    Book your first parcel
                  </Button>
                }
                className="border-0 bg-transparent py-12"
              />
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
