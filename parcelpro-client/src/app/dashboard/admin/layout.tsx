import type { ReactNode } from "react";

import { DashboardShell } from "@/components/dashboard/layout/dashboard-shell";
import { requireRole } from "@/lib/auth/server";

export default async function AdminDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireRole("ADMIN");

  return (
    <DashboardShell
      role="ADMIN"
      user={{ name: user.name, email: user.email, role: user.role }}
    >
      {children}
    </DashboardShell>
  );
}
