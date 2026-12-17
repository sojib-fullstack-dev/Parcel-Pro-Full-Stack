import Link from "next/link";
import type { ComponentPropsWithoutRef } from "react";
import { PackageCheck } from "lucide-react";
import { cn } from "cn";

interface BrandLogoProps
  extends Omit<ComponentPropsWithoutRef<typeof Link>, "href" | "className"> {
  variant?: "light" | "dark";
  href?: string;
  className?: string;
}

export function BrandLogo({
  variant = "light",
  href = "/",
  className,
  ...props
}: BrandLogoProps) {
  const isDarkSurface = variant === "dark";

  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className
      )}
      {...props}
    >
      <span className="relative flex size-10 items-center justify-center rounded-[0.9rem] bg-[#1746A2] text-white shadow-sm shadow-[#102B5D]/25 transition-transform duration-200 group-hover:-rotate-3 group-hover:scale-105">
        <PackageCheck className="size-[1.3rem]" aria-hidden="true" />
        <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-[#F26B4F] ring-2 ring-white" />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "text-[1.05rem] font-bold tracking-[-0.04em]",
            isDarkSurface ? "text-white" : "text-slate-900"
          )}
        >
          Parcel<span className="text-[#F26B4F]">Pro</span>
        </span>
        <span
          className={cn(
            "mt-1 text-[9px] font-semibold tracking-[0.12em] uppercase",
            isDarkSurface ? "text-slate-400" : "text-slate-500"
          )}
        >
          Courier Platform
        </span>
      </span>
    </Link>
  );
}
