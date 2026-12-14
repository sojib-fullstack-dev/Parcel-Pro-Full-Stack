import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "cn";

type StatTone = "teal" | "blue" | "amber" | "rose" | "slate";

const TONE_STYLES: Record<
  StatTone,
  { iconBox: string; icon: string }
> = {
  teal: {
    iconBox: "bg-teal-50 ring-1 ring-teal-100",
    icon: "text-teal-600",
  },
  blue: {
    iconBox: "bg-sky-50 ring-1 ring-sky-100",
    icon: "text-sky-600",
  },
  amber: {
    iconBox: "bg-amber-50 ring-1 ring-amber-100",
    icon: "text-amber-600",
  },
  rose: {
    iconBox: "bg-rose-50 ring-1 ring-rose-100",
    icon: "text-rose-600",
  },
  slate: {
    iconBox: "bg-slate-100 ring-1 ring-slate-200",
    icon: "text-slate-600",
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
    <Card className="bg-white">
      <CardContent className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            {label}
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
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
