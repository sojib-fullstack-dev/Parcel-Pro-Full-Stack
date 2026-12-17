import { PageHeader } from "@/components/dashboard/layout/page-header";
import { OperatorOverview } from "@/components/dashboard/operator/operator-overview";
import { requireRole } from "@/lib/auth/server";

export default async function OperatorDashboardPage() {
  const user = await requireRole("OPERATOR");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operator dashboard"
        title={`Welcome back, ${user.name}`}
        description="Branch-specific parcel operations at a glance."
      />

      {!user.branchId ? (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          Your account is not linked to a branch yet. Ask an administrator to
          assign one before processing parcels.
        </div>
      ) : (
        <OperatorOverview />
      )}
    </div>
  );
}
