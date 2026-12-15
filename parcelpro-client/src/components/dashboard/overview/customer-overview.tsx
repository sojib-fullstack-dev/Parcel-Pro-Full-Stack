"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CreditCard,
  Loader2,
  Package,
  PackageCheck,
  PackagePlus,
  Truck,
  XCircle,
} from "lucide-react";

import { EmptyState } from "@/components/dashboard/layout/empty-state";
import { StatCard } from "@/components/dashboard/layout/stat-card";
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
import { formatRole } from "@/lib/auth/roles";
import {
  type CustomerParcel,
  fetchMyParcels,
  formatParcelDate,
  formatTaka,
  getParcelStatusBadgeClass,
  getParcelStatusLabel,
  matchesStatusFilter,
} from "@/lib/parcels";

interface CustomerOverviewProps {
  user: {
    name: string;
    email: string;
    role?: string | null;
    image?: string | null;
  };
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function displayCount(value: number, isLoading: boolean): string {
  return isLoading ? "—" : value.toLocaleString("en-GB");
}

function countHint(
  value: number,
  isLoading: boolean,
  emptyHint: string,
  normalHint: string
): string {
  if (isLoading) {
    return "Loading...";
  }

  return value === 0 ? emptyHint : normalHint;
}

export function CustomerOverview({ user }: CustomerOverviewProps) {
  const [parcels, setParcels] = useState<CustomerParcel[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await fetchMyParcels();

        if (!cancelled) {
          setParcels(data);
          setError(null);
        }
      } catch (loadError) {
        if (!cancelled) {
          setParcels([]);
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load your parcels."
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  const reload = () => {
    setIsLoading(true);
    setError(null);
    setReloadToken((token) => token + 1);
  };

  const stats = useMemo(() => {
    return {
      total: parcels.length,
      booked: parcels.filter((parcel) =>
        matchesStatusFilter(parcel.status, "BOOKED")
      ).length,
      inTransit: parcels.filter((parcel) =>
        matchesStatusFilter(parcel.status, "IN_TRANSIT")
      ).length,
      delivered: parcels.filter((parcel) => parcel.status === "DELIVERED")
        .length,
      cancelled: parcels.filter((parcel) => parcel.status === "CANCELLED")
        .length,
    };
  }, [parcels]);

  const recentParcels = parcels.slice(0, 5);
  const initials = getInitials(user.name);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Total parcels"
          value={displayCount(stats.total, isLoading)}
          hint={countHint(
            stats.total,
            isLoading,
            "No parcels booked yet",
            "All parcels in your account"
          )}
          icon={Package}
          tone="teal"
        />
        <StatCard
          label="Booked"
          value={displayCount(stats.booked, isLoading)}
          hint={countHint(
            stats.booked,
            isLoading,
            "No booked parcels",
            "Ready to drop off"
          )}
          icon={PackagePlus}
          tone="amber"
        />
        <StatCard
          label="In transit"
          value={displayCount(stats.inTransit, isLoading)}
          hint={countHint(
            stats.inTransit,
            isLoading,
            "Nothing on the way",
            "On the way to destination"
          )}
          icon={Truck}
          tone="blue"
        />
        <StatCard
          label="Delivered"
          value={displayCount(stats.delivered, isLoading)}
          hint={countHint(
            stats.delivered,
            isLoading,
            "No completed deliveries",
            "Completed deliveries"
          )}
          icon={PackageCheck}
          tone="slate"
        />
        <StatCard
          label="Cancelled"
          value={displayCount(stats.cancelled, isLoading)}
          hint={countHint(
            stats.cancelled,
            isLoading,
            "No cancellations",
            "Cancelled parcels"
          )}
          icon={XCircle}
          tone="rose"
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
            {isLoading && (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
                <Loader2
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
                Loading your parcels...
              </div>
            )}

            {!isLoading && error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
              >
                <p>{error}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={reload}
                  className="mt-3 border-rose-200 bg-white text-rose-700 hover:bg-rose-100"
                >
                  Try again
                </Button>
              </div>
            )}

            {!isLoading && !error && recentParcels.length === 0 && (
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
            )}

            {!isLoading && !error && recentParcels.length > 0 && (
              <ul className="divide-y divide-slate-100">
                {recentParcels.map((parcel) => (
                  <li
                    key={parcel._id}
                    className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-slate-900">
                        {parcel.trackingId}
                      </p>
                      <p className="mt-0.5 truncate text-sm text-slate-700">
                        {parcel.receiver.name} ·{" "}
                        {parcel.originBranch?.name ?? parcel.originDistrict} →{" "}
                        {parcel.destinationBranch?.name ??
                          parcel.destinationDistrict}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {formatParcelDate(parcel.createdAt)} ·{" "}
                        {parcel.paymentType === "PREPAID" ? "Prepaid" : "COD"}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 sm:justify-end">
                      <span className="text-sm font-semibold text-slate-900">
                        {formatTaka(parcel.totalPayable)}
                      </span>
                      <Badge
                        variant="secondary"
                        className={getParcelStatusBadgeClass(parcel.status)}
                      >
                        {getParcelStatusLabel(parcel.status)}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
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
                href="/dashboard/customer/parcels"
                className="group flex items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
              >
                <Package className="size-4 text-slate-500" aria-hidden="true" />
                My parcels
                <ArrowRight
                  className="ml-auto size-4 text-slate-300 transition-transform group-hover:translate-x-0.5"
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
              <div className="mb-3 flex items-center gap-3">
                {user.image ? (
                  <span
                    role="img"
                    aria-label="Profile picture"
                    className="size-10 shrink-0 rounded-full bg-cover bg-center ring-1 ring-slate-200"
                    style={{ backgroundImage: `url("${user.image}")` }}
                  />
                ) : (
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-teal-600 text-xs font-semibold text-white">
                    {initials || "U"}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">
                    {user.name}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {user.email}
                  </p>
                </div>
              </div>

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
