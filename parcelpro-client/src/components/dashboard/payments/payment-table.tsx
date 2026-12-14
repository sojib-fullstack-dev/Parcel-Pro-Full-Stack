import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/dashboard/layout/data-table";

export interface PaymentRecord {
  transactionId: string;
  amountBdt: number;
  method: string;
  status: string;
  paidAt: string;
}

interface PaymentTableProps {
  payments: PaymentRecord[];
  empty: ReactNode;
}

export function PaymentTable({ payments, empty }: PaymentTableProps) {
  return (
    <DataTable
      rows={payments}
      getRowKey={(payment) => payment.transactionId}
      empty={empty}
      columns={[
        {
          header: "Transaction",
          cell: (payment) => (
            <span className="font-mono text-xs font-semibold text-slate-900">
              {payment.transactionId}
            </span>
          ),
        },
        {
          header: "Amount",
          cell: (payment) => (
            <span className="text-sm font-semibold text-slate-900">
              ৳{payment.amountBdt.toLocaleString("en-BD")}
            </span>
          ),
        },
        {
          header: "Method",
          cell: (payment) => (
            <span className="text-sm text-slate-700">{payment.method}</span>
          ),
        },
        {
          header: "Status",
          cell: (payment) => (
            <Badge variant="secondary">{payment.status}</Badge>
          ),
        },
        {
          header: "Date",
          cell: (payment) => (
            <span className="text-sm text-slate-500">{payment.paidAt}</span>
          ),
        },
      ]}
    />
  );
}
