"use client";

import { type FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Info, Loader2, Mail } from "lucide-react";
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

export function LoginForm() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isPending) {
    return (
      <AuthCard
        title="Welcome back"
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
        description="Your ParcelPro session is currently active."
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

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    if (!password) {
      setErrorMessage("Please enter your password.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await authClient.signIn.email({
        email: trimmedEmail,
        password,
        rememberMe,
      });

      if (result.error) {
        const message =
          result.error.message ||
          "Invalid email or password. Please try again.";

        setErrorMessage(message);
        toast.error(message);
        return;
      }

      toast.success("Logged in successfully.");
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
      title="Welcome back"
      description="Sign in to your ParcelPro account to manage and track parcels."
      footer={
        <p>
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            className="font-semibold text-teal-600 hover:text-teal-700 hover:underline"
          >
            Create an account
          </Link>
        </p>
      }
    >
      <div className="space-y-5">
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label
              htmlFor="login-email"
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
                id="login-email"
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
            <div className="flex items-center justify-between gap-2">
              <Label
                htmlFor="login-password"
                className="text-sm font-semibold text-slate-800"
              >
                Password
              </Label>
              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  setInfoMessage("Forgot password is Coming Soon.");
                }}
                className="text-xs font-medium text-teal-600 hover:text-teal-700 hover:underline"
              >
                Forgot password? (Coming Soon)
              </button>
            </div>
            <PasswordInput
              id="login-password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="h-11 border-slate-200 bg-slate-50/70 text-slate-900 focus-visible:bg-white"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              id="remember-me"
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="size-4 rounded border-slate-300 accent-teal-600"
            />
            <Label
              htmlFor="remember-me"
              className="cursor-pointer text-sm font-normal text-slate-600"
            >
              Remember me
            </Label>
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
            {isSubmitting ? "Signing in..." : "Login"}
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
          label="Login with Google"
          onClick={() => {
            setErrorMessage(null);
            setInfoMessage("Google Authentication is Coming Soon.");
          }}
        />
      </div>
    </AuthCard>
  );
}

