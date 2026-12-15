import { PageHeader } from "@/components/dashboard/layout/page-header";
import { ProfileSettings } from "@/components/dashboard/profile/profile-settings";
import { requireRole } from "@/lib/auth/server";

export default async function CustomerProfilePage() {
  const user = await requireRole("CUSTOMER");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customer"
        title="Profile settings"
        description="Manage how your account appears across ParcelPro."
      />

      <ProfileSettings
        user={{
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          image: user.image,
        }}
      />
    </div>
  );
}
