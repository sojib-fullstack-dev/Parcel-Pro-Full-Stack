import type { ReactNode } from "react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/dashboard/layout/data-table";
import {
  type ParcelPaymentStatus,
  type ParcelStatus,
  formatParcelDate,
  formatTaka,
  getParcelPaymentStatusLabel,
  getParcelStatusBadgeClass,
  getParcelStatusLabel,
} from "@/lib/parcels";

export interface ParcelRecord {
  id?: string;
  trackingId: string;
  customerLabel?: string | null;
  customerEmail?: string | null;
  route: string;
  branchLabel?: string | null;
  status: ParcelStatus;
  paymentType?: string | null;
  paymentStatus?: ParcelPaymentStatus | null;
  amount?: number | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

interface ParcelTableProps {
  parcels: ParcelRecord[];
  empty: ReactNode;
}

const PAYMENT_BADGE: Record<string, string> = {
  UNPAID: "bg-slate-100 text-slate-600",
  PENDING: "bg-amber-50 text-amber-700",
  PAID: "bg-emerald-50 text-emerald-700",
  REFUND_PENDING: "bg-orange-50 text-orange-700",
  REFUNDED: "bg-sky-50 text-sky-700",
  FAILED: "bg-rose-50 text-rose-700",
};

export function ParcelTable({ parcels, empty }: ParcelTableProps) {
  return (
    <DataTable
      rows={parcels}
      getRowKey={(parcel) => parcel.id || parcel.trackingId}
      tableClassName="min-w-[980px]"
      empty={empty}
      columns={[
        {
          header: "Tracking ID",
          cell: (parcel) => (
            <div className="min-w-0">
              <Link
                href={`/track/${parcel.trackingId}`}
                className="font-mono text-xs font-semibold text-slate-900 underline-offset-2 hover:text-teal-700 hover:underline"
              >
                {parcel.trackingId}
              </Link>
              <p className="mt-0.5 text-xs text-slate-500">
                Booked {formatParcelDate(parcel.createdAt ?? undefined)}
              </p>
            </div>
          ),
        },
        {
          header: "Customer",
          cell: (parcel) => (
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-800">
                {parcel.customerLabel || "—"}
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
          header: "Route",
          cell: (parcel) => (
            <div className="min-w-0">
              <p className="text-sm text-slate-700">{parcel.route}</p>
              {parcel.branchLabel && (
                <p className="truncate text-xs text-slate-500">
                  {parcel.branchLabel}
                </p>
              )}
            </div>
          ),
        },
        {
          header: "Payment",
          cell: (parcel) => (
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-700">
                {parcel.paymentType === "PREPAID"
                  ? "Prepaid"
                  : parcel.paymentType === "COD"
                    ? "COD"
                    : "—"}
              </p>
              {parcel.paymentStatus && (
                <Badge
                  variant="secondary"
                  className={`mt-1 ${PAYMENT_BADGE[parcel.paymentStatus] ?? ""}`}
                >
                  {getParcelPaymentStatusLabel(parcel.paymentStatus)}
                </Badge>
              )}
            </div>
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
          header: "Amount",
          cell: (parcel) => (
            <span className="text-sm font-semibold text-slate-900">
              {typeof parcel.amount === "number"
                ? formatTaka(parcel.amount)
                : "—"}
            </span>
          ),
        },
        {
          header: "Last update",
          cell: (parcel) => (
            <span className="whitespace-nowrap text-xs text-slate-500">
              {formatParcelDate(parcel.updatedAt ?? undefined)}
            </span>
          ),
        },
      ]}
    />
  );
}
