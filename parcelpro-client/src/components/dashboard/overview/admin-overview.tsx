"use client";

import { useEffect, useState } from "react";
import {
  Banknote,
  Building2,
  CreditCard,
  Loader2,
  Package,
  PackageCheck,
  RefreshCw,
  Truck,
  UserCog,
  Users,
} from "lucide-react";

import { StatCard } from "@/components/dashboard/layout/stat-card";
import { Button } from "@/components/ui/button";
import { type AdminOverview as AdminOverviewData, fetchAdminOverview } from "@/lib/payments";

function formatTaka(amount: number): string {
  return `৳${amount.toLocaleString("en-BD")}`;
}

export function AdminOverview() {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadOverview() {
      try {
        const result = await fetchAdminOverview();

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
              : "Could not load dashboard statistics."
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadOverview();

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

  const hint = (value: string) => (isLoading ? "Loading..." : value);

  return (
    <div className="space-y-4">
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
          <Loader2 className="size-3.5 animate-spin text-teal-600" aria-hidden="true" />
          Loading live statistics from the database...
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Customers"
          value={countValue(data?.counts.customers)}
          hint={hint(
            (data?.counts.customers ?? 0) === 0
              ? "No customers yet"
              : "Registered in ParcelPro"
          )}
          icon={Users}
          tone="teal"
        />
        <StatCard
          label="Operators"
          value={countValue(data?.counts.operators)}
          hint={hint(
            (data?.counts.operators ?? 0) === 0
              ? "No operators yet"
              : "Staff accounts"
          )}
          icon={UserCog}
          tone="blue"
        />
        <StatCard
          label="Branches"
          value={countValue(data?.counts.branches)}
          hint={hint(
            data
              ? `${data.counts.activeBranches} active ${
                  data.counts.activeBranches === 1 ? "branch" : "branches"
                }`
              : "Unavailable right now"
          )}
          icon={Building2}
          tone="amber"
        />
        <StatCard
          label="Total parcels"
          value={countValue(data?.parcels.total)}
          hint={hint(
            data
              ? `${data.parcels.pendingPayment} awaiting payment · ${data.parcels.cancelled} cancelled`
              : "Unavailable right now"
          )}
          icon={Package}
          tone="slate"
        />
        <StatCard
          label="Delivered"
          value={countValue(data?.parcels.delivered)}
          hint={hint(
            data
              ? `${(data.deliverySuccessRate * 100).toFixed(1)}% success rate${
                  data.averageDeliveryHours !== null
                    ? ` · avg ${data.averageDeliveryHours}h`
                    : ""
                }`
              : "Unavailable right now"
          )}
          icon={PackageCheck}
          tone="teal"
        />
        <StatCard
          label="In transit"
          value={countValue(data?.parcels.inTransit)}
          hint={hint(
            data
              ? `${data.parcels.booked} booked and waiting at origin`
              : "Unavailable right now"
          )}
          icon={Truck}
          tone="blue"
        />
        <StatCard
          label="Collected revenue"
          value={
            isLoading || !data
              ? "—"
              : formatTaka(data.revenue.totalCollected)
          }
          hint={hint(
            data
              ? `Prepaid ${formatTaka(
                  data.revenue.prepaidCollected
                )} · COD ${formatTaka(data.revenue.codCollected)}`
              : "Unavailable right now"
          )}
          icon={CreditCard}
          tone="teal"
        />
        <StatCard
          label="COD outstanding"
          value={
            isLoading || !data ? "—" : formatTaka(data.codOutstanding)
          }
          hint={hint(
            data
              ? `Refund pending ${formatTaka(
                  data.payments.refundPendingAmount
                )} (${data.payments.refundPendingCount})`
              : "Unavailable right now"
          )}
          icon={Banknote}
          tone="amber"
        />
      </div>
    </div>
  );
}
