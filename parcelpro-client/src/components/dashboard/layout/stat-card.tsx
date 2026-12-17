import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "cn";

type StatTone = "teal" | "blue" | "amber" | "rose" | "slate";

const TONE_STYLES: Record<
  StatTone,
  { iconBox: string; icon: string; edge: string }
> = {
  teal: {
    iconBox: "bg-teal-50 ring-1 ring-teal-100",
    icon: "text-teal-700",
    edge: "border-t-[#2876D2]",
  },
  blue: {
    iconBox: "bg-sky-50 ring-1 ring-sky-100",
    icon: "text-sky-600",
    edge: "border-t-[#5B91F2]",
  },
  amber: {
    iconBox: "bg-amber-50 ring-1 ring-amber-100",
    icon: "text-amber-600",
    edge: "border-t-[#E8A72E]",
  },
  rose: {
    iconBox: "bg-rose-50 ring-1 ring-rose-100",
    icon: "text-rose-600",
    edge: "border-t-[#F26B4F]",
  },
  slate: {
    iconBox: "bg-slate-100 ring-1 ring-slate-200",
    icon: "text-slate-600",
    edge: "border-t-[#8094B2]",
  },
};

interface StatCardProps {
  label: string;
  value: ReactNode;
  hint?: string;
  icon: LucideIcon;
  tone?: StatTone;
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "teal",
}: StatCardProps) {
  const styles = TONE_STYLES[tone];

  return (
    <Card className={cn("border-t-2 bg-white", styles.edge)}>
      <CardContent className="flex items-start justify-between gap-3 p-5 sm:p-5">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-600">
            {label}
          </p>
          <p className="mt-2 text-[1.8rem] font-semibold tracking-[-0.05em] text-slate-900">
            {value}
          </p>
          {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>

        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl",
            styles.iconBox
          )}
        >
          <Icon className={cn("size-5", styles.icon)} aria-hidden="true" />
        </span>
      </CardContent>
    </Card>
  );
}
