import type { ReactNode } from "react";
import Link from "next/link";

import { DataTable } from "@/components/dashboard/layout/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { OperatorParcel } from "@/lib/operator";
import {
  type ParcelPaymentStatus,
  formatParcelDate,
  formatTaka,
  getParcelPaymentLabel,
  getParcelPaymentStatusLabel,
  getParcelStatusBadgeClass,
  getParcelStatusLabel,
} from "@/lib/parcels";

interface OperatorParcelTableProps {
  parcels: OperatorParcel[];
  empty: ReactNode;
}

const PAYMENT_BADGE: Record<ParcelPaymentStatus, string> = {
  UNPAID: "bg-slate-100 text-slate-600",
  PENDING: "bg-amber-50 text-amber-700",
  PAID: "bg-emerald-50 text-emerald-700",
  REFUND_PENDING: "bg-orange-50 text-orange-700",
  REFUNDED: "bg-sky-50 text-sky-700",
  FAILED: "bg-rose-50 text-rose-700",
};

export function OperatorParcelTable({
  parcels,
  empty,
}: OperatorParcelTableProps) {
  return (
    <DataTable
      rows={parcels}
      getRowKey={(parcel) => parcel.id}
      tableClassName="min-w-[1100px]"
      empty={empty}
      columns={[
        {
          header: "Tracking ID",
          cell: (parcel) => (
            <div className="min-w-0">
              <Link
                href={`/dashboard/operator/parcels/${parcel.id}`}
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
          header: "Route",
          cell: (parcel) => (
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-800">
                {parcel.originDistrict} → {parcel.destinationDistrict}
              </p>
              <p className="truncate text-xs text-slate-500">
                {parcel.originBranch?.name ?? "Origin branch"} →{" "}
                {parcel.destinationBranch?.name ?? "Destination branch"}
              </p>
            </div>
          ),
        },
        {
          header: "Sender → Receiver",
          cell: (parcel) => (
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-800">
                {parcel.sender.name} → {parcel.receiver.name}
              </p>
              <p className="truncate text-xs text-slate-500">
                {parcel.receiver.phone}
              </p>
            </div>
          ),
        },
        {
          header: "Payment",
          cell: (parcel) => (
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-700">
                {getParcelPaymentLabel(parcel.paymentType)} ·{" "}
                <span className="font-semibold text-slate-900">
                  {formatTaka(parcel.totalPayable)}
                </span>
              </p>
              <Badge
                variant="secondary"
                className={`mt-1 ${PAYMENT_BADGE[parcel.paymentStatus] ?? ""}`}
              >
                {getParcelPaymentStatusLabel(parcel.paymentStatus)}
              </Badge>
            </div>
          ),
        },
        {
          header: "Status",
          cell: (parcel) => (
            <div className="min-w-0">
              <Badge
                variant="secondary"
                className={getParcelStatusBadgeClass(parcel.status)}
              >
                {getParcelStatusLabel(parcel.status)}
              </Badge>
              {parcel.deliveryAttempts > 0 && (
                <p className="mt-1 text-xs text-rose-600">
                  {parcel.deliveryAttempts}{" "}
                  {parcel.deliveryAttempts === 1 ? "failed attempt" : "failed attempts"}
                </p>
              )}
            </div>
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
        {
          header: "",
          headerClassName: "text-right",
          className: "text-right",
          cell: (parcel) => (
            <Button
              variant="outline"
              size="sm"
              className="border-slate-200 text-slate-700"
              render={
                <Link href={`/dashboard/operator/parcels/${parcel.id}`} />
              }
            >
              Open
            </Button>
          ),
        },
      ]}
    />
  );
}
