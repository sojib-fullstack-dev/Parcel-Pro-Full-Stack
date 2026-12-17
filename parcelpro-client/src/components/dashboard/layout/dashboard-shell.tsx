"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Loader2,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { toast } from "sonner";

import { BrandLogo } from "@/components/shared/brand-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { authClient } from "@/lib/auth/client";
import {
  dashboardPathForRole,
  formatRole,
  type AppRole,
} from "@/lib/auth/roles";
import { DASHBOARD_LABEL, DASHBOARD_NAV } from "@/lib/dashboard-nav";
import { cn } from "cn";

interface DashboardShellProps {
  role: AppRole;
  user: {
    name: string;
    email: string;
    role?: string | null;
  };
  children: ReactNode;
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function NavLinks({
  role,
  collapsed = false,
  onNavigate,
}: {
  role: AppRole;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <ul className="space-y-1">
      {DASHBOARD_NAV[role].map((item) => {
        const isActive = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;

        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={isActive ? "page" : undefined}
              title={collapsed ? item.label : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                collapsed && "justify-center px-0",
                isActive
                  ? "bg-teal-50 text-teal-800 ring-1 ring-teal-100"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              <Icon
                className={cn(
                  "size-[18px] shrink-0 transition-colors",
                  isActive
                    ? "text-teal-600"
                    : "text-slate-400 group-hover:text-slate-600"
                )}
                aria-hidden="true"
              />
              <span className={cn(collapsed && "sr-only")}>{item.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function DashboardShell({ role, user, children }: DashboardShellProps) {
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const initials = getInitials(user.name);

  const handleSignOut = async () => {
    setIsSigningOut(true);

    try {
      const result = await authClient.signOut();

      if (result.error) {
        toast.error(
          result.error.message || "Could not sign out. Please try again."
        );
        return;
      }

      toast.success("Signed out successfully.");
      router.replace("/");
      router.refresh();
    } catch {
      toast.error("Unable to sign out. Please check your connection.");
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 shadow-[0_6px_20px_-18px_rgba(23,70,162,0.65)] backdrop-blur-md">
        <div className="flex h-[4.25rem] items-center gap-2 px-3 sm:gap-3 sm:px-5 lg:px-7">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Open dashboard menu"
                  className="border-slate-200 lg:hidden"
                />
              }
            >
              <Menu className="size-5" aria-hidden="true" />
            </SheetTrigger>

            <SheetContent side="left" className="w-[300px] gap-0 border-slate-200 bg-slate-50 p-0">
              <SheetHeader className="border-b border-slate-200 px-5 py-5 text-left">
                <SheetTitle className="text-sm font-semibold text-slate-900">
                  {DASHBOARD_LABEL[role]}
                </SheetTitle>
                <SheetDescription className="text-xs text-slate-500">
                  Navigate your workspace
                </SheetDescription>
              </SheetHeader>

              <nav
                aria-label={`${formatRole(role)} dashboard navigation`}
                className="flex-1 overflow-y-auto p-4"
              >
                <NavLinks role={role} onNavigate={() => setMobileOpen(false)} />
              </nav>

              <div className="border-t border-slate-200 p-4">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {user.name}
                </p>
                <p className="truncate text-xs text-slate-500">{user.email}</p>
              </div>
            </SheetContent>
          </Sheet>

          <BrandLogo href={dashboardPathForRole(role)} />

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <div className="hidden min-w-0 text-right leading-tight sm:block">
              <p className="max-w-[170px] truncate text-sm font-semibold text-slate-900">
                {user.name}
              </p>
              <p className="max-w-[200px] truncate text-xs text-slate-500">
                {user.email}
              </p>
            </div>

            <Badge
              variant="secondary"
              className="hidden rounded-md bg-teal-50 px-2.5 py-1 text-teal-800 sm:inline-flex"
            >
              {formatRole(user.role)}
            </Badge>

            <span
              aria-hidden="true"
              className="flex size-9 items-center justify-center rounded-full bg-teal-600 text-xs font-semibold text-white sm:hidden"
            >
              {initials || "U"}
            </span>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSignOut}
              disabled={isSigningOut}
              aria-label="Sign out"
              className="gap-1.5 border-slate-200 text-slate-700 hover:bg-slate-100"
            >
              {isSigningOut ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <LogOut className="size-4" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="flex">
        <aside
          aria-label={`${formatRole(role)} dashboard sidebar`}
          className={cn(
            "sticky top-[4.25rem] hidden h-[calc(100vh-4.25rem)] shrink-0 flex-col border-r border-slate-200/80 bg-slate-50/80 transition-[width] duration-200 lg:flex",
            collapsed ? "w-[76px]" : "w-64"
          )}
        >
          <div
            className={cn(
              "flex items-center border-b border-slate-200/80 py-3",
              collapsed ? "justify-center px-2" : "justify-between px-4"
            )}
          >
            {!collapsed && (
              <p className="text-[11px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
                {DASHBOARD_LABEL[role]}
              </p>
            )}

            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setCollapsed((current) => !current)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              {collapsed ? (
                <PanelLeftOpen className="size-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="size-4" aria-hidden="true" />
              )}
            </Button>
          </div>

          <nav
            aria-label={`${formatRole(role)} dashboard navigation`}
            className="flex-1 overflow-y-auto p-3"
          >
            <NavLinks role={role} collapsed={collapsed} />
          </nav>

          <div
            className={cn(
              "border-t border-slate-200/80 p-3",
              collapsed && "flex justify-center"
            )}
            title={collapsed ? `${user.name} (${formatRole(user.role)})` : undefined}
          >
            <div
              className={cn(
                "flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-white p-2",
                collapsed && "justify-center p-0.5"
              )}
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-teal-600 text-[11px] font-semibold text-white">
                {initials || "U"}
              </span>
              {!collapsed && (
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900">
                    {user.name}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">
                    {formatRole(user.role)}
                  </p>
                </div>
              )}
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 bg-[#F7F9FD]">
          <div className="mx-auto w-full max-w-[88rem] px-4 py-6 sm:px-6 sm:py-8 lg:px-9">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
