import Link from "next/link";
import { Building2, Pencil, Trash2 } from "lucide-react";

import { BranchCreateForm } from "@/components/dashboard/branches/branch-create-form";
import { DataTable } from "@/components/dashboard/layout/data-table";
import { EmptyState } from "@/components/dashboard/layout/empty-state";
import { PageHeader } from "@/components/dashboard/layout/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface Branch {
  _id: string;
  branchCode: string;
  name: string;
  address: string;
  district: string;
  area: string;
  phone: string;
}

interface BranchResult {
  branches: Branch[];
  failed: boolean;
}

async function getBranches(): Promise<BranchResult> {
  try {
    const response = await fetch(`${API_URL}/api/v1/branches`, {
      cache: "no-store",
    });

    if (!response.ok) {
      return { branches: [], failed: true };
    }

    const body = (await response.json()) as { data?: Branch[] };

    return {
      branches: Array.isArray(body.data) ? body.data : [],
      failed: false,
    };
  } catch {
    return { branches: [], failed: true };
  }
}

export default async function AdminBranchesPage() {
  const { branches, failed } = await getBranches();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin"
        title="Manage branches"
        description="Add new ParcelPro branches and review the network registered in the system."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <BranchCreateForm />

        <Card className="bg-white">
          <CardHeader>
            <CardTitle className="text-lg">Branches</CardTitle>
            <CardDescription>
              {failed
                ? "Branch list unavailable"
                : `${branches.length} ${
                    branches.length === 1 ? "branch" : "branches"
                  } in the network`}
            </CardDescription>
          </CardHeader>

          <CardContent>
            {failed ? (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
              >
                Could not load branches from the server. Check that the API is
                running, then refresh the page.
              </div>
            ) : (
              <DataTable
                rows={branches}
                getRowKey={(branch) => branch._id}
                empty={
                  <EmptyState
                    icon={Building2}
                    title="No branches yet"
                    description="Use the form to register the first branch in the network."
                    className="border-0 bg-transparent py-12"
                  />
                }
                columns={[
                  {
                    header: "Code",
                    cell: (branch) => (
                      <span className="font-mono text-xs font-semibold text-slate-900">
                        {branch.branchCode}
                      </span>
                    ),
                  },
                  {
                    header: "Branch",
                    cell: (branch) => (
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {branch.name}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {branch.address}
                        </p>
                      </div>
                    ),
                  },
                  {
                    header: "Location",
                    cell: (branch) => (
                      <span className="text-sm text-slate-700">
                        {branch.district}
                        {branch.area ? ` · ${branch.area}` : ""}
                      </span>
                    ),
                  },
                  {
                    header: "Phone",
                    cell: (branch) => (
                      <span className="text-sm text-slate-700">
                        {branch.phone}
                      </span>
                    ),
                  },
                  {
                    header: "Actions",
                    headerClassName: "text-right",
                    className: "text-right",
                    cell: (branch) => (
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1.5 border-slate-200 text-slate-700"
                          render={
                            <Link
                              href={`/dashboard/admin/branches/${branch._id}/edit`}
                            />
                          }
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                          Edit
                        </Button>

                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1.5 border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                          render={
                            <Link
                              href={`/dashboard/admin/branches/${branch._id}/delete`}
                            />
                          }
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                          Delete
                        </Button>
                      </div>
                    ),
                  },
                ]}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
