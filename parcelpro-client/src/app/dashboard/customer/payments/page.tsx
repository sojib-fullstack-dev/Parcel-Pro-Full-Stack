import { CreditCard } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/dashboard/layout/empty-state";
import { PageHeader } from "@/components/dashboard/layout/page-header";
import { PaymentTable } from "@/components/dashboard/payments/payment-table";

export default function CustomerPaymentsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customer"
        title="Payment history"
        description="Delivery charges and payment records for your parcels."
      />

      <Card className="bg-white">
        <CardContent>
          <PaymentTable
            payments={[]}
            empty={
              <EmptyState
                icon={CreditCard}
                title="No payments yet"
                description="Once a delivery charge is recorded, the transaction will appear here."
                className="border-0 bg-transparent py-12"
              />
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
