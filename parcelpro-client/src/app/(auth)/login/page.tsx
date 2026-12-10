import type { Metadata } from "next";

import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Login | ParcelPro",
  description: "Sign in to your ParcelPro customer account.",
};

export default function LoginPage() {
  return <LoginForm />;
}

