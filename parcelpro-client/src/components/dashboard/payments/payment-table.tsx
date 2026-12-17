import type { ReactNode } from "react";
import Link from "next/link";

import { DataTable } from "@/components/dashboard/layout/data-table";
import { Badge } from "@/components/ui/badge";
import {
  PAYMENT_STATUS_LABELS,
  formatPaymentDate,
} from "@/lib/payments";

export interface PaymentRecord {
  id: string;
  transactionId: string;
  trackingId?: string | null;
  parcelId?: string | null;
  customerLabel?: string | null;
  customerEmail?: string | null;
  type: string;
  method: string;
  amount: number;
  status: string;
  date?: string | null;
  failureReason?: string | null;
}

interface PaymentTableProps {
  payments: PaymentRecord[];
  empty: ReactNode;
  showCustomer?: boolean;
  parcelLinkBase?: string;
}

const STATUS_STYLES: Record<string, string> = {
  SUCCESS: "bg-emerald-50 text-emerald-700",
  PENDING: "bg-amber-50 text-amber-700",
  INITIATED: "bg-amber-50 text-amber-700",
  FAILED: "bg-rose-50 text-rose-700",
  CANCELLED: "bg-slate-100 text-slate-600",
  REFUND_PENDING: "bg-orange-50 text-orange-700",
  REFUNDED: "bg-sky-50 text-sky-700",
};

const TYPE_LABELS: Record<string, string> = {
  PREPAID: "Prepaid",
  COD: "COD",
  REFUND: "Refund",
};

const METHOD_LABELS: Record<string, string> = {
  SSLCOMMERZ: "SSLCommerz",
  CASH: "Cash",
};

export function PaymentTable({
  payments,
  empty,
  showCustomer = false,
  parcelLinkBase,
}: PaymentTableProps) {
  return (
    <DataTable
      rows={payments}
      getRowKey={(payment) => payment.id}
      empty={empty}
      columns={[
        {
          header: "Transaction",
          cell: (payment) => (
            <div className="min-w-0">
              <p className="truncate font-mono text-xs font-semibold text-slate-900">
                {payment.transactionId}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {TYPE_LABELS[payment.type] ?? payment.type} ·{" "}
                {METHOD_LABELS[payment.method] ?? payment.method}
              </p>
            </div>
          ),
        },
        ...(showCustomer
          ? [
              {
                header: "Customer",
                cell: (payment: PaymentRecord) => (
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">
                      {payment.customerLabel || "—"}
                    </p>
                    {payment.customerEmail && (
                      <p className="truncate text-xs text-slate-500">
                        {payment.customerEmail}
                      </p>
                    )}
                  </div>
                ),
              },
            ]
          : []),
        {
          header: "Parcel",
          cell: (payment) => {
            const content = (
              <span className="font-mono text-xs font-semibold text-slate-700">
                {payment.trackingId || "—"}
              </span>
            );

            if (parcelLinkBase && payment.parcelId && payment.trackingId) {
              return (
                <Link
                  href={`${parcelLinkBase}/${payment.parcelId}`}
                  className="underline-offset-2 hover:text-teal-700 hover:underline"
                >
                  {content}
                </Link>
              );
            }

            return content;
          },
        },
        {
          header: "Amount",
          cell: (payment) => (
            <span className="text-sm font-semibold text-slate-900">
              ৳{payment.amount.toLocaleString("en-BD")}
            </span>
          ),
        },
        {
          header: "Status",
          cell: (payment) => (
            <div className="min-w-0">
              <Badge
                variant="secondary"
                className={STATUS_STYLES[payment.status] ?? ""}
              >
                {PAYMENT_STATUS_LABELS[payment.status] ?? payment.status}
              </Badge>
              {payment.failureReason &&
                (payment.status === "FAILED" ||
                  payment.status === "CANCELLED") && (
                  <p
                    className="mt-1 max-w-[220px] truncate text-xs text-slate-500"
                    title={payment.failureReason}
                  >
                    {payment.failureReason}
                  </p>
                )}
            </div>
          ),
        },
        {
          header: "Date",
          cell: (payment) => (
            <span className="text-xs text-slate-500">
              {formatPaymentDate(payment.date)}
            </span>
          ),
        },
      ]}
    />
  );
}
