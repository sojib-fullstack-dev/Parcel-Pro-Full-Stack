import { Badge } from "@/components/ui/badge";
import { cn } from "cn";

interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
  align?: "left" | "center";
  className?: string;
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  align = "left",
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3.5",
        align === "center"
          ? "mx-auto max-w-2xl items-center text-center"
          : "max-w-3xl items-start text-left",
        className
      )}
    >
      <Badge
        variant="secondary"
        className="border border-[#C9D9FF] bg-[#EAF1FF] px-3 py-1 text-xs font-semibold text-[#2453B5]"
      >
        {eyebrow}
      </Badge>
      <h2 className="text-[2rem] font-semibold leading-tight tracking-[-0.05em] text-slate-900 sm:text-[2.5rem]">
        {title}
      </h2>
      <p className="max-w-2xl text-base leading-7 text-slate-600">
        {description}
      </p>
    </div>
  );
}

