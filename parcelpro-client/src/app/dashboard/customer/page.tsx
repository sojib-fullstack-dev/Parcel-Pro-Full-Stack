import Link from "next/link";
import {
  ArrowRight,
  CreditCard,
  Package,
  PackageCheck,
  PackagePlus,
  Truck,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/dashboard/layout/empty-state";
import { PageHeader } from "@/components/dashboard/layout/page-header";
import { StatCard } from "@/components/dashboard/layout/stat-card";
import { formatRole } from "@/lib/auth/roles";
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

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total parcels"
          value="0"
          hint="No parcels booked yet"
          icon={Package}
          tone="teal"
        />
        <StatCard
          label="In transit"
          value="0"
          hint="Nothing on the way"
          icon={Truck}
          tone="blue"
        />
        <StatCard
          label="Delivered"
          value="0"
          hint="No completed deliveries"
          icon={PackageCheck}
          tone="slate"
        />
        <StatCard
          label="Pending payments"
          value="৳0"
          hint="No dues outstanding"
          icon={CreditCard}
          tone="amber"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="bg-white lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Recent parcels</CardTitle>
            <CardDescription>
              Your latest bookings and their current status.
            </CardDescription>
            <CardAction>
              <Button
                variant="ghost"
                size="sm"
                className="text-teal-700 hover:bg-teal-50 hover:text-teal-800"
                render={<Link href="/dashboard/customer/parcels" />}
              >
                View all
              </Button>
            </CardAction>
          </CardHeader>

          <CardContent>
            <EmptyState
              icon={Package}
              title="No parcels yet"
              description="Once you book a parcel, its tracking status will appear here."
              action={
                <Button
                  size="sm"
                  className="gap-1.5 bg-teal-600 text-white hover:bg-teal-700"
                  render={<Link href="/dashboard/customer/book" />}
                >
                  <PackagePlus className="size-4" aria-hidden="true" />
                  Book your first parcel
                </Button>
              }
              className="border-0 bg-transparent py-8"
            />
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="bg-white">
            <CardHeader>
              <CardTitle className="text-lg">Quick actions</CardTitle>
              <CardDescription>Common tasks for your account.</CardDescription>
            </CardHeader>

            <CardContent className="space-y-1">
              <Link
                href="/dashboard/customer/book"
                className="group flex items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-teal-50 hover:text-teal-800"
              >
                <PackagePlus
                  className="size-4 text-teal-600"
                  aria-hidden="true"
                />
                Book a parcel
                <ArrowRight
                  className="ml-auto size-4 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-600"
                  aria-hidden="true"
                />
              </Link>

              <Link
                href="/#track-parcel"
                className="group flex items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
              >
                <Truck className="size-4 text-slate-500" aria-hidden="true" />
                Track a parcel
                <ArrowRight
                  className="ml-auto size-4 text-slate-300 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>

              <Link
                href="/dashboard/customer/payments"
                className="group flex items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
              >
                <CreditCard
                  className="size-4 text-slate-500"
                  aria-hidden="true"
                />
                Payment history
                <ArrowRight
                  className="ml-auto size-4 text-slate-300 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardHeader>
              <CardTitle className="text-lg">Your account</CardTitle>
            </CardHeader>

            <CardContent className="space-y-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Name</span>
                <span className="truncate font-medium text-slate-900">
                  {user.name}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Email</span>
                <span className="truncate text-slate-700">{user.email}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Role</span>
                <Badge
                  variant="secondary"
                  className="bg-teal-50 text-teal-700"
                >
                  {formatRole(user.role)}
                </Badge>
              </div>

              <Button
                variant="outline"
                size="sm"
                className="mt-2 w-full border-slate-200"
                render={<Link href="/dashboard/customer/profile" />}
              >
                Profile settings
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
