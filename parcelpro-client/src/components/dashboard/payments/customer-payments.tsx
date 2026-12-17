"use client";

import { useEffect, useMemo, useState } from "react";
import { CreditCard, Loader2, RefreshCw } from "lucide-react";

import { EmptyState } from "@/components/dashboard/layout/empty-state";
import { StatCard } from "@/components/dashboard/layout/stat-card";
import {
  PaymentTable,
  type PaymentRecord,
} from "@/components/dashboard/payments/payment-table";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fetchMyPayments } from "@/lib/payments";

type StatusFilter =
  | "ALL"
  | "SUCCESS"
  | "PENDING"
  | "FAILED"
  | "CANCELLED"
  | "REFUND_PENDING"
  | "REFUNDED";

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All statuses" },
  { value: "SUCCESS", label: "Paid" },
  { value: "PENDING", label: "Pending" },
  { value: "FAILED", label: "Failed" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "REFUND_PENDING", label: "Refund pending" },
  { value: "REFUNDED", label: "Refunded" },
];

export function CustomerPayments() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [rawPayments, setRawPayments] = useState<
    Awaited<ReturnType<typeof fetchMyPayments>>
  >([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      try {
        const data = await fetchMyPayments();

        if (cancelled) {
          return;
        }

        setRawPayments(data);
        setPayments(
          data.map((payment) => ({
            id: payment.id,
            transactionId: payment.transactionId,
            trackingId: payment.trackingId,
            parcelId: payment.parcelId,
            type: payment.type,
            method: payment.method,
            amount: payment.amount,
            status: payment.status,
            date: payment.paidAt || payment.failedAt || payment.createdAt,
            failureReason: payment.failureReason ?? null,
          }))
        );
        setError(null);
      } catch (loadError) {
        if (cancelled) {
          return;
        }

        setRawPayments([]);
        setPayments([]);
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Could not load your payments."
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

  const summary = useMemo(() => {
    let paid = 0;
    let pending = 0;
    let failed = 0;

    for (const payment of rawPayments) {
      if (payment.status === "SUCCESS") {
        paid += payment.amount;
      } else if (
        payment.status === "PENDING" ||
        payment.status === "INITIATED" ||
        payment.status === "REFUND_PENDING"
      ) {
        pending += payment.amount;
      } else if (payment.status === "FAILED") {
        failed += 1;
      }
    }

    return { paid, pending, failed };
  }, [rawPayments]);

  const visiblePayments = useMemo(() => {
    if (statusFilter === "ALL") {
      return payments;
    }

    if (statusFilter === "PENDING") {
      return payments.filter(
        (payment) =>
          payment.status === "PENDING" || payment.status === "INITIATED"
      );
    }

    return payments.filter((payment) => payment.status === statusFilter);
  }, [payments, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total paid"
          value={`৳${summary.paid.toLocaleString("en-BD")}`}
          hint={`${rawPayments.filter((item) => item.status === "SUCCESS").length} successful payments`}
          icon={CreditCard}
          tone="teal"
        />
        <StatCard
          label="Pending amount"
          value={`৳${summary.pending.toLocaleString("en-BD")}`}
          hint="Payments waiting for confirmation"
          icon={CreditCard}
          tone="amber"
        />
        <StatCard
          label="Failed attempts"
          value={summary.failed.toLocaleString("en-BD")}
          hint="You can retry from My Parcels"
          icon={CreditCard}
          tone="slate"
        />
      </div>

      <Card className="bg-white">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-lg">Payment records</CardTitle>
            <CardDescription>
              {payments.length}{" "}
              {payments.length === 1 ? "payment attempt" : "payment attempts"}{" "}
              for your parcels
            </CardDescription>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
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
                <SelectValue placeholder="Filter status">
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
              className="gap-1.5 border-slate-200 text-slate-700"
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
              {error}
            </div>
          ) : (
            <PaymentTable
              payments={visiblePayments}
              parcelLinkBase="/dashboard/customer/parcels"
              empty={
                <EmptyState
                  icon={CreditCard}
                  title={
                    statusFilter === "ALL"
                      ? "No payments yet"
                      : "No matching payments"
                  }
                  description={
                    statusFilter === "ALL"
                      ? "Once you start a prepaid payment for a parcel, the transaction will appear here."
                      : "Try another payment status filter."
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
