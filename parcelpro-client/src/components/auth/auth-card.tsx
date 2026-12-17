import type { ReactNode } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface AuthCardProps {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthCard({
  title,
  description,
  children,
  footer,
}: AuthCardProps) {
  return (
    <Card className="w-full max-w-md border-slate-200 bg-white shadow-[0_24px_64px_-36px_rgba(20,41,71,0.32)]">
      <CardHeader className="space-y-2 px-7 pt-8 pb-2 text-left sm:px-8 sm:pt-9">
        <CardTitle className="text-[1.8rem] font-semibold tracking-[-0.05em] text-slate-900">
          {title}
        </CardTitle>
        <CardDescription className="text-sm leading-6 text-slate-600">
          {description}
        </CardDescription>
      </CardHeader>

      <CardContent className="px-7 pt-5 pb-8 sm:px-8">{children}</CardContent>

      {footer && (
        <CardFooter className="justify-start border-t border-slate-100 bg-slate-50/70 px-7 py-4 text-sm text-slate-600 sm:px-8">
          {footer}
        </CardFooter>
      )}
    </Card>
  );
}

