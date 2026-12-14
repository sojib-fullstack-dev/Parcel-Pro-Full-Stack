import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/dashboard/layout/data-table";

export interface ParcelRecord {
  trackingId: string;
  route: string;
  status: string;
  updatedAt: string;
}

interface ParcelTableProps {
  parcels: ParcelRecord[];
  empty: ReactNode;
}

export function ParcelTable({ parcels, empty }: ParcelTableProps) {
  return (
    <DataTable
      rows={parcels}
      getRowKey={(parcel) => parcel.trackingId}
      empty={empty}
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
          header: "Route",
          cell: (parcel) => (
            <span className="text-sm text-slate-700">{parcel.route}</span>
          ),
        },
        {
          header: "Status",
          cell: (parcel) => (
            <Badge variant="secondary">{parcel.status}</Badge>
          ),
        },
        {
          header: "Last update",
          cell: (parcel) => (
            <span className="text-sm text-slate-500">{parcel.updatedAt}</span>
          ),
        },
      ]}
    />
  );
}
