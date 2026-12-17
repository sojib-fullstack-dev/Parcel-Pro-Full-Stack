"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CreditCard,
  Eye,
  Loader2,
  Package,
  Search,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { DataTable } from "@/components/dashboard/layout/data-table";
import { EmptyState } from "@/components/dashboard/layout/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  cancelParcel,
  type CustomerParcel,
  type ParcelStatusFilter,
  fetchMyParcels,
  formatParcelDate,
  formatTaka,
  getParcelPaymentLabel,
  getParcelStatusBadgeClass,
  getParcelStatusLabel,
  initiateParcelPayment,
  isCancellable,
  matchesStatusFilter,
  PARCEL_STATUS_FILTERS,
} from "@/lib/parcels";

type SheetMode = "cancel" | null;

export function CustomerParcelTable() {
  const [parcels, setParcels] = useState<CustomerParcel[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<ParcelStatusFilter>("ALL");
  const [selected, setSelected] = useState<CustomerParcel | null>(null);
  const [sheetMode, setSheetMode] = useState<SheetMode>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [payingParcelId, setPayingParcelId] = useState<string | null>(null);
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

  const filteredParcels = useMemo(() => {
    const query = search.trim().toLowerCase();

    return parcels.filter((parcel) => {
      if (!matchesStatusFilter(parcel.status, statusFilter)) {
        return false;
      }

      if (!query) {
        return true;
      }

      const haystack = [
        parcel.trackingId,
        parcel.receiver.name,
        parcel.receiver.phone,
        parcel.sender.name,
        parcel.originBranch?.name,
        parcel.destinationBranch?.name,
        parcel.originDistrict,
        parcel.destinationDistrict,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [parcels, search, statusFilter]);

  const openCancel = (parcel: CustomerParcel) => {
    setSelected(parcel);
    setSheetMode("cancel");
  };

  const handlePay = async (parcel: CustomerParcel) => {
    if (parcel.status === "CANCELLED" || parcel.status === "RETURNED") {
      toast.info("This parcel is no longer active, so no payment is due.");
      return;
    }

    if (parcel.status === "DELIVERED") {
      toast.info("This parcel has already been delivered.");
      return;
    }

    if (parcel.paymentType === "COD") {
      toast.info(
        `Cash on Delivery: pay ${formatTaka(
          parcel.totalPayable
        )} when the parcel arrives.`
      );
      return;
    }

    if (
      parcel.paymentStatus === "PAID" ||
      parcel.paymentStatus === "REFUND_PENDING" ||
      parcel.paymentStatus === "REFUNDED"
    ) {
      toast.info("This parcel is already paid.");
      return;
    }

    setPayingParcelId(parcel._id);

    try {
      const payment = await initiateParcelPayment(parcel._id);
      window.location.assign(payment.gatewayUrl);
    } catch (paymentError) {
      toast.error(
        paymentError instanceof Error
          ? paymentError.message
          : "Could not start the payment. Please try again."
      );
      setPayingParcelId(null);
    }
  };

  const closeSheet = () => {
    setSheetMode(null);
    setSelected(null);
  };

  const handleCancel = async () => {
    if (!selected) {
      return;
    }

    setIsCancelling(true);

    try {
      await cancelParcel(selected._id);
      toast.success(`Parcel ${selected.trackingId} cancelled.`);
      closeSheet();
      reload();
    } catch (cancelError) {
      toast.error(
        cancelError instanceof Error
          ? cancelError.message
          : "Could not cancel this parcel."
      );
    } finally {
      setIsCancelling(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        Loading your parcels...
      </div>
    );
  }

  if (error) {
    return (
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
    );
  }

  if (parcels.length === 0) {
    return (
      <EmptyState
        icon={Package}
        title="No parcels yet"
        description="Your booked parcels and their tracking status will appear here."
        action={
          <Button
            size="sm"
            className="bg-teal-600 text-white hover:bg-teal-700"
            render={<Link href="/dashboard/customer/book" />}
          >
            Book your first parcel
          </Button>
        }
        className="border-0 bg-transparent py-12"
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search tracking ID, receiver or branch"
            aria-label="Search parcels"
            className="h-9 border-slate-200 bg-white pl-9 text-slate-900"
          />
        </div>

        <Select
          value={statusFilter}
          onValueChange={(value) =>
            setStatusFilter(value as ParcelStatusFilter)
          }
        >
          <SelectTrigger
            aria-label="Filter by status"
            className="h-9 w-full border-slate-200 bg-white sm:w-[180px]"
          >
            <SelectValue placeholder="All statuses">
              {PARCEL_STATUS_FILTERS.find(
                (option) => option.value === statusFilter
              )?.label ?? "All statuses"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {PARCEL_STATUS_FILTERS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <p className="text-xs text-slate-500">
        Showing {filteredParcels.length} of {parcels.length} parcels
      </p>

      <DataTable
        rows={filteredParcels}
        getRowKey={(parcel) => parcel._id}
        tableClassName="min-w-[1120px]"
        empty={
          <EmptyState
            icon={Search}
            title="No matching parcels"
            description="Try a different search term or status filter."
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-slate-200"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("ALL");
                }}
              >
                Clear filters
              </Button>
            }
            className="border-0 bg-transparent py-10"
          />
        }
        columns={[
          {
            header: "Tracking ID",
            cell: (parcel) => (
              <span className="font-mono text-xs font-semibold text-slate-900">
                {parcel.trackingId}
              </span>
            ),
          },
          {
            header: "Receiver",
            cell: (parcel) => (
              <div>
                <p className="text-sm font-medium text-slate-900">
                  {parcel.receiver.name}
                </p>
                <p className="text-xs text-slate-500">
                  {parcel.receiver.phone}
                </p>
              </div>
            ),
          },
          {
            header: "Branches",
            cell: (parcel) => (
              <div className="max-w-[220px]">
                <p className="text-sm text-slate-700">
                  {parcel.originBranch?.name ?? parcel.originDistrict}
                </p>
                <p className="text-xs text-slate-500">
                  → {parcel.destinationBranch?.name ?? parcel.destinationDistrict}
                </p>
              </div>
            ),
          },
          {
            header: "Amount",
            cell: (parcel) => (
              <span className="text-sm font-semibold text-slate-900">
                {formatTaka(parcel.totalPayable)}
              </span>
            ),
          },
          {
            header: "Status",
            cell: (parcel) => (
              <Badge
                variant="secondary"
                className={getParcelStatusBadgeClass(parcel.status)}
              >
                {getParcelStatusLabel(parcel.status)}
              </Badge>
            ),
          },
          {
            header: "Payment",
            cell: (parcel) => (
              <Badge
                variant="secondary"
                className={
                  parcel.paymentType === "PREPAID"
                    ? "bg-teal-50 text-teal-700 ring-1 ring-teal-100"
                    : "bg-slate-100 text-slate-700 ring-1 ring-slate-200"
                }
              >
                {getParcelPaymentLabel(parcel.paymentType)}
              </Badge>
            ),
          },
          {
            header: "Booking date",
            cell: (parcel) => (
              <span className="whitespace-nowrap text-sm text-slate-500">
                {formatParcelDate(parcel.createdAt)}
              </span>
            ),
          },
          {
            header: "Actions",
            cell: (parcel) => (
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 border-slate-200"
                  render={
                    <Link href={`/dashboard/customer/parcels/${parcel._id}`} />
                  }
                >
                  <Eye className="size-3.5" aria-hidden="true" />
                  View
                </Button>

                {parcel.paymentType === "PREPAID" &&
                  parcel.status === "PENDING_PAYMENT" &&
                  parcel.paymentStatus !== "PAID" &&
                  parcel.paymentStatus !== "REFUND_PENDING" &&
                  parcel.paymentStatus !== "REFUNDED" && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handlePay(parcel)}
                      disabled={payingParcelId === parcel._id}
                      className="gap-1.5 border-teal-200 text-teal-700 hover:bg-teal-50 hover:text-teal-800"
                    >
                      {payingParcelId === parcel._id ? (
                        <Loader2
                          className="size-3.5 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <CreditCard className="size-3.5" aria-hidden="true" />
                      )}
                      {payingParcelId === parcel._id
                        ? "Redirecting..."
                        : parcel.paymentStatus === "FAILED"
                          ? "Retry pay"
                          : "Pay"}
                    </Button>
                  )}

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={!isCancellable(parcel.status)}
                  title={
                    isCancellable(parcel.status)
                      ? "Cancel parcel"
                      : "Only booked parcels can be cancelled"
                  }
                  onClick={() => openCancel(parcel)}
                  className="gap-1.5 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                >
                  <XCircle className="size-3.5" aria-hidden="true" />
                  Cancel
                </Button>
              </div>
            ),
          },
        ]}
      />

      <Sheet
        open={sheetMode === "cancel"}
        onOpenChange={(open) => {
          if (!open) {
            closeSheet();
          }
        }}
      >
        <SheetContent>
          {selected && sheetMode === "cancel" && (
            <>
              <SheetHeader className="border-b border-slate-200">
                <SheetTitle className="text-slate-900">
                  Cancel this parcel?
                </SheetTitle>
                <SheetDescription>
                  Parcel {selected.trackingId} will be marked as cancelled.
                </SheetDescription>
              </SheetHeader>

              <div className="flex-1 space-y-3 p-4">
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  This action cannot be undone. You can book a new parcel at any
                  time.
                </div>
              </div>

              <SheetFooter className="border-t border-slate-200">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeSheet}
                  disabled={isCancelling}
                  className="border-slate-200"
                >
                  Keep parcel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => void handleCancel()}
                  disabled={isCancelling}
                  className="gap-1.5"
                >
                  {isCancelling && (
                    <Loader2
                      className="size-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  )}
                  {isCancelling ? "Cancelling..." : "Cancel parcel"}
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
