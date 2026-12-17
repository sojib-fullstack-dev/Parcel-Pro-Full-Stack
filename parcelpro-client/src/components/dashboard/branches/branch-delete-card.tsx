"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  API_URL,
  type ApiErrorBody,
  getBearerToken,
  readApiError,
} from "@/lib/api-client";

interface BranchDeleteCardProps {
  branch: {
    _id?: string;
    branchCode: string;
    name: string;
    address: string;
    district: string;
    area: string;
    phone: string;
  };
}

const branchFields = [
  { key: "branchCode", label: "Branch code" },
  { key: "name", label: "Branch name" },
  { key: "address", label: "Address" },
  { key: "district", label: "District" },
  { key: "area", label: "Area" },
  { key: "phone", label: "Phone" },
] as const;

export function BranchDeleteCard({ branch }: BranchDeleteCardProps) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    setIsDeleting(true);

    try {
      const token = await getBearerToken();
      const response = await fetch(
        `${API_URL}/api/v1/branches/${branch._id}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const body = (await response.json().catch(() => null)) as
        | ApiErrorBody
        | null;

      if (!response.ok) {
        toast.error(readApiError(body, "Could not delete the branch."));
        return;
      }

      toast.success(`Branch ${branch.branchCode} deleted.`);
      router.push("/dashboard/admin/branches");
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not reach the server. Please try again."
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Card className="max-w-xl bg-white">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg text-rose-700">
          <Trash2 className="size-5" aria-hidden="true" />
          Delete branch
        </CardTitle>
        <CardDescription>
          This action cannot be undone. Review the branch details before you
          confirm.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200">
          {branchFields.map((field) => (
            <div
              key={field.key}
              className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:justify-between sm:gap-6"
            >
              <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                {field.label}
              </dt>
              <dd className="text-sm text-slate-900 sm:text-right">
                {branch[field.key]}
              </dd>
            </div>
          ))}
        </dl>

        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Deleting this branch removes it from the ParcelPro network. Make sure
          it is no longer in use.
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="h-10 flex-1 gap-2 bg-rose-600 text-sm font-semibold text-white hover:bg-rose-700"
          >
            {isDeleting ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 className="size-4" aria-hidden="true" />
            )}
            {isDeleting ? "Deleting..." : "Confirm delete"}
          </Button>

          <Button
            variant="outline"
            className="h-10 flex-1 border-slate-200 text-slate-700"
            render={<Link href="/dashboard/admin/branches" />}
          >
            Cancel
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
