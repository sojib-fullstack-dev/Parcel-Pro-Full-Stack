"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Info, MapPin, Menu, X } from "lucide-react";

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

export function Navbar() {
  const [authNotice, setAuthNotice] = useState<"login" | "register" | null>(
    null
  );

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <BrandLogo />

        <nav
          aria-label="Primary Navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-slate-700 hover:bg-teal-50 hover:text-teal-700"
            render={<a href="#track-parcel" />}
          >
            <MapPin className="size-4 text-teal-600" aria-hidden="true" />
            Track Parcel
          </Button>

          <Button
            variant="outline"
            size="sm"
            className="border-slate-200 text-slate-700 hover:bg-slate-100"
            onClick={() =>
              setAuthNotice((prev) => (prev === "login" ? null : "login"))
            }
          >
            Login
          </Button>

          <Button
            size="sm"
            className="gap-1.5 bg-teal-600 text-white shadow-sm shadow-teal-600/20 hover:bg-teal-700"
            onClick={() =>
              setAuthNotice((prev) => (prev === "register" ? null : "register"))
            }
          >
            Get Started
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Button>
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
                  <BrandLogo />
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
                  <SheetClose
                    render={
                      <Button
                        variant="outline"
                        className="w-full justify-center"
                        onClick={() => setAuthNotice("login")}
                      />
                    }
                  >
                    Login
                  </SheetClose>
                  <SheetClose
                    render={
                      <Button
                        className="w-full justify-center gap-1.5 bg-teal-600 text-white hover:bg-teal-700"
                        onClick={() => setAuthNotice("register")}
                      />
                    }
                  >
                    Get Started
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </SheetClose>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {authNotice && (
        <div
          role="status"
          className="border-t border-teal-200 bg-teal-50/95 px-4 py-2.5 text-sm text-teal-950"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 sm:px-2 lg:px-4">
            <p className="flex items-center gap-2 text-xs sm:text-sm">
              <Info
                className="size-4 shrink-0 text-teal-700"
                aria-hidden="true"
              />
              <span>
                {authNotice === "login"
                  ? "Customer, Operator, and Admin login is not connected yet — this preview covers the public Homepage UI."
                  : "Account registration & online parcel booking will be enabled in the upcoming authentication & booking release."}
              </span>
            </p>
            <button
              type="button"
              onClick={() => setAuthNotice(null)}
              className="rounded-md p-1 text-teal-700 transition-colors hover:bg-teal-100"
              aria-label="Dismiss notice"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

