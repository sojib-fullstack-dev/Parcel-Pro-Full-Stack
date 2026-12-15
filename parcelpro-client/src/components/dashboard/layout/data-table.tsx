import type { ReactNode } from "react";

import { cn } from "cn";

export interface DataTableColumn<T> {
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
  headerClassName?: string;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowKey: (row: T) => string;
  empty: ReactNode;
  tableClassName?: string;
}

export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  empty,
  tableClassName,
}: DataTableProps<T>) {
  if (rows.length === 0) {
    return <>{empty}</>;
  }

  return (
    <div className="overflow-x-auto">
      <table
        className={cn(
          "w-full min-w-[620px] border-collapse text-sm",
          tableClassName
        )}
      >
        <thead>
          <tr className="border-b border-slate-200 text-left">
            {columns.map((column, index) => (
              <th
                key={`${column.header}-${index}`}
                scope="col"
                className={cn(
                  "px-3 py-2.5 text-xs font-semibold tracking-wide text-slate-500 uppercase",
                  column.headerClassName
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {rows.map((row) => (
            <tr
              key={getRowKey(row)}
              className="border-b border-slate-100 transition-colors last:border-0 hover:bg-slate-50/70"
            >
              {columns.map((column, index) => (
                <td
                  key={`${column.header}-${index}`}
                  className={cn("px-3 py-3 text-slate-700", column.className)}
                >
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
