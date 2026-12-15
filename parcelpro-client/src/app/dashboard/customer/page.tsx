import Link from "next/link";
import { PackagePlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/layout/page-header";
import { CustomerOverview } from "@/components/dashboard/overview/customer-overview";
import { requireRole } from "@/lib/auth/server";

export default async function CustomerDashboardPage() {
  const user = await requireRole("CUSTOMER");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customer dashboard"
        title={`Welcome back, ${user.name}`}
        description="Book, track and manage your parcels from one place."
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

      <CustomerOverview
        user={{
          name: user.name,
          email: user.email,
          role: user.role,
          image: user.image,
        }}
      />
    </div>
  );
}
