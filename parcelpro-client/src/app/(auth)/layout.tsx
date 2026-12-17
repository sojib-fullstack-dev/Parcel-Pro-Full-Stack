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
      <header className="relative z-10 border-b border-slate-200/80 bg-white">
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

      <main className="relative z-10 mx-auto grid w-full max-w-7xl flex-1 items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(400px,0.9fr)] lg:gap-16 lg:px-8 lg:py-14">
        <section className="relative hidden min-h-[34rem] flex-col justify-between overflow-hidden rounded-[2rem] bg-teal-950 p-10 text-white lg:flex xl:p-14">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-20 size-80 rounded-full border border-white/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-6 size-52 rounded-full border border-white/10"
          />
          <div className="relative max-w-md">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-white/10 text-teal-200 ring-1 ring-white/15">
              <span className="size-3 rounded-sm bg-teal-300" />
            </div>
            <h1 className="mt-10 text-4xl font-semibold leading-[1.08] tracking-[-0.06em] xl:text-5xl">
              Every handoff has a record.
            </h1>
            <p className="mt-5 max-w-sm text-base leading-7 text-teal-100/80">
              ParcelPro keeps booking, branch handling and delivery updates in
              one clear journey.
            </p>
          </div>

          <div className="relative grid gap-3 border-t border-white/15 pt-6 sm:grid-cols-3">
            {["Book", "Handoff", "Track"].map((step, index) => (
              <div key={step} className="flex items-center gap-2.5">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-white/20 text-xs font-semibold text-teal-100">
                  {index + 1}
                </span>
                <span className="text-sm font-medium text-white/90">{step}</span>
              </div>
            ))}
          </div>
        </section>

        <div className="flex items-center justify-center">{children}</div>
      </main>

      <footer className="relative z-10 border-t border-slate-200/80 bg-white py-4 text-center text-xs text-slate-500">
        &copy; {new Date().getFullYear()} ParcelPro Logistics. All rights
        reserved.
      </footer>
    </div>
  );
}

