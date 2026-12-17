"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Building2,
  Inbox,
  Loader2,
  MapPin,
  PackageCheck,
  PackageX,
  RefreshCw,
  Send,
  Truck,
} from "lucide-react";

import { EmptyState } from "@/components/dashboard/layout/empty-state";
import { StatCard } from "@/components/dashboard/layout/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  type OperatorBranchSummary,
  fetchOperatorBranchSummary,
} from "@/lib/operator";
import {
  formatParcelDate,
  getParcelStatusBadgeClass,
  getParcelStatusLabel,
} from "@/lib/parcels";

const QUEUE_LINKS = [
  {
    label: "Incoming parcels",
    description: "Receive booked parcels and confirm arrivals",
    href: "/dashboard/operator/incoming",
    icon: Inbox,
  },
  {
    label: "Ready to send",
    description: "Parcels waiting for dispatch from your branch",
    href: "/dashboard/operator/ready-to-send",
    icon: Send,
  },
  {
    label: "Out for delivery",
    description: "Start delivery runs and complete deliveries",
    href: "/dashboard/operator/out-for-delivery",
    icon: Truck,
  },
  {
    label: "Delivered",
    description: "Completed deliveries at your branch",
    href: "/dashboard/operator/delivered",
    icon: PackageCheck,
  },
];

function formatActivityTime(value?: string | null): string {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Dhaka",
  });
}

export function OperatorOverview() {
  const [data, setData] = useState<OperatorBranchSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const result = await fetchOperatorBranchSummary();

        if (!cancelled) {
          setData(result);
          setError(null);
        }
      } catch (loadError) {
        if (!cancelled) {
          setData(null);
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load branch summary."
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

  const retry = () => {
    setIsLoading(true);
    setError(null);
    setReloadToken((token) => token + 1);
  };

  const countValue = (value: number | undefined): string =>
    isLoading || value === undefined ? "—" : value.toLocaleString("en-BD");

  const queues = data?.queues;
  const incomingTotal = queues
    ? queues.toReceive + queues.arriving
    : undefined;

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{error}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={retry}
            disabled={isLoading}
            className="w-fit gap-1.5 border-rose-200 bg-white text-rose-700 hover:bg-rose-100"
          >
            <RefreshCw
              className={isLoading ? "size-3.5 animate-spin" : "size-3.5"}
              aria-hidden="true"
            />
            Try again
          </Button>
        </div>
      )}

      {isLoading && (
        <p className="flex items-center gap-2 text-xs text-slate-500">
          <Loader2
            className="size-3.5 animate-spin text-teal-600"
            aria-hidden="true"
          />
          Loading your branch data...
        </p>
      )}

      {data && (
        <Card className="bg-white">
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 ring-1 ring-teal-100">
                <Building2 className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900">
                  {data.branch.name}
                </p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                  <span>{data.branch.branchCode}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3" aria-hidden="true" />
                    {data.branch.area}, {data.branch.district}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{data.branch.phone}</span>
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {data.branch.address}
                </p>
              </div>
            </div>
            <Badge
              variant="secondary"
              className={
                data.branch.isActive
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-rose-50 text-rose-700"
              }
            >
              {data.branch.isActive ? "Active branch" : "Inactive branch"}
            </Badge>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Incoming"
          value={countValue(incomingTotal)}
          hint={
            isLoading
              ? "Loading..."
              : queues
                ? `${queues.toReceive} to receive · ${queues.arriving} arriving`
                : "Unavailable right now"
          }
          icon={Inbox}
          tone="blue"
        />
        <StatCard
          label="Ready to send"
          value={countValue(queues?.readyToDispatch)}
          hint={
            isLoading
              ? "Loading..."
              : (queues?.readyToDispatch ?? 0) === 0
                ? "Nothing waiting for dispatch"
                : "Parcels waiting for dispatch"
          }
          icon={Send}
          tone="teal"
        />
        <StatCard
          label="Out for delivery"
          value={countValue(queues?.outForDelivery)}
          hint={
            isLoading
              ? "Loading..."
              : queues
                ? `${queues.atDestination} at destination branch`
                : "Unavailable right now"
          }
          icon={Truck}
          tone="amber"
        />
        <StatCard
          label="Delivered"
          value={countValue(queues?.delivered)}
          hint={
            isLoading
              ? "Loading..."
              : (queues?.failedDelivery ?? 0) > 0
                ? `${queues?.failedDelivery} failed ${
                    queues?.failedDelivery === 1 ? "attempt" : "attempts"
                  } need follow-up`
                : "Completed deliveries"
          }
          icon={PackageCheck}
          tone="slate"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="bg-white lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Activity className="size-4 text-teal-600" aria-hidden="true" />
              Branch parcel activity
            </CardTitle>
            <CardDescription>
              Latest parcel movements recorded at your branch.
            </CardDescription>
          </CardHeader>

          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8 text-sm text-slate-500">
                <Loader2
                  className="mr-2 size-4 animate-spin text-teal-600"
                  aria-hidden="true"
                />
                Loading activity...
              </div>
            ) : data && data.recentActivity.length > 0 ? (
              <ul className="divide-y divide-slate-100">
                {data.recentActivity.map((event) => (
                  <li
                    key={event.id}
                    className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {event.trackingId ? (
                          <Link
                            href={`/dashboard/operator/parcels/${event.parcelId}`}
                            className="font-mono text-xs font-semibold text-slate-900 underline-offset-2 hover:text-teal-700 hover:underline"
                          >
                            {event.trackingId}
                          </Link>
                        ) : (
                          <span className="font-mono text-xs font-semibold text-slate-700">
                            Parcel
                          </span>
                        )}
                        <Badge
                          variant="secondary"
                          className={getParcelStatusBadgeClass(event.status)}
                        >
                          {getParcelStatusLabel(event.status)}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm text-slate-700">
                        {event.message}
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="size-3" aria-hidden="true" />
                          {event.location}
                        </span>
                        <span>
                          {formatParcelDate(event.occurredAt)}
                          {" · "}
                          {formatActivityTime(event.occurredAt)}
                        </span>
                        {event.actorName && <span>By {event.actorName}</span>}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={Truck}
                title="No parcel activity yet"
                description="Incoming, dispatch and delivery updates for your branch will appear here."
                className="border-0 bg-transparent py-8"
              />
            )}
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
                {queues && queues.failedDelivery > 0
                  ? ` (${queues.failedDelivery})`
                  : ""}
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
