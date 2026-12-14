import type { Metadata } from "next";

import { RegisterForm } from "@/components/auth/forms/register-form";

export const metadata: Metadata = {
  title: "Create Account | ParcelPro",
  description: "Create a new ParcelPro customer account.",
};

export default function RegisterPage() {
  return <RegisterForm />;
}

