"use client";

import { type FormEvent, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  CreditCard,
  Loader2,
  MapPin,
  Package,
  PackagePlus,
  Scale,
  Truck,
  UserRound,
} from "lucide-react";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { PRICING_RULES } from "@/data/homepage-data";
import { computeRateEstimate } from "@/lib/parcel-pricing";
import { initiateParcelPayment } from "@/lib/parcels";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface BranchOption {
  _id: string;
  branchCode: string;
  name: string;
  district: string;
  area: string;
}

interface ContactInfo {
  name: string;
  phone: string;
  address: string;
  district: string;
  area: string;
}

type PaymentType = "PREPAID" | "COD";

interface BookingForm {
  originBranchId: string;
  destinationBranchId: string;
  sender: ContactInfo;
  receiver: ContactInfo;
  weightKg: string;
  description: string;
  paymentType: PaymentType;
}

interface BookedParcel {
  _id: string;
  trackingId: string;
  originBranchId: string;
  destinationBranchId: string;
  originDistrict: string;
  destinationDistrict: string;
  weightKg: number;
  chargeableWeightKg: number;
  description: string;
  paymentType: PaymentType;
  deliveryCharge: number;
  totalPayable: number;
}

interface ParcelBookingFormProps {
  branches: BranchOption[];
  loadFailed?: boolean;
}

const EMPTY_CONTACT: ContactInfo = {
  name: "",
  phone: "",
  address: "",
  district: "",
  area: "",
};

const EMPTY_FORM: BookingForm = {
  originBranchId: "",
  destinationBranchId: "",
  sender: { ...EMPTY_CONTACT },
  receiver: { ...EMPTY_CONTACT },
  weightKg: "",
  description: "",
  paymentType: "PREPAID",
};

const PAYMENT_LABELS: Record<PaymentType, string> = {
  PREPAID: "Prepaid",
  COD: "Cash on Delivery (COD)",
};

const isComplete = (contact: ContactInfo) =>
  Object.values(contact).every((value) => value.trim().length > 0);

export function ParcelBookingForm({
  branches,
  loadFailed = false,
}: ParcelBookingFormProps) {
  const [form, setForm] = useState<BookingForm>(EMPTY_FORM);
  const [booking, setBooking] = useState<BookedParcel | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isStartingPayment, setIsStartingPayment] = useState(false);

  const originBranch = branches.find(
    (branch) => branch._id === form.originBranchId
  );
  const destinationBranch = branches.find(
    (branch) => branch._id === form.destinationBranchId
  );
  const weightValue = Number(form.weightKg);
  const estimate =
    originBranch &&
    destinationBranch &&
    Number.isFinite(weightValue) &&
    weightValue > 0 &&
    weightValue <= PRICING_RULES.maxWeightKg
      ? computeRateEstimate(
          originBranch.district,
          destinationBranch.district,
          weightValue
        )
      : null;

  const updateContact = (
    party: "sender" | "receiver",
    field: keyof ContactInfo,
    value: string
  ) => {
    setForm((current) => ({
      ...current,
      sender:
        party === "sender"
          ? { ...current.sender, [field]: value }
          : current.sender,
      receiver:
        party === "receiver"
          ? { ...current.receiver, [field]: value }
          : current.receiver,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (
      !form.originBranchId ||
      !form.destinationBranchId ||
      !isComplete(form.sender) ||
      !isComplete(form.receiver) ||
      !form.weightKg.trim() ||
      !form.description.trim()
    ) {
      toast.error("Please fill in all required fields.");
      return;
    }

    if (
      !Number.isFinite(weightValue) ||
      weightValue <= 0 ||
      weightValue > PRICING_RULES.maxWeightKg
    ) {
      toast.error(
        `Parcel weight must be between 0.1 and ${PRICING_RULES.maxWeightKg} kg.`
      );
      return;
    }

    setIsSubmitting(true);

    try {
      // The API expects a Bearer JWT. The auth server creates one from the
      // current Better Auth session cookie.
      const tokenResponse = await fetch(`${API_URL}/api/auth/token`, {
        credentials: "include",
        cache: "no-store",
      });
      const tokenBody = (await tokenResponse.json().catch(() => null)) as {
        token?: string;
      } | null;

      if (!tokenResponse.ok || !tokenBody?.token) {
        toast.error("Could not verify your session. Please sign in again.");
        return;
      }

      const response = await fetch(`${API_URL}/api/v1/parcels`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tokenBody.token}`,
        },
        body: JSON.stringify({
          originBranchId: form.originBranchId,
          destinationBranchId: form.destinationBranchId,
          sender: {
            name: form.sender.name.trim(),
            phone: form.sender.phone.trim(),
            address: form.sender.address.trim(),
            district: form.sender.district.trim(),
            area: form.sender.area.trim(),
          },
          receiver: {
            name: form.receiver.name.trim(),
            phone: form.receiver.phone.trim(),
            address: form.receiver.address.trim(),
            district: form.receiver.district.trim(),
            area: form.receiver.area.trim(),
          },
          weightKg: weightValue,
          description: form.description.trim(),
          paymentType: form.paymentType,
        }),
      });

      const body = (await response.json().catch(() => null)) as {
        message?: string;
        data?: BookedParcel;
      } | null;

      if (!response.ok || !body?.data) {
        toast.error(body?.message || "Could not book the parcel.");
        return;
      }

      setBooking(body.data);
      toast.success(`Parcel booked. Tracking ID: ${body.data.trackingId}`);
    } catch {
      toast.error("Could not reach the server. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBookAnother = () => {
    setBooking(null);
    setForm({
      ...EMPTY_FORM,
      sender: { ...EMPTY_CONTACT },
      receiver: { ...EMPTY_CONTACT },
    });
  };

  const handlePayNow = async () => {
    if (!booking || booking.paymentType !== "PREPAID") {
      return;
    }

    setIsStartingPayment(true);

    try {
      const payment = await initiateParcelPayment(booking._id);
      window.location.assign(payment.gatewayUrl);
    } catch (paymentError) {
      toast.error(
        paymentError instanceof Error
          ? paymentError.message
          : "Could not start the payment. You can try again from My parcels."
      );
      setIsStartingPayment(false);
    }
  };

  if (booking) {
    const bookedOrigin = branches.find(
      (branch) => branch._id === booking.originBranchId
    );
    const bookedDestination = branches.find(
      (branch) => branch._id === booking.destinationBranchId
    );

    return (
      <Card className="bg-white">
        <CardContent className="space-y-5 py-2">
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-600 ring-1 ring-teal-100">
              <CheckCircle2 className="size-6" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Parcel booked successfully
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Keep the tracking ID below. Use it to follow your parcel.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-4">
            <p className="text-xs font-semibold tracking-[0.14em] text-teal-700 uppercase">
              Tracking ID
            </p>
            <p className="mt-1 font-mono text-2xl font-bold break-all text-teal-900">
              {booking.trackingId}
            </p>
          </div>

          <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:justify-between">
              <dt className="text-sm text-slate-500">Route</dt>
              <dd className="text-sm font-semibold text-slate-900">
                {bookedOrigin?.name ?? booking.originDistrict} →{" "}
                {bookedDestination?.name ?? booking.destinationDistrict}
              </dd>
            </div>
            <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:justify-between">
              <dt className="text-sm text-slate-500">Chargeable weight</dt>
              <dd className="text-sm font-semibold text-slate-900">
                {booking.chargeableWeightKg} kg
              </dd>
            </div>
            <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:justify-between">
              <dt className="text-sm text-slate-500">Delivery charge</dt>
              <dd className="text-sm font-semibold text-slate-900">
                {booking.deliveryCharge} BDT
              </dd>
            </div>
            <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:justify-between">
              <dt className="text-sm text-slate-500">Payment method</dt>
              <dd className="text-sm font-semibold text-slate-900">
                {PAYMENT_LABELS[booking.paymentType]}
              </dd>
            </div>
          </dl>

          {booking.paymentType === "PREPAID" ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              This parcel is waiting for online payment. Pay now with
              SSLCommerz, or come back later from{" "}
              <span className="font-semibold">My parcels</span> to retry.
            </p>
          ) : null}

          <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
            Hand over the parcel at the origin branch. Branch staff will check
            it against this booking.
          </p>

          {booking.paymentType === "PREPAID" ? (
            <Button
              type="button"
              onClick={() => void handlePayNow()}
              disabled={isStartingPayment}
              className="h-10 w-full gap-2 bg-teal-600 text-sm font-semibold text-white hover:bg-teal-700"
            >
              {isStartingPayment ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <CreditCard className="size-4" aria-hidden="true" />
              )}
              {isStartingPayment
                ? "Redirecting to SSLCommerz..."
                : `Pay ${booking.totalPayable} BDT now`}
            </Button>
          ) : null}

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              className="h-10 flex-1 gap-2 border-slate-200 text-sm font-semibold"
              render={<Link href="/dashboard/customer/parcels" />}
            >
              <Package className="size-4" aria-hidden="true" />
              View my parcels
            </Button>

            <Button
              type="button"
              onClick={handleBookAnother}
              className="h-10 flex-1 gap-2 bg-teal-600 text-sm font-semibold text-white hover:bg-teal-700"
            >
              <PackagePlus className="size-4" aria-hidden="true" />
              Book another parcel
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <PackagePlus className="size-5 text-teal-600" aria-hidden="true" />
          Book a parcel
        </CardTitle>
        <CardDescription>
          Enter the route and parcel details. The delivery charge is calculated
          automatically.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {loadFailed && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            Could not load branches from the server. Check that the API is
            running, then refresh the page.
          </div>
        )}

        {!loadFailed && branches.length === 0 && (
          <div
            role="alert"
            className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
          >
            No active branches are available for booking right now.
          </div>
        )}

        {branches.length > 0 && (
          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            <div className="space-y-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Truck className="size-4 text-teal-600" aria-hidden="true" />
                Route
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="origin-branch">Origin branch</Label>
                  <Select
                    value={form.originBranchId}
                    onValueChange={(value) => {
                      if (value) {
                        setForm((current) => ({
                          ...current,
                          originBranchId: value,
                        }));
                      }
                    }}
                  >
                    <SelectTrigger
                      id="origin-branch"
                      className="h-10 w-full border-slate-200 bg-white"
                    >
                      <SelectValue placeholder="Select origin branch">
                        {originBranch
                          ? `${originBranch.name} — ${originBranch.district} (${originBranch.branchCode})`
                          : null}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {branches.map((branch) => (
                        <SelectItem key={branch._id} value={branch._id}>
                          {branch.name} — {branch.district} ({branch.branchCode})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="destination-branch">Destination branch</Label>
                  <Select
                    value={form.destinationBranchId}
                    onValueChange={(value) => {
                      if (value) {
                        setForm((current) => ({
                          ...current,
                          destinationBranchId: value,
                        }));
                      }
                    }}
                  >
                    <SelectTrigger
                      id="destination-branch"
                      className="h-10 w-full border-slate-200 bg-white"
                    >
                      <SelectValue placeholder="Select destination branch">
                        {destinationBranch
                          ? `${destinationBranch.name} — ${destinationBranch.district} (${destinationBranch.branchCode})`
                          : null}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {branches.map((branch) => (
                        <SelectItem key={branch._id} value={branch._id}>
                          {branch.name} — {branch.district} ({branch.branchCode})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <Separator />

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3 rounded-xl border border-slate-200 p-4">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <UserRound className="size-4 text-teal-600" aria-hidden="true" />
                  Sender information
                </h3>

                <div className="space-y-2">
                  <Label htmlFor="sender-name">Sender name</Label>
                  <Input
                    id="sender-name"
                    value={form.sender.name}
                    onChange={(event) =>
                      updateContact("sender", "name", event.target.value)
                    }
                    placeholder="Rahim Uddin"
                    autoComplete="name"
                    className="h-10 border-slate-200 bg-white text-slate-900"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="sender-phone">Sender phone</Label>
                  <Input
                    id="sender-phone"
                    type="tel"
                    value={form.sender.phone}
                    onChange={(event) =>
                      updateContact("sender", "phone", event.target.value)
                    }
                    placeholder="+8801712345678"
                    autoComplete="tel"
                    className="h-10 border-slate-200 bg-white text-slate-900"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="sender-address">Sender address</Label>
                  <Input
                    id="sender-address"
                    value={form.sender.address}
                    onChange={(event) =>
                      updateContact("sender", "address", event.target.value)
                    }
                    placeholder="House 12, Road 5, Mirpur"
                    autoComplete="street-address"
                    className="h-10 border-slate-200 bg-white text-slate-900"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="sender-district">Sender district</Label>
                    <Input
                      id="sender-district"
                      value={form.sender.district}
                      onChange={(event) =>
                        updateContact("sender", "district", event.target.value)
                      }
                      placeholder="Dhaka"
                      className="h-10 border-slate-200 bg-white text-slate-900"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="sender-area">Sender area</Label>
                    <Input
                      id="sender-area"
                      value={form.sender.area}
                      onChange={(event) =>
                        updateContact("sender", "area", event.target.value)
                      }
                      placeholder="Mirpur"
                      className="h-10 border-slate-200 bg-white text-slate-900"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-slate-200 p-4">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <MapPin className="size-4 text-teal-600" aria-hidden="true" />
                  Receiver information
                </h3>

                <div className="space-y-2">
                  <Label htmlFor="receiver-name">Receiver name</Label>
                  <Input
                    id="receiver-name"
                    value={form.receiver.name}
                    onChange={(event) =>
                      updateContact("receiver", "name", event.target.value)
                    }
                    placeholder="Karim Ahmed"
                    autoComplete="off"
                    className="h-10 border-slate-200 bg-white text-slate-900"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="receiver-phone">Receiver phone</Label>
                  <Input
                    id="receiver-phone"
                    type="tel"
                    value={form.receiver.phone}
                    onChange={(event) =>
                      updateContact("receiver", "phone", event.target.value)
                    }
                    placeholder="+8801812345678"
                    autoComplete="off"
                    className="h-10 border-slate-200 bg-white text-slate-900"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="receiver-address">Receiver address</Label>
                  <Input
                    id="receiver-address"
                    value={form.receiver.address}
                    onChange={(event) =>
                      updateContact("receiver", "address", event.target.value)
                    }
                    placeholder="Agrabad, Chattogram"
                    autoComplete="off"
                    className="h-10 border-slate-200 bg-white text-slate-900"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="receiver-district">Receiver district</Label>
                    <Input
                      id="receiver-district"
                      value={form.receiver.district}
                      onChange={(event) =>
                        updateContact(
                          "receiver",
                          "district",
                          event.target.value
                        )
                      }
                      placeholder="Chattogram"
                      className="h-10 border-slate-200 bg-white text-slate-900"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="receiver-area">Receiver area</Label>
                    <Input
                      id="receiver-area"
                      value={form.receiver.area}
                      onChange={(event) =>
                        updateContact("receiver", "area", event.target.value)
                      }
                      placeholder="Agrabad"
                      className="h-10 border-slate-200 bg-white text-slate-900"
                    />
                  </div>
                </div>
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Scale className="size-4 text-teal-600" aria-hidden="true" />
                Parcel details
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="parcel-weight">Parcel weight (kg)</Label>
                  <Input
                    id="parcel-weight"
                    type="number"
                    step="0.1"
                    min="0.1"
                    max={PRICING_RULES.maxWeightKg}
                    value={form.weightKg}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        weightKg: event.target.value,
                      }))
                    }
                    placeholder="e.g. 2.4"
                    className="h-10 border-slate-200 bg-white text-slate-900"
                  />
                  <p className="text-xs text-slate-500">
                    Maximum {PRICING_RULES.maxWeightKg} kg per parcel.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="payment-method">Payment method</Label>
                  <Select
                    value={form.paymentType}
                    onValueChange={(value) => {
                      if (value === "PREPAID" || value === "COD") {
                        setForm((current) => ({
                          ...current,
                          paymentType: value,
                        }));
                      }
                    }}
                  >
                    <SelectTrigger
                      id="payment-method"
                      className="h-10 w-full border-slate-200 bg-white"
                    >
                      <SelectValue placeholder="Select payment method">
                        {PAYMENT_LABELS[form.paymentType]}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PREPAID">Prepaid</SelectItem>
                      <SelectItem value="COD">
                        Cash on Delivery (COD)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="parcel-description">Parcel description</Label>
                <textarea
                  id="parcel-description"
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  rows={3}
                  maxLength={500}
                  placeholder="e.g. University certificates"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2 rounded-xl bg-slate-900 px-4 py-4 text-white sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                  Estimated delivery charge
                </p>
                <p className="mt-1 text-2xl font-extrabold tracking-tight">
                  {estimate ? `${estimate.totalBdt} BDT` : "—"}
                </p>
              </div>
              <p className="text-xs text-slate-300">
                {estimate
                  ? `${estimate.routeType} · ${estimate.chargeableKg} kg chargeable`
                  : "Select both branches and enter a valid weight."}
              </p>
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-10 w-full gap-2 bg-teal-600 text-sm font-semibold text-white hover:bg-teal-700"
            >
              {isSubmitting ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <PackagePlus className="size-4" aria-hidden="true" />
              )}
              {isSubmitting ? "Booking parcel..." : "Confirm booking"}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
