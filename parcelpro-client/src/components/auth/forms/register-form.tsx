"use client";

import { type FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Info, Loader2, Mail, User } from "lucide-react";
import { toast } from "sonner";

import { AuthCard } from "@/components/auth/auth-card";
import { GoogleAuthButton } from "@/components/auth/forms/google-auth-button";
import { PasswordInput } from "@/components/auth/forms/password-input";
import { SignedInNotice } from "@/components/auth/signed-in-notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { authClient } from "@/lib/auth/client";
import { dashboardPathForRole } from "@/lib/auth/roles";

export function RegisterForm() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isPending) {
    return (
      <AuthCard
        title="Create your account"
        description="Checking your current session..."
      >
        <div className="flex items-center justify-center py-8 text-slate-500">
          <Loader2 className="size-6 animate-spin text-teal-600" />
        </div>
      </AuthCard>
    );
  }

  if (session?.user) {
    return (
      <AuthCard
        title="You are signed in"
        description="Your ParcelPro account is already active."
      >
        <SignedInNotice
          name={session.user.name}
          email={session.user.email}
          role={session.user.role}
        />
      </AuthCard>
    );
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      setErrorMessage("Please enter your full name (at least 2 characters).");
      return;
    }

    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      setErrorMessage("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      // Role is never sent from the client; the backend assigns CUSTOMER automatically.
      const result = await authClient.signUp.email({
        name: trimmedName,
        email: trimmedEmail,
        password,
      });

      if (result.error) {
        const message =
          result.error.message ||
          "Could not create your account. Please try again.";

        setErrorMessage(message);
        toast.error(message);
        return;
      }

      toast.success("Account created successfully. Welcome!");
      router.replace(dashboardPathForRole(result.data?.user?.role));
      router.refresh();
    } catch {
      const message =
        "Unable to reach the authentication server. Please check that the backend is running.";

      setErrorMessage(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthCard
      title="Create your account"
      description="Register as a ParcelPro customer to book and track your shipments."
      footer={
        <p>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-teal-600 hover:text-teal-700 hover:underline"
          >
            Login
          </Link>
        </p>
      }
    >
      <div className="space-y-5">
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label
              htmlFor="register-name"
              className="text-sm font-semibold text-slate-800"
            >
              Full Name
            </Label>
            <div className="relative">
              <User
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <Input
                id="register-name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Rahim Uddin"
                className="h-11 border-slate-200 bg-slate-50/70 pl-10 text-slate-900 focus-visible:bg-white"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label
              htmlFor="register-email"
              className="text-sm font-semibold text-slate-800"
            >
              Email Address
            </Label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <Input
                id="register-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-11 border-slate-200 bg-slate-50/70 pl-10 text-slate-900 focus-visible:bg-white"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label
              htmlFor="register-password"
              className="text-sm font-semibold text-slate-800"
            >
              Password
            </Label>
            <PasswordInput
              id="register-password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="h-11 border-slate-200 bg-slate-50/70 text-slate-900 focus-visible:bg-white"
            />
          </div>

          <div className="space-y-2">
            <Label
              htmlFor="register-confirm-password"
              className="text-sm font-semibold text-slate-800"
            >
              Confirm Password
            </Label>
            <PasswordInput
              id="register-confirm-password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              className="h-11 border-slate-200 bg-slate-50/70 text-slate-900 focus-visible:bg-white"
            />
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              <AlertCircle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <span>{errorMessage}</span>
            </div>
          )}

          {infoMessage && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-xl bg-teal-50 px-3.5 py-2.5 text-xs font-medium text-teal-800"
            >
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{infoMessage}</span>
            </div>
          )}

          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting}
            className="h-11 w-full gap-2 rounded-xl bg-teal-600 text-sm font-semibold text-white shadow-sm shadow-teal-600/20 hover:bg-teal-700"
          >
            {isSubmitting && (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            )}
            {isSubmitting ? "Creating account..." : "Create Account"}
          </Button>
        </form>

        <div className="relative flex items-center py-1">
          <Separator className="flex-1 bg-slate-200" />
          <span className="px-3 text-xs font-medium tracking-wider text-slate-400 uppercase">
            Or continue with
          </span>
          <Separator className="flex-1 bg-slate-200" />
        </div>

        <GoogleAuthButton
          label="Continue with Google"
          onClick={() => {
            setErrorMessage(null);
            setInfoMessage("Google Authentication is Coming Soon.");
          }}
        />
      </div>
    </AuthCard>
  );
}

