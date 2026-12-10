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
    <Card className="w-full max-w-md border-slate-200/90 bg-white shadow-xl shadow-slate-200/60">
      <CardHeader className="space-y-1.5 px-6 pt-6 pb-2 text-center">
        <CardTitle className="text-2xl font-bold tracking-tight text-slate-900">
          {title}
        </CardTitle>
        <CardDescription className="text-sm text-slate-600">
          {description}
        </CardDescription>
      </CardHeader>

      <CardContent className="px-6 pt-4 pb-6">{children}</CardContent>

      {footer && (
        <CardFooter className="justify-center border-t border-slate-100 bg-slate-50/70 px-6 py-4 text-sm text-slate-600">
          {footer}
        </CardFooter>
      )}
    </Card>
  );
}

