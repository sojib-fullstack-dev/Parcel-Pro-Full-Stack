"use client";

import { useEffect, useState } from "react";
import {
  ClipboardList,
  Inbox,
  Loader2,
  PackageCheck,
  PackageX,
  RefreshCw,
  Search,
  Send,
  Truck,
  type LucideIcon,
} from "lucide-react";

import { EmptyState } from "@/components/dashboard/layout/empty-state";
import { PageHeader } from "@/components/dashboard/layout/page-header";
import { OperatorParcelTable } from "@/components/dashboard/operator/operator-parcel-table";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  type OperatorParcel,
  type OperatorQueueDirection,
  fetchOperatorParcels,
} from "@/lib/operator";
import {
  type ParcelStatus,
  getParcelStatusLabel,
} from "@/lib/parcels";

interface OperatorParcelQueueProps {
  title: string;
  description: string;
  direction: OperatorQueueDirection;
  emptyTitle: string;
  emptyDescription: string;
}

type StatusFilter = "ALL" | ParcelStatus;

const QUEUE_ICONS: Record<OperatorQueueDirection, LucideIcon> = {
  all: ClipboardList,
  incoming: Inbox,
  "ready-to-send": Send,
  "out-for-delivery": Truck,
  delivered: PackageCheck,
  "failed-delivery": PackageX,
};

const STATUS_OPTIONS: Record<OperatorQueueDirection, ParcelStatus[]> = {
  all: [
    "BOOKED",
    "RECEIVED_AT_ORIGIN",
    "IN_TRANSIT",
    "AT_DESTINATION_BRANCH",
    "OUT_FOR_DELIVERY",
    "DELIVERED",
    "CANCELLED",
    "RETURNED",
  ],
  incoming: ["BOOKED", "IN_TRANSIT"],
  "ready-to-send": ["RECEIVED_AT_ORIGIN"],
  "out-for-delivery": ["AT_DESTINATION_BRANCH", "OUT_FOR_DELIVERY"],
  delivered: ["DELIVERED"],
  "failed-delivery": ["AT_DESTINATION_BRANCH"],
};

export function OperatorParcelQueue({
  title,
  description,
  direction,
  emptyTitle,
  emptyDescription,
}: OperatorParcelQueueProps) {
  const Icon = QUEUE_ICONS[direction];
  const [parcels, setParcels] = useState<OperatorParcel[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  const statusOptions = STATUS_OPTIONS[direction];
  const showStatusFilter = statusOptions.length > 1;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);

    return () => {
      clearTimeout(timer);
    };
  }, [search]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await fetchOperatorParcels({
          direction,
          status: statusFilter,
          q: debouncedSearch,
        });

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
              : "Could not load parcels for your branch."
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
  }, [direction, statusFilter, debouncedSearch, reloadToken]);

  const refresh = () => {
    setIsLoading(true);
    setError(null);
    setReloadToken((token) => token + 1);
  };

  const hasFilters = Boolean(search.trim()) || statusFilter !== "ALL";

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Operator" title={title} description={description} />

      <Card className="bg-white">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-lg">Parcel queue</CardTitle>
            <CardDescription>
              {isLoading
                ? "Loading parcels..."
                : `${parcels.length} ${
                    parcels.length === 1 ? "parcel" : "parcels"
                  } in this queue`}
            </CardDescription>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setIsLoading(true);
                }}
                placeholder="Search tracking ID, sender, receiver"
                aria-label="Search parcels"
                className="h-9 border-slate-200 bg-white pl-9 text-sm text-slate-900"
              />
            </div>

            {showStatusFilter && (
              <Select
                value={statusFilter}
                onValueChange={(value) => {
                  setStatusFilter((value ?? "ALL") as StatusFilter);
                  setIsLoading(true);
                }}
              >
                <SelectTrigger
                  aria-label="Filter parcels by status"
                  className="h-9 w-full border-slate-200 bg-white text-sm text-slate-700 sm:w-52"
                >
                  <SelectValue placeholder="All statuses">
                    {statusFilter === "ALL"
                      ? "All statuses"
                      : getParcelStatusLabel(statusFilter)}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All statuses</SelectItem>
                  {statusOptions.map((status) => (
                    <SelectItem key={status} value={status}>
                      {getParcelStatusLabel(status)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={refresh}
              disabled={isLoading}
              className="h-9 gap-1.5 border-slate-200 text-slate-700"
            >
              <RefreshCw
                className={isLoading ? "size-4 animate-spin" : "size-4"}
                aria-hidden="true"
              />
              Refresh
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-sm text-slate-500">
              <Loader2
                className="mr-2 size-5 animate-spin text-teal-600"
                aria-hidden="true"
              />
              Loading parcels...
            </div>
          ) : error ? (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              <p>{error}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={refresh}
                className="mt-3 border-rose-200 bg-white text-rose-700 hover:bg-rose-100"
              >
                Try again
              </Button>
            </div>
          ) : (
            <OperatorParcelTable
              parcels={parcels}
              empty={
                <EmptyState
                  icon={Icon}
                  title={
                    parcels.length === 0 && hasFilters
                      ? "No matching parcels"
                      : emptyTitle
                  }
                  description={
                    parcels.length === 0 && hasFilters
                      ? "Try changing the search term or status filter."
                      : emptyDescription
                  }
                  className="border-0 bg-transparent py-12"
                />
              }
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
