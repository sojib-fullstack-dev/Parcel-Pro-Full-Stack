import type { ReactNode } from "react";

import { DashboardShell } from "@/components/dashboard/layout/dashboard-shell";
import { requireRole } from "@/lib/auth/server";

export default async function CustomerDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireRole("CUSTOMER");

  return (
    <DashboardShell
      role="CUSTOMER"
      user={{ name: user.name, email: user.email, role: user.role }}
    >
      {children}
    </DashboardShell>
  );
}
