"use client";

import { type MouseEvent, useState } from "react";
import Link from "next/link";
import { ArrowRight, Loader2, LogOut, MapPin, Menu } from "lucide-react";
import { toast } from "sonner";

import { BrandLogo } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { NAV_LINKS } from "@/data/homepage-data";
import { authClient } from "@/lib/auth/client";
import { dashboardPathForRole } from "@/lib/auth/roles";

export function Navbar() {
  const { data: session } = authClient.useSession();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleLogoClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (window.location.pathname === "/") {
      event.preventDefault();
      window.history.replaceState(null, "", "/");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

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

    } catch {
      toast.error("Unable to sign out. Please check your connection.");
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#D8E2F0] bg-white/95 shadow-[0_6px_20px_-18px_rgba(23,70,162,0.65)] backdrop-blur-md">
      <div className="mx-auto flex h-[4.25rem] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <BrandLogo href="/" onClick={handleLogoClick} />

        <nav
          aria-label="Primary Navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-[#EAF1FF] hover:text-[#1746A2]"
            >
              {item.label}
            </Link>
          ))}

          {session?.user && (
            <Link
              href={dashboardPathForRole(session.user.role)}
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-[#EAF1FF] hover:text-[#1746A2]"
            >
              Dashboard
            </Link>
          )}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-slate-700 hover:bg-[#EAF1FF] hover:text-[#1746A2]"
            render={<a href="#track-parcel" />}
          >
            <MapPin className="size-4 text-[#2876D2]" aria-hidden="true" />
            Track Parcel
          </Button>

          {session?.user ? (
            <div className="flex items-center gap-2.5">
              <div className="max-w-[160px] px-2 py-1 text-right leading-tight">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {session.user.name}
                </p>
                <p className="text-[11px] font-semibold tracking-wide text-teal-700 uppercase">
                  {session.user.role ?? "CUSTOMER"}
                </p>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={handleSignOut}
                disabled={isSigningOut}
                className="gap-1.5 border-slate-200 text-slate-700 hover:bg-slate-100"
              >
                {isSigningOut ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <LogOut className="size-4" aria-hidden="true" />
                )}
                Sign Out
              </Button>
            </div>
          ) : (
            <>
              <Button
                variant="outline"
                size="sm"
                className="border-slate-200 text-slate-700 hover:bg-slate-100"
                render={<Link href="/login" />}
              >
                Login
              </Button>

              <Button
                size="sm"
                className="gap-1.5 bg-[#E85B43] text-white shadow-sm shadow-[#C64532]/20 hover:bg-[#D94F39]"
                render={<Link href="/register" />}
              >
                Get Started
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <Button
            variant="ghost"
            size="sm"
            className="gap-1 text-teal-700"
            render={<a href="#track-parcel" />}
          >
            <MapPin className="size-4" aria-hidden="true" />
            Track
          </Button>

          <Sheet>
            <SheetTrigger
              render={
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Open navigation menu"
                />
              }
            >
              <Menu className="size-5" />
            </SheetTrigger>
            <SheetContent side="right" className="w-[300px] sm:w-[340px]">
              <SheetHeader className="border-b border-slate-100 pb-4 text-left">
                <SheetTitle>
                  <SheetClose render={<BrandLogo href="/" onClick={handleLogoClick} />} />
                </SheetTitle>
              </SheetHeader>

              <div className="flex flex-1 flex-col justify-between p-4">
                <nav
                  aria-label="Mobile Navigation"
                  className="flex flex-col gap-1"
                >
                  {NAV_LINKS.map((item) => (
                    <SheetClose
                      key={item.href}
                      render={
                        <a
                          href={item.href}
                          className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
                        />
                      }
                    >
                      {item.label}
                    </SheetClose>
                  ))}
                  <SheetClose
                    render={
                      <a
                        href="#track-parcel"
                        className="mt-1 flex items-center gap-2 rounded-lg bg-teal-50 px-3 py-2.5 text-sm font-semibold text-teal-700"
                      />
                    }
                  >
                    <MapPin className="size-4" aria-hidden="true" />
                    Track Parcel
                  </SheetClose>
                </nav>

                <div className="flex flex-col gap-2.5 border-t border-slate-100 pt-4">
                  {session?.user ? (
                    <>
                      <SheetClose
                        render={
                          <Link
                            href={dashboardPathForRole(session.user.role)}
                            className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
                          />
                        }
                      >
                        Dashboard
                      </SheetClose>

                      <div className="rounded-lg bg-slate-50 px-3 py-2">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {session.user.name}
                        </p>
                        <p className="text-[11px] font-semibold tracking-wide text-teal-700 uppercase">
                          {session.user.role ?? "CUSTOMER"}
                        </p>
                      </div>

                      <SheetClose
                        render={
                          <Button
                            variant="outline"
                            onClick={handleSignOut}
                            disabled={isSigningOut}
                            className="w-full justify-center gap-2"
                          />
                        }
                      >
                        {isSigningOut ? (
                          <Loader2
                            className="size-4 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <LogOut className="size-4" aria-hidden="true" />
                        )}
                        Sign Out
                      </SheetClose>
                    </>
                  ) : (
                    <>
                      <SheetClose
                        render={
                          <Button
                            variant="outline"
                            className="w-full justify-center"
                            render={<Link href="/login" />}
                          />
                        }
                      >
                        Login
                      </SheetClose>
                      <SheetClose
                        render={
                          <Button
                            className="w-full justify-center gap-1.5 bg-teal-600 text-white hover:bg-teal-700"
                            render={<Link href="/register" />}
                          />
                        }
                      >
                        Get Started
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </SheetClose>
                    </>
                  )}
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
