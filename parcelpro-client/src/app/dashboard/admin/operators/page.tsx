import { PageHeader } from "@/components/dashboard/layout/page-header";
import { OperatorManager } from "@/components/dashboard/operators/operator-manager";

export default function AdminOperatorsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin"
        title="Manage operators"
        description="Create operator accounts and control who can access branch operations."
      />

      <OperatorManager />
    </div>
  );
}
