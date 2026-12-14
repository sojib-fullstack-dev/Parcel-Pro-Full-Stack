import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { BranchEditForm } from "@/components/dashboard/branches/branch-edit-form";
import { PageHeader } from "@/components/dashboard/layout/page-header";
import { Button } from "@/components/ui/button";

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

async function getBranch(id: string): Promise<Branch | null> {
  try {
    const response = await fetch(`${API_URL}/api/v1/branches/${id}`, {
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    const body = (await response.json()) as { data?: Branch };

    return body.data ?? null;
  } catch {
    return null;
  }
}

export default async function EditBranchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const branch = await getBranch(id);

  if (!branch) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin"
        title="Edit branch"
        description={`Update the details for ${branch.name}.`}
        actions={
          <Button
            variant="outline"
            className="gap-2 border-slate-200 text-slate-700"
            render={<Link href="/dashboard/admin/branches" />}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to branches
          </Button>
        }
      />

      <BranchEditForm branch={branch} />
    </div>
  );
}
