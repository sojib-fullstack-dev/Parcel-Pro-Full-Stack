import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/dashboard/layout/page-header";
import { UserDirectory } from "@/components/dashboard/users/user-directory";
import { requireRole } from "@/lib/auth/server";

export default async function AdminUsersPage() {
  const user = await requireRole("ADMIN");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin"
        title="Manage users"
        description="Everyone with a ParcelPro account, including customers and staff."
      />

      <Card className="bg-white">
        <CardContent>
          <UserDirectory currentUserId={user.id} />
        </CardContent>
      </Card>
    </div>
  );
}
