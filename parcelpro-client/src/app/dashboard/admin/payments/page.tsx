import { PageHeader } from "@/components/dashboard/layout/page-header";
import { AdminPayments } from "@/components/dashboard/payments/admin-payments";

export default function AdminPaymentsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin"
        title="Payments"
        description="Online payments, payment outcomes and Cash on Delivery reconciliation across the business."
      />

      <AdminPayments />
    </div>
  );
}
