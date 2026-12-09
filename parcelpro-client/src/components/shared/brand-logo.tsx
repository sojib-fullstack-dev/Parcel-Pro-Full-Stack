import Link from "next/link";
import { PackageCheck } from "lucide-react";
import { cn } from "cn";

interface BrandLogoProps {
  variant?: "light" | "dark";
  href?: string;
  className?: string;
}

export function BrandLogo({
  variant = "light",
  href = "#home",
  className,
}: BrandLogoProps) {
  const isDarkSurface = variant === "dark";

  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg",
        className
      )}
    >
      <span className="flex size-9 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm shadow-teal-600/25 transition-transform duration-200 group-hover:scale-105">
        <PackageCheck className="size-5" aria-hidden="true" />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "text-lg font-bold tracking-tight",
            isDarkSurface ? "text-white" : "text-slate-900"
          )}
        >
          Parcel<span className="text-teal-600">Pro</span>
        </span>
        <span
          className={cn(
            "text-[10px] font-medium tracking-wider uppercase",
            isDarkSurface ? "text-slate-400" : "text-slate-500"
          )}
        >
          Courier Platform
        </span>
      </span>
    </Link>
  );
}

