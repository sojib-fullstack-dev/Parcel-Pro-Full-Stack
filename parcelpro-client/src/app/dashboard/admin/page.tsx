import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Building2,
  CreditCard,
  PackageSearch,
  UserCog,
  Users,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AdminOverview } from "@/components/dashboard/overview/admin-overview";
import { EmptyState } from "@/components/dashboard/layout/empty-state";
import { PageHeader } from "@/components/dashboard/layout/page-header";
import { requireRole } from "@/lib/auth/server";

const ADMIN_SHORTCUTS = [
  {
    label: "Manage operators",
    description: "Create, reassign and deactivate operator accounts",
    href: "/dashboard/admin/operators",
    icon: UserCog,
  },
  {
    label: "Manage branches",
    description: "Review the ParcelPro branch network",
    href: "/dashboard/admin/branches",
    icon: Building2,
  },
  {
    label: "Manage users",
    description: "Ban users, change roles and revoke sessions",
    href: "/dashboard/admin/users",
    icon: Users,
  },
  {
    label: "Manage parcels",
    description: "Monitor parcel records across branches",
    href: "/dashboard/admin/parcels",
    icon: PackageSearch,
  },
  {
    label: "Payments",
    description: "Monitor online payments and COD reconciliation",
    href: "/dashboard/admin/payments",
    icon: CreditCard,
  },
];

export default async function AdminDashboardPage() {
  const user = await requireRole("ADMIN");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin dashboard"
        title={`Welcome back, ${user.name}`}
        description="Business overview across customers, operators, branches and parcel operations."
      />

      <AdminOverview />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="bg-white">
          <CardHeader>
            <CardTitle className="text-lg">Management shortcuts</CardTitle>
            <CardDescription>Jump to an admin workspace.</CardDescription>
          </CardHeader>

          <CardContent className="space-y-1">
            {ADMIN_SHORTCUTS.map((item) => {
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

        <Card className="bg-white lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Recent activity</CardTitle>
            <CardDescription>
              Parcel, delivery and payment events across the network.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <EmptyState
              icon={Activity}
              title="No activity recorded yet"
              description="Operational events will appear here as branches begin recording parcels and payments."
              className="border-0 bg-transparent py-10"
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
