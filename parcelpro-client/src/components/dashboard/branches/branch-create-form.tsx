"use client";

import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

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
import {
  API_URL,
  type ApiErrorBody,
  getBearerToken,
  readApiError,
} from "@/lib/api-client";

const EMPTY_FORM = {
  branchCode: "",
  name: "",
  address: "",
  district: "",
  area: "",
  phone: "",
};

type BranchForm = typeof EMPTY_FORM;

export function BranchCreateForm() {
  const router = useRouter();
  const [form, setForm] = useState<BranchForm>(EMPTY_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = (field: keyof BranchForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const payload = {
      branchCode: form.branchCode.trim().toUpperCase(),
      name: form.name.trim(),
      address: form.address.trim(),
      district: form.district.trim(),
      area: form.area.trim(),
      phone: form.phone.trim(),
    };

    if (Object.values(payload).some((value) => !value)) {
      toast.error("Please fill in all branch details.");
      return;
    }

    setIsSubmitting(true);

    try {
      const token = await getBearerToken();
      const response = await fetch(`${API_URL}/api/v1/branches`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const body = (await response.json().catch(() => null)) as
        | ApiErrorBody
        | null;

      if (!response.ok) {
        toast.error(readApiError(body, "Could not create the branch."));
        return;
      }

      toast.success(`Branch ${payload.branchCode} created.`);
      setForm(EMPTY_FORM);
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not reach the server. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="bg-white">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Building2 className="size-5 text-teal-600" aria-hidden="true" />
          Add branch
        </CardTitle>
        <CardDescription>
          Register a new ParcelPro branch in the network.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="branch-code">Branch code</Label>
            <Input
              id="branch-code"
              value={form.branchCode}
              onChange={(event) =>
                updateField("branchCode", event.target.value)
              }
              placeholder="BR-DHK-06"
              autoComplete="off"
              className="h-10 border-slate-200 bg-white font-mono text-slate-900"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="branch-name">Branch name</Label>
            <Input
              id="branch-name"
              value={form.name}
              onChange={(event) => updateField("name", event.target.value)}
              placeholder="Dhaka North Hub"
              autoComplete="organization"
              className="h-10 border-slate-200 bg-white text-slate-900"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="branch-address">Address</Label>
            <Input
              id="branch-address"
              value={form.address}
              onChange={(event) => updateField("address", event.target.value)}
              placeholder="House 12, Road 5, Uttara"
              autoComplete="street-address"
              className="h-10 border-slate-200 bg-white text-slate-900"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="branch-district">District</Label>
              <Input
                id="branch-district"
                value={form.district}
                onChange={(event) =>
                  updateField("district", event.target.value)
                }
                placeholder="Dhaka"
                autoComplete="address-level1"
                className="h-10 border-slate-200 bg-white text-slate-900"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="branch-area">Area</Label>
              <Input
                id="branch-area"
                value={form.area}
                onChange={(event) => updateField("area", event.target.value)}
                placeholder="Uttara"
                autoComplete="address-level2"
                className="h-10 border-slate-200 bg-white text-slate-900"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="branch-phone">Phone</Label>
            <Input
              id="branch-phone"
              type="tel"
              value={form.phone}
              onChange={(event) => updateField("phone", event.target.value)}
              placeholder="+8801711000000"
              autoComplete="tel"
              className="h-10 border-slate-200 bg-white text-slate-900"
            />
          </div>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-10 w-full gap-2 bg-teal-600 text-sm font-semibold text-white hover:bg-teal-700"
          >
            {isSubmitting ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Plus className="size-4" aria-hidden="true" />
            )}
            {isSubmitting ? "Creating..." : "Create branch"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
