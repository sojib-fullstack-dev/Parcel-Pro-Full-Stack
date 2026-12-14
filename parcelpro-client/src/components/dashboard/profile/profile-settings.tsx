"use client";

import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth/client";
import { formatRole } from "@/lib/auth/roles";

interface ProfileSettingsProps {
  user: {
    name: string;
    email: string;
    role?: string | null;
  };
}

export function ProfileSettings({ user }: ProfileSettingsProps) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = name.trim();

    if (trimmedName.length < 2) {
      toast.error("Enter your full name.");
      return;
    }

    if (trimmedName === user.name) {
      toast.info("Your name is already up to date.");
      return;
    }

    setIsSaving(true);

    try {
      const result = await authClient.updateUser({ name: trimmedName });

      if (result.error) {
        toast.error(
          result.error.message || "Could not update your profile."
        );
        return;
      }

      toast.success("Profile updated.");
      router.refresh();
    } catch {
      toast.error("Unable to update your profile. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <Card className="bg-white">
        <CardHeader>
          <CardTitle className="text-lg">Personal details</CardTitle>
          <CardDescription>
            Update the name shown on your ParcelPro account.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="profile-name">Full name</Label>
              <Input
                id="profile-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="name"
                className="h-10 border-slate-200 bg-white text-slate-900"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="profile-email">Email address</Label>
              <Input
                id="profile-email"
                type="email"
                value={user.email}
                readOnly
                disabled
                className="h-10 border-slate-200 bg-slate-50 text-slate-600"
              />
              <p className="text-xs text-slate-500">
                Email changes are handled by account support.
              </p>
            </div>

            <div className="space-y-2">
              <Label>Account role</Label>
              <div>
                <Badge
                  variant="secondary"
                  className="bg-teal-50 text-teal-700"
                >
                  {formatRole(user.role)}
                </Badge>
              </div>
            </div>

            <Button
              type="submit"
              disabled={isSaving}
              className="h-10 gap-2 bg-teal-600 text-sm font-semibold text-white hover:bg-teal-700"
            >
              {isSaving ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="size-4" aria-hidden="true" />
              )}
              {isSaving ? "Saving..." : "Save changes"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="bg-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <ShieldCheck className="size-5 text-teal-600" aria-hidden="true" />
            Account security
          </CardTitle>
          <CardDescription>
            Your account is protected by ParcelPro authentication.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3 text-sm text-slate-600">
          <p>
            Passwords are stored as secure hashes and are never displayed on
            your profile.
          </p>
          <p>
            Sessions expire automatically. Signing out from the dashboard
            revokes access on this device.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
