import { Loader2, PackageCheck } from "lucide-react";

export default function Loading() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F4F7FC] px-4 py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-[#1746A2]/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 size-72 rounded-full bg-[#F26B4F]/10 blur-3xl"
      />

      <div
        role="status"
        aria-live="polite"
        className="relative flex w-full max-w-md flex-col items-center rounded-3xl border border-[#D8E2F0] bg-white px-6 py-10 text-center shadow-[0_24px_60px_-32px_rgba(16,43,93,0.35)] sm:px-10"
      >
        <div className="relative flex size-16 items-center justify-center rounded-[1.15rem] bg-[#1746A2] text-white shadow-md shadow-[#102B5D]/20">
          <PackageCheck className="size-7" aria-hidden="true" />
          <span className="absolute -top-1.5 -right-1.5 size-3.5 rounded-full bg-[#F26B4F] ring-2 ring-white" />
        </div>

        <p className="mt-5 text-xl font-bold tracking-[-0.04em] text-slate-900">
          Parcel<span className="text-[#F26B4F]">Pro</span>
        </p>
        <p className="mt-1 text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase">
          Courier Platform
        </p>

        <div className="mt-6 h-px w-24 bg-[#D8E2F0]" aria-hidden="true" />

        <h1 className="mt-5 text-base font-semibold text-slate-800">
          Loading, please wait...
        </h1>
        <p className="mt-1.5 text-sm leading-6 text-slate-500">
          Fetching the latest parcel and branch information.
        </p>

        <div className="mt-6 flex items-center gap-2 rounded-full bg-[#EAF1FF] px-4 py-2 text-xs font-semibold text-[#1746A2]">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          Please wait a moment
        </div>
        <span className="sr-only">Loading</span>
      </div>
    </main>
  );
}
