import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { BrandLogo } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";
import { dashboardPathForRole, normalizeRole } from "@/lib/auth/roles";
import { getServerSession } from "@/lib/auth/server";

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const session = await getServerSession();
  const role = normalizeRole(session?.user.role);

  if (session?.user && role) {
    redirect(dashboardPathForRole(role));
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:24px_24px] opacity-35"
      />

      <header className="relative z-10 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandLogo href="/" />
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-slate-600 hover:text-slate-900"
            render={<Link href="/" />}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to Home
          </Button>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
        {children}
      </main>

      <footer className="relative z-10 border-t border-slate-200/80 bg-white/80 py-4 text-center text-xs text-slate-500">
        &copy; {new Date().getFullYear()} ParcelPro Logistics. All rights
        reserved.
      </footer>
    </div>
  );
}

