import { PageHeader } from "@/components/dashboard/layout/page-header";
import { AdminParcels } from "@/components/dashboard/parcels/admin-parcels";

export default function AdminParcelsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin"
        title="Manage parcels"
        description="Parcel records across every ParcelPro branch."
      />

      <AdminParcels />
    </div>
  );
}
