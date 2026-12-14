import Link from "next/link";
import {
  ArrowRight,
  Inbox,
  PackageCheck,
  PackageX,
  Send,
  Truck,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/dashboard/layout/empty-state";
import { PageHeader } from "@/components/dashboard/layout/page-header";
import { StatCard } from "@/components/dashboard/layout/stat-card";
import { requireRole } from "@/lib/auth/server";

const QUEUE_LINKS = [
  {
    label: "Incoming parcels",
    description: "Parcels received at your branch",
    href: "/dashboard/operator/incoming",
    icon: Inbox,
  },
  {
    label: "Ready to send",
    description: "Parcels waiting for dispatch",
    href: "/dashboard/operator/ready-to-send",
    icon: Send,
  },
  {
    label: "Out for delivery",
    description: "Parcels on the delivery route",
    href: "/dashboard/operator/out-for-delivery",
    icon: Truck,
  },
  {
    label: "Delivered",
    description: "Completed deliveries",
    href: "/dashboard/operator/delivered",
    icon: PackageCheck,
  },
];

export default async function OperatorDashboardPage() {
  const user = await requireRole("OPERATOR");
  const branchId = user.branchId;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operator dashboard"
        title={`Welcome back, ${user.name}`}
        description="Branch-specific parcel operations at a glance."
        actions={
          <Badge
            variant="secondary"
            className="h-6 bg-slate-100 text-slate-700"
          >
            {branchId ? `Branch ${branchId}` : "No branch assigned"}
          </Badge>
        }
      />

      {!branchId && (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          Your account is not linked to a branch yet. Ask an administrator to
          assign one before processing parcels.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Incoming"
          value="0"
          hint="No parcels received"
          icon={Inbox}
          tone="blue"
        />
        <StatCard
          label="Ready to send"
          value="0"
          hint="Nothing waiting for dispatch"
          icon={Send}
          tone="teal"
        />
        <StatCard
          label="Out for delivery"
          value="0"
          hint="No active delivery routes"
          icon={Truck}
          tone="amber"
        />
        <StatCard
          label="Delivered"
          value="0"
          hint="No completed deliveries"
          icon={PackageCheck}
          tone="slate"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="bg-white lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Branch parcel activity</CardTitle>
            <CardDescription>
              Recent parcel movements recorded at your branch.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <EmptyState
              icon={Truck}
              title="No parcel activity yet"
              description="Incoming, dispatch and delivery updates for your branch will appear here."
              className="border-0 bg-transparent py-8"
            />
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardHeader>
            <CardTitle className="text-lg">Queue shortcuts</CardTitle>
            <CardDescription>Jump to a branch work queue.</CardDescription>
          </CardHeader>

          <CardContent className="space-y-1">
            {QUEUE_LINKS.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex items-center gap-3 rounded-lg px-2.5 py-2.5 transition-colors hover:bg-slate-100"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition-colors group-hover:bg-teal-50 group-hover:text-teal-600">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-slate-800">
                      {item.label}
                    </span>
                    <span className="block truncate text-xs text-slate-500">
                      {item.description}
                    </span>
                  </span>
                  <ArrowRight
                    className="ml-auto size-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-600"
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </CardContent>
        </Card>
      </div>

      <Card className="bg-white">
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <PackageX className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Failed deliveries
              </p>
              <p className="text-xs text-slate-500">
                Review parcels that could not be delivered and need follow-up.
              </p>
            </div>
          </div>

          <Link
            href="/dashboard/operator/failed-delivery"
            className="text-sm font-semibold text-teal-700 hover:text-teal-800"
          >
            Open failed delivery queue
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
