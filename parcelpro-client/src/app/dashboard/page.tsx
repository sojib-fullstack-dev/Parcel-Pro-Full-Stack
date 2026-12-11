import { redirect } from "next/navigation";

import { ROLE_HOME, normalizeRole } from "@/lib/auth/roles";
import { requireSession } from "@/lib/auth/server";

export default async function DashboardIndexPage() {
  const session = await requireSession();
  const role = normalizeRole(session.user.role);

  if (!role) {
    redirect("/login");
  }

  redirect(ROLE_HOME[role]);
}
