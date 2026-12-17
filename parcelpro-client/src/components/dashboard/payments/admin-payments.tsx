"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Banknote,
  CreditCard,
  Loader2,
  RefreshCw,
  Search,
  Undo2,
} from "lucide-react";

import { DataTable } from "@/components/dashboard/layout/data-table";
import { EmptyState } from "@/components/dashboard/layout/empty-state";
import { StatCard } from "@/components/dashboard/layout/stat-card";
import {
  PaymentTable,
  type PaymentRecord,
} from "@/components/dashboard/payments/payment-table";
import { Badge } from "@/components/ui/badge";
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
  type AdminPaymentsResponse,
  PAYMENT_STATUS_LABELS,
  fetchAdminPayments,
  formatPaymentDate,
} from "@/lib/payments";
import { getParcelPaymentStatusLabel } from "@/lib/parcels";

type StatusFilter =
  | "ALL"
  | "SUCCESS"
  | "PENDING"
  | "FAILED"
  | "CANCELLED"
  | "REFUND_PENDING"
  | "REFUNDED";

type TypeFilter = "ALL" | "PREPAID" | "COD" | "REFUND";

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All statuses" },
  { value: "SUCCESS", label: "Paid / Success" },
  { value: "PENDING", label: "Pending" },
  { value: "FAILED", label: "Failed" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "REFUND_PENDING", label: "Refund pending" },
  { value: "REFUNDED", label: "Refunded" },
];

const TYPE_FILTERS: { value: TypeFilter; label: string }[] = [
  { value: "ALL", label: "All payment types" },
  { value: "PREPAID", label: "Prepaid" },
  { value: "COD", label: "COD" },
  { value: "REFUND", label: "Refund" },
];

const PAYMENT_STATUS_BADGE: Record<string, string> = {
  UNPAID: "bg-slate-100 text-slate-600",
  PENDING: "bg-amber-50 text-amber-700",
  PAID: "bg-emerald-50 text-emerald-700",
  REFUND_PENDING: "bg-orange-50 text-orange-700",
  REFUNDED: "bg-sky-50 text-sky-700",
  FAILED: "bg-rose-50 text-rose-700",
};

function formatTaka(amount: number): string {
  return `৳${amount.toLocaleString("en-BD")}`;
}

export function AdminPayments() {
  const [data, setData] = useState<AdminPaymentsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function run() {
      try {
        const result = await fetchAdminPayments();

        if (cancelled) {
          return;
        }

        setData(result);
        setError(null);
      } catch (loadError) {
        if (cancelled) {
          return;
        }

        setData(null);
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Could not load payments."
        );
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void run();

    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  const refresh = () => {
    setIsLoading(true);
    setError(null);
    setReloadToken((token) => token + 1);
  };

  const payments = useMemo<PaymentRecord[]>(() => {
    if (!data) {
      return [];
    }

    return data.payments.map((payment) => ({
      id: payment.id,
      transactionId: payment.transactionId,
      trackingId: payment.trackingId,
      parcelId: payment.parcelId,
      customerLabel: payment.customerName || payment.customerEmail || payment.customerId,
      customerEmail: payment.customerEmail,
      type: payment.type,
      method: payment.method,
      amount: payment.amount,
      status: payment.status,
      date: payment.paidAt || payment.failedAt || payment.createdAt,
      failureReason: payment.failureReason,
    }));
  }, [data]);

  const visiblePayments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return payments.filter((payment) => {
      if (typeFilter !== "ALL" && payment.type !== typeFilter) {
        return false;
      }

      if (statusFilter === "PENDING") {
        if (payment.status !== "PENDING" && payment.status !== "INITIATED") {
          return false;
        }
      } else if (statusFilter !== "ALL" && payment.status !== statusFilter) {
        return false;
      }

      if (!query) {
        return true;
      }

      const haystack = [
        payment.transactionId,
        payment.trackingId,
        payment.customerLabel,
        payment.customerEmail,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [payments, search, statusFilter, typeFilter]);

  const summary = data?.summary;
  const valueOrDash = (value: number | undefined) =>
    isLoading || value === undefined ? "—" : value.toLocaleString("en-BD");
  const moneyOrDash = (value: number | undefined) =>
    isLoading || value === undefined ? "—" : formatTaka(value);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Prepaid collected"
          value={moneyOrDash(summary?.prepaidCollected)}
          hint={
            isLoading
              ? "Loading..."
              : `${summary?.onlineSuccessCount ?? 0} successful online payments`
          }
          icon={CreditCard}
          tone="teal"
        />
        <StatCard
          label="COD collected"
          value={moneyOrDash(summary?.codCollected)}
          hint={
            isLoading
              ? "Loading..."
              : `${summary?.codDeliveredParcelCount ?? 0} delivered COD parcels`
          }
          icon={Banknote}
          tone="blue"
        />
        <StatCard
          label="Pending / failed"
          value={valueOrDash(summary?.pendingCount)}
          hint={
            isLoading
              ? "Loading..."
              : `${formatTaka(summary?.pendingAmount ?? 0)} pending · ${
                  summary?.failedCount ?? 0
                } failed`
          }
          icon={RefreshCw}
          tone="amber"
        />
        <StatCard
          label="Refund pending"
          value={valueOrDash(summary?.refundPendingCount)}
          hint={
            isLoading
              ? "Loading..."
              : `${formatTaka(summary?.refundPendingAmount ?? 0)} waiting for refund`
          }
          icon={Undo2}
          tone="rose"
        />
      </div>

      <Card className="bg-white">
        <CardHeader className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <CardTitle className="text-lg">All payment transactions</CardTitle>
            <CardDescription>
              {isLoading
                ? "Loading payment records..."
                : `${payments.length} ${
                    payments.length === 1 ? "transaction" : "transactions"
                  } across online and cash payments`}
            </CardDescription>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative w-full sm:w-56">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search transaction, parcel, customer"
                aria-label="Search payments"
                className="h-9 border-slate-200 bg-white pl-9 text-sm text-slate-900"
              />
            </div>

            <Select
              value={typeFilter}
              onValueChange={(value) =>
                setTypeFilter((value ?? "ALL") as TypeFilter)
              }
            >
              <SelectTrigger
                aria-label="Filter payments by type"
                className="h-9 w-full border-slate-200 bg-white text-sm text-slate-700 sm:w-48"
              >
                <SelectValue placeholder="Payment type">
                  {TYPE_FILTERS.find((filter) => filter.value === typeFilter)
                    ?.label ?? "All payment types"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {TYPE_FILTERS.map((filter) => (
                  <SelectItem key={filter.value} value={filter.value}>
                    {filter.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={statusFilter}
              onValueChange={(value) =>
                setStatusFilter((value ?? "ALL") as StatusFilter)
              }
            >
              <SelectTrigger
                aria-label="Filter payments by status"
                className="h-9 w-full border-slate-200 bg-white text-sm text-slate-700 sm:w-44"
              >
                <SelectValue placeholder="Payment status">
                  {STATUS_FILTERS.find(
                    (filter) => filter.value === statusFilter
                  )?.label ?? "All statuses"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {STATUS_FILTERS.map((filter) => (
                  <SelectItem key={filter.value} value={filter.value}>
                    {filter.label}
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
              Loading payments...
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
            <>
              <p className="mb-3 text-xs text-slate-500">
                Showing {visiblePayments.length} of {payments.length} transactions
              </p>
              <PaymentTable
                payments={visiblePayments}
                showCustomer
                empty={
                  <EmptyState
                    icon={CreditCard}
                    title={
                      payments.length === 0
                        ? "No payments recorded yet"
                        : "No matching payments"
                    }
                    description={
                      payments.length === 0
                        ? "Payment transactions from parcel bookings and deliveries will appear here."
                        : "Try changing the search term or filters."
                    }
                    className="border-0 bg-transparent py-12"
                  />
                }
              />
            </>
          )}
        </CardContent>
      </Card>

      <Card className="bg-white">
        <CardHeader>
          <CardTitle className="text-lg">COD against delivered parcels</CardTitle>
          <CardDescription>
            {isLoading || !summary
              ? "Loading COD reconciliation..."
              : `${summary.codDeliveredParcelCount} delivered COD parcels · Expected ${formatTaka(
                  summary.codDeliveredExpected
                )} · Collected ${formatTaka(
                  summary.codDeliveredCollected
                )} · Outstanding ${formatTaka(summary.codDeliveredOutstanding)}`}
          </CardDescription>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-10 text-sm text-slate-500">
              <Loader2
                className="mr-2 size-5 animate-spin text-teal-600"
                aria-hidden="true"
              />
              Loading COD records...
            </div>
          ) : error ? (
            <p className="text-sm text-slate-500">
              COD reconciliation is unavailable until payments load.
            </p>
          ) : (
            <DataTable
              rows={data?.codDeliveredParcels ?? []}
              getRowKey={(parcel) => parcel.id}
              empty={
                <EmptyState
                  icon={Banknote}
                  title="No delivered COD parcels yet"
                  description="Once a Cash on Delivery parcel is delivered, its expected, collected and outstanding amount will appear here."
                  className="border-0 bg-transparent py-12"
                />
              }
              columns={[
                {
                  header: "Tracking ID",
                  cell: (parcel) => (
                    <Link
                      href={`/track/${parcel.trackingId}`}
                      className="font-mono text-xs font-semibold text-slate-900 underline-offset-2 hover:text-teal-700 hover:underline"
                    >
                      {parcel.trackingId}
                    </Link>
                  ),
                },
                {
                  header: "Customer",
                  cell: (parcel) => (
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">
                        {parcel.customerName || "—"}
                      </p>
                      {parcel.customerEmail && (
                        <p className="truncate text-xs text-slate-500">
                          {parcel.customerEmail}
                        </p>
                      )}
                    </div>
                  ),
                },
                {
                  header: "Parcel amount",
                  cell: (parcel) => (
                    <span className="text-sm font-semibold text-slate-900">
                      {formatTaka(parcel.totalPayable)}
                    </span>
                  ),
                },
                {
                  header: "Collected",
                  cell: (parcel) => (
                    <span className="text-sm font-semibold text-emerald-700">
                      {formatTaka(parcel.collectedAmount)}
                    </span>
                  ),
                },
                {
                  header: "Outstanding",
                  cell: (parcel) => (
                    <span
                      className={
                        parcel.totalPayable - parcel.collectedAmount > 0
                          ? "text-sm font-semibold text-rose-700"
                          : "text-sm font-semibold text-slate-500"
                      }
                    >
                      {formatTaka(
                        Math.max(0, parcel.totalPayable - parcel.collectedAmount)
                      )}
                    </span>
                  ),
                },
                {
                  header: "Payment status",
                  cell: (parcel) => (
                    <Badge
                      variant="secondary"
                      className={
                        PAYMENT_STATUS_BADGE[parcel.paymentStatus] ?? ""
                      }
                    >
                      {getParcelPaymentStatusLabel(parcel.paymentStatus)}
                    </Badge>
                  ),
                },
                {
                  header: "Last update",
                  cell: (parcel) => (
                    <span className="text-xs text-slate-500">
                      {formatPaymentDate(parcel.paidAt || parcel.deliveredAt)}
                    </span>
                  ),
                },
              ]}
            />
          )}
        </CardContent>
      </Card>

      <p className="text-xs text-slate-500">
        Payment statuses:{" "}
        {Object.values(PAYMENT_STATUS_LABELS).join(" · ")}. All figures are
        calculated from the database records.
      </p>
    </div>
  );
}
