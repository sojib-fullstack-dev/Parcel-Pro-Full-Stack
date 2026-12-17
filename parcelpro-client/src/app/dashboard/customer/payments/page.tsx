import { CustomerPayments } from "@/components/dashboard/payments/customer-payments";
import { PageHeader } from "@/components/dashboard/layout/page-header";

export default function CustomerPaymentsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customer"
        title="Payment history"
        description="Delivery charges and payment records for your parcels."
      />

      <CustomerPayments />
    </div>
  );
}
