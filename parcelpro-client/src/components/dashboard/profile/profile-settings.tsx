"use client";

import { type ChangeEvent, type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, ShieldCheck, Trash2 } from "lucide-react";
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
import { Separator } from "@/components/ui/separator";
import { authClient } from "@/lib/auth/client";
import { formatRole } from "@/lib/auth/roles";

interface ProfileSettingsProps {
  user: {
    name: string;
    email: string;
    role?: string | null;
    phone?: string | null;
    image?: string | null;
  };
}

const MAX_IMAGE_BYTES = 300 * 1024;
const PHONE_PATTERN = /^\+?[0-9\s-]{6,20}$/;

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function ProfileSettings({ user }: ProfileSettingsProps) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [image, setImage] = useState(user.image ?? "");
  const [isSaving, setIsSaving] = useState(false);

  const initials = getInitials(name);

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Please choose an image smaller than 300 KB.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImage(reader.result);
      }
    };

    reader.onerror = () => {
      toast.error("Could not read that image. Please try another one.");
    };

    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    if (trimmedName.length < 2) {
      toast.error("Enter your full name.");
      return;
    }

    if (trimmedPhone && !PHONE_PATTERN.test(trimmedPhone)) {
      toast.error("Enter a valid phone number.");
      return;
    }

    if (
      trimmedName === user.name &&
      trimmedPhone === (user.phone ?? "") &&
      image === (user.image ?? "")
    ) {
      toast.info("Your profile is already up to date.");
      return;
    }

    setIsSaving(true);

    try {
      const result = await authClient.updateUser({
        name: trimmedName,
        phone: trimmedPhone,
        image: image || null,
      });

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
            Update your name, phone number and profile picture.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              {image ? (
                <span
                  role="img"
                  aria-label="Profile picture preview"
                  className="size-16 shrink-0 rounded-full bg-cover bg-center ring-2 ring-teal-100"
                  style={{ backgroundImage: `url("${image}")` }}
                />
              ) : (
                <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-teal-600 text-lg font-semibold text-white ring-2 ring-teal-100">
                  {initials || "U"}
                </span>
              )}

              <div className="space-y-2">
                <Label htmlFor="profile-image">Profile picture</Label>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    id="profile-image"
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="h-9 max-w-[250px] border-slate-200 bg-white text-sm text-slate-700"
                  />
                  {image && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setImage("")}
                      className="gap-1.5 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                      Remove
                    </Button>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  JPG, PNG or WebP, up to 300 KB.
                </p>
              </div>
            </div>

            <Separator />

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
              <Label htmlFor="profile-phone">Phone number</Label>
              <Input
                id="profile-phone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+8801712345678"
                autoComplete="tel"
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
