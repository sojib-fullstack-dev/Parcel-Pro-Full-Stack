"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, LogOut } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";

interface SignedInNoticeProps {
  name: string;
  email: string;
  role?: string | null;
}

export function SignedInNotice({ name, email, role }: SignedInNoticeProps) {
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      const result = await authClient.signOut();

      if (result.error) {
        toast.error(
          result.error.message || "Could not sign out. Please try again."
        );
        return;
      }

      toast.success("Signed out successfully.");
    } catch {
      toast.error("Unable to sign out. Please check your connection.");
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <div className="space-y-5 text-center">
      <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-teal-50 text-teal-600 ring-1 ring-teal-200">
        <CheckCircle2 className="size-6" aria-hidden="true" />
      </div>

      <div className="space-y-1.5">
        <p className="text-base font-semibold text-slate-900">{name}</p>
        <p className="text-sm text-slate-600">{email}</p>
        {role && (
          <div className="pt-1">
            <Badge className="bg-teal-50 text-teal-700 hover:bg-teal-50">
              Role: {role}
            </Badge>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
        <Button
          size="lg"
          className="h-11 flex-1 rounded-xl bg-teal-600 text-white hover:bg-teal-700"
          render={<Link href="/" />}
        >
          Back to Home
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          disabled={isSigningOut}
          onClick={handleSignOut}
          className="h-11 flex-1 gap-2 rounded-xl border-slate-200 text-slate-700 hover:bg-slate-50"
        >
          {isSigningOut ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <LogOut className="size-4" aria-hidden="true" />
          )}
          Sign Out
        </Button>
      </div>
    </div>
  );
}

