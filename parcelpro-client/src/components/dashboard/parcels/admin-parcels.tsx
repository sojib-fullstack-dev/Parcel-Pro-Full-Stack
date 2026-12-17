"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Loader2,
  PackageCheck,
  PackageSearch,
  RefreshCw,
  Search,
  Truck,
  XCircle,
} from "lucide-react";

import { EmptyState } from "@/components/dashboard/layout/empty-state";
import { StatCard } from "@/components/dashboard/layout/stat-card";
import {
  ParcelTable,
  type ParcelRecord,
} from "@/components/dashboard/parcels/parcel-table";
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
  type ParcelStatus,
  getParcelStatusLabel,
} from "@/lib/parcels";
import { type AdminParcel, fetchAdminParcels } from "@/lib/payments";

type StatusFilter = "ALL" | ParcelStatus;

const STATUS_OPTIONS: ParcelStatus[] = [
  "PENDING_PAYMENT",
  "BOOKED",
  "RECEIVED_AT_ORIGIN",
  "IN_TRANSIT",
  "AT_DESTINATION_BRANCH",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
  "RETURNED",
];

const IN_TRANSIT: ParcelStatus[] = [
  "RECEIVED_AT_ORIGIN",
  "IN_TRANSIT",
  "AT_DESTINATION_BRANCH",
  "OUT_FOR_DELIVERY",
];

export function AdminParcels() {
  const [parcels, setParcels] = useState<AdminParcel[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await fetchAdminParcels();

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
              : "Could not load parcels."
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

  const refresh = () => {
    setIsLoading(true);
    setError(null);
    setReloadToken((token) => token + 1);
  };

  const summary = useMemo(() => {
    let delivered = 0;
    let inTransit = 0;
    let cancelled = 0;

    for (const parcel of parcels) {
      if (parcel.status === "DELIVERED") {
        delivered += 1;
      } else if (IN_TRANSIT.includes(parcel.status)) {
        inTransit += 1;
      } else if (
        parcel.status === "CANCELLED" ||
        parcel.status === "RETURNED"
      ) {
        cancelled += 1;
      }
    }

    return { delivered, inTransit, cancelled };
  }, [parcels]);

  const records = useMemo<ParcelRecord[]>(() => {
    const query = search.trim().toLowerCase();

    return parcels
      .filter((parcel) => {
        if (statusFilter !== "ALL" && parcel.status !== statusFilter) {
          return false;
        }

        if (!query) {
          return true;
        }

        const haystack = [
          parcel.trackingId,
          parcel.customerName,
          parcel.customerEmail,
          parcel.senderName,
          parcel.receiverName,
          parcel.originDistrict,
          parcel.destinationDistrict,
          parcel.originBranchName,
          parcel.destinationBranchName,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return haystack.includes(query);
      })
      .map((parcel) => ({
        id: parcel.id,
        trackingId: parcel.trackingId,
        customerLabel: parcel.customerName || "—",
        customerEmail: parcel.customerEmail,
        route: `${parcel.originDistrict} → ${parcel.destinationDistrict}`,
        branchLabel:
          [parcel.originBranchName, parcel.destinationBranchName]
            .filter(Boolean)
            .join(" → ") || null,
        status: parcel.status,
        paymentType: parcel.paymentType,
        paymentStatus: parcel.paymentStatus,
        amount: parcel.totalPayable,
        createdAt: parcel.createdAt ?? null,
        updatedAt: parcel.updatedAt ?? null,
      }));
  }, [parcels, search, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total parcels"
          value={isLoading ? "—" : parcels.length.toLocaleString("en-BD")}
          hint={isLoading ? "Loading..." : "Across every branch"}
          icon={PackageSearch}
          tone="teal"
        />
        <StatCard
          label="Delivered"
          value={isLoading ? "—" : summary.delivered.toLocaleString("en-BD")}
          hint={isLoading ? "Loading..." : "Completed deliveries"}
          icon={PackageCheck}
          tone="blue"
        />
        <StatCard
          label="In transit"
          value={isLoading ? "—" : summary.inTransit.toLocaleString("en-BD")}
          hint={isLoading ? "Loading..." : "Moving between branches"}
          icon={Truck}
          tone="amber"
        />
        <StatCard
          label="Cancelled"
          value={isLoading ? "—" : summary.cancelled.toLocaleString("en-BD")}
          hint={isLoading ? "Loading..." : "Cancelled or returned"}
          icon={XCircle}
          tone="rose"
        />
      </div>

      <Card className="bg-white">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-lg">Parcel records</CardTitle>
            <CardDescription>
              {isLoading
                ? "Loading parcels..."
                : `Showing ${records.length} of ${parcels.length} parcels`}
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
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search tracking ID, customer, district"
                aria-label="Search parcels"
                className="h-9 border-slate-200 bg-white pl-9 text-sm text-slate-900"
              />
            </div>

            <Select
              value={statusFilter}
              onValueChange={(value) =>
                setStatusFilter((value ?? "ALL") as StatusFilter)
              }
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
                {STATUS_OPTIONS.map((status) => (
                  <SelectItem key={status} value={status}>
                    {getParcelStatusLabel(status)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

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
            <ParcelTable
              parcels={records}
              empty={
                <EmptyState
                  icon={PackageSearch}
                  title={
                    parcels.length === 0
                      ? "No parcel records yet"
                      : "No matching parcels"
                  }
                  description={
                    parcels.length === 0
                      ? "Booked parcels and their movement across branches will appear here."
                      : "Try changing the search term or status filter."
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
