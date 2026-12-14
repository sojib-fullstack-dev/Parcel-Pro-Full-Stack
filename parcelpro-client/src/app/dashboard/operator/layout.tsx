import type { ReactNode } from "react";

import { DashboardShell } from "@/components/dashboard/layout/dashboard-shell";
import { requireRole } from "@/lib/auth/server";

export default async function OperatorDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireRole("OPERATOR");

  return (
    <DashboardShell
      role="OPERATOR"
      user={{ name: user.name, email: user.email, role: user.role }}
    >
      {children}
    </DashboardShell>
  );
}
