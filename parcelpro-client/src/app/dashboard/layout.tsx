import type { ReactNode } from "react";

import { requireSession } from "@/lib/auth/server";

/**
 * Session guard for the whole dashboard segment.
 * Each role layout below enforces its own role on top of this check.
 */
export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireSession();

  return <>{children}</>;
}
