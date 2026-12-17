import Link from "next/link";
import { ArrowLeft, MapPin, PackageSearch } from "lucide-react";

import { BrandLogo } from "@/components/shared/brand-logo";

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#F4F7FC] text-slate-900">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[linear-gradient(180deg,#EAF1FF_0%,rgba(234,241,255,0)_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-24 -right-24 size-72 rounded-full bg-[#F26B4F]/10 blur-3xl"
      />

      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center px-4 py-6 sm:px-6 lg:px-8">
        <BrandLogo href="/" />
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-2xl rounded-3xl border border-[#D8E2F0] bg-white px-6 py-10 text-center shadow-[0_24px_60px_-32px_rgba(16,43,93,0.35)] sm:px-12 sm:py-14">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#EAF1FF] px-4 py-1.5 text-[11px] font-bold tracking-[0.18em] text-[#1746A2] uppercase">
            <PackageSearch className="size-4" aria-hidden="true" />
            Error 404
          </span>

          <p
            aria-hidden="true"
            className="mt-6 text-[5.5rem] leading-none font-black tracking-[-0.08em] text-[#1746A2] sm:text-[7rem]"
          >
            4<span className="text-[#F26B4F]">0</span>4
          </p>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            This page could not be found
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-500 sm:text-base sm:leading-7">
            The page or parcel route you are looking for does not exist, may
            have been moved, or the link may be incorrect. Let&apos;s get you
            back on track.
          </p>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#1746A2] px-5 text-sm font-semibold text-white shadow-sm shadow-[#102B5D]/25 transition-colors hover:bg-[#153c87] focus-visible:ring-3 focus-visible:ring-[#87aeff]/60 focus-visible:outline-none"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to Home
            </Link>
            <Link
              href="/#track-parcel"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#D8E2F0] bg-white px-5 text-sm font-semibold text-[#1746A2] transition-colors hover:bg-[#EAF1FF] focus-visible:ring-3 focus-visible:ring-[#87aeff]/60 focus-visible:outline-none"
            >
              <MapPin className="size-4" aria-hidden="true" />
              Track a Parcel
            </Link>
          </div>
        </div>
      </main>

      <footer className="relative z-10 py-6 text-center text-xs text-slate-500">
        &copy; {new Date().getFullYear()} ParcelPro Logistics. All rights
        reserved.
      </footer>
    </div>
  );
}
