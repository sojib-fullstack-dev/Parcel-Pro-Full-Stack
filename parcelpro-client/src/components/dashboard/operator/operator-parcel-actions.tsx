"use client";

import { type FormEvent, useState } from "react";
import {
  Banknote,
  Inbox,
  type LucideIcon,
  Loader2,
  MapPin,
  PackageCheck,
  PackageX,
  Send,
  Truck,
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
  type OperatorParcel,
  arriveOperatorParcel,
  deliverOperatorParcel,
  deliveryFailedOperatorParcel,
  dispatchOperatorParcel,
  outForDeliveryOperatorParcel,
  receiveOperatorParcel,
} from "@/lib/operator";
import {
  formatTaka,
  getParcelPaymentStatusLabel,
} from "@/lib/parcels";

interface OperatorParcelActionsProps {
  parcel: OperatorParcel;
  onUpdated: () => void;
}

function ActionError({ message }: { message: string | null }) {
  if (!message) {
    return null;
  }

  return (
    <p
      role="alert"
      className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
    >
      {message}
    </p>
  );
}

function NoteOnlyAction({
  title,
  description,
  buttonLabel,
  icon: Icon,
  action,
  successMessage,
  onUpdated,
}: {
  title: string;
  description: string;
  buttonLabel: string;
  icon: LucideIcon;
  action: (note?: string) => Promise<unknown>;
  successMessage: string;
  onUpdated: () => void;
}) {
  const [note, setNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setActionError(null);

    try {
      await action(note.trim() || undefined);
      setNote("");
      toast.success(successMessage);
      onUpdated();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Could not complete this action."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="bg-white">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Icon className="size-4 text-teal-600" aria-hidden="true" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor={`${title.toLowerCase().replace(/\s+/g, "-")}-note`}>
              Note (optional)
            </Label>
            <Input
              id={`${title.toLowerCase().replace(/\s+/g, "-")}-note`}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={300}
              placeholder="Add a short internal note"
              className="h-9 border-slate-200 bg-white"
            />
          </div>

          <ActionError message={actionError} />

          <Button type="submit" disabled={isSubmitting} className="gap-1.5">
            {isSubmitting && (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            )}
            {isSubmitting ? "Saving..." : buttonLabel}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function DispatchAction({
  parcel,
  onUpdated,
}: {
  parcel: OperatorParcel;
  onUpdated: () => void;
}) {
  const [note, setNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const destination = parcel.destinationBranch;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setActionError(null);

    try {
      await dispatchOperatorParcel(parcel.id, {
        toBranchId: parcel.destinationBranchId,
        note: note.trim() || undefined,
      });
      setNote("");
      toast.success("Parcel dispatched to the destination branch.");
      onUpdated();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Could not dispatch this parcel."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="bg-white">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Send className="size-4 text-teal-600" aria-hidden="true" />
          Dispatch to destination branch
        </CardTitle>
        <CardDescription>
          Parcels are routed directly to their destination branch.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm">
            <p className="text-xs font-medium text-slate-500">
              Destination branch
            </p>
            <p className="mt-0.5 font-semibold text-slate-900">
              {destination
                ? `${destination.name} (${destination.branchCode})`
                : "Destination branch unavailable"}
            </p>
            {destination && (
              <p className="text-xs text-slate-500">
                {destination.area}, {destination.district}
              </p>
            )}
            {destination?.isActive === false && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                This destination branch is inactive. Contact an administrator.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="dispatch-note">Note (optional)</Label>
            <Input
              id="dispatch-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={300}
              placeholder="Van number, driver details or handover note"
              className="h-9 border-slate-200 bg-white"
            />
          </div>

          <ActionError message={actionError} />

          <Button
            type="submit"
            disabled={isSubmitting || !destination}
            className="gap-1.5"
          >
            {isSubmitting && (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            )}
            {isSubmitting ? "Dispatching..." : "Dispatch parcel"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function DeliverAction({
  parcel,
  onUpdated,
}: {
  parcel: OperatorParcel;
  onUpdated: () => void;
}) {
  const isCod = parcel.paymentType === "COD";
  const [receivedByName, setReceivedByName] = useState("");
  const [receivedByRelation, setReceivedByRelation] = useState("");
  const [note, setNote] = useState("");
  const [tendered, setTendered] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const tenderedNumber = Number(tendered);
  const hasTendered = tendered.trim() !== "" && Number.isFinite(tenderedNumber);
  const changeAmount = hasTendered ? tenderedNumber - parcel.totalPayable : 0;
  const isShort = hasTendered && changeAmount < 0;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionError(null);

    if (!receivedByName.trim()) {
      setActionError("Enter the name of the person receiving the parcel.");
      return;
    }

    if (!receivedByRelation.trim()) {
      setActionError("Enter the receiver's relation (for example Self).");
      return;
    }

    if (isCod) {
      if (!hasTendered || !Number.isInteger(tenderedNumber) || tenderedNumber < 0) {
        setActionError("Enter the cash amount tendered by the receiver.");
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const result = await deliverOperatorParcel(parcel.id, {
        receivedByName: receivedByName.trim(),
        receivedByRelation: receivedByRelation.trim(),
        note: note.trim() || undefined,
        ...(isCod ? { cod: { tenderedAmount: tenderedNumber } } : {}),
      });

      toast.success(
        isCod
          ? `Delivered. COD collected: ${formatTaka(parcel.totalPayable)}. Change returned: ${formatTaka(result.changeAmount)}.`
          : "Parcel delivered successfully."
      );
      setReceivedByName("");
      setReceivedByRelation("");
      setNote("");
      setTendered("");
      onUpdated();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Could not complete the delivery."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="bg-white">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <PackageCheck className="size-4 text-teal-600" aria-hidden="true" />
          Complete delivery
        </CardTitle>
        <CardDescription>
          Record who received the parcel and confirm the payment.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="deliver-received-by">Receiver name</Label>
              <Input
                id="deliver-received-by"
                value={receivedByName}
                onChange={(event) => setReceivedByName(event.target.value)}
                required
                maxLength={80}
                placeholder={parcel.receiver.name || "Full name"}
                className="h-9 border-slate-200 bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="deliver-relation">Relation to receiver</Label>
              <Input
                id="deliver-relation"
                value={receivedByRelation}
                onChange={(event) => setReceivedByRelation(event.target.value)}
                required
                maxLength={50}
                placeholder="Self, Brother, Spouse..."
                className="h-9 border-slate-200 bg-white"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="deliver-note">Note (optional)</Label>
            <Input
              id="deliver-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={300}
              placeholder="Any handover note"
              className="h-9 border-slate-200 bg-white"
            />
          </div>

          {isCod ? (
            <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3">
              <div className="flex items-start gap-2">
                <Banknote
                  className="mt-0.5 size-4 shrink-0 text-amber-700"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-semibold text-amber-900">
                    Cash on Delivery: collect {formatTaka(parcel.totalPayable)}
                  </p>
                  <p className="text-xs text-amber-800">
                    Payment status:{" "}
                    {getParcelPaymentStatusLabel(parcel.paymentStatus)}. The
                    parcel cannot be delivered for less than this amount.
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="deliver-tendered">Cash tendered (৳)</Label>
                <Input
                  id="deliver-tendered"
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  value={tendered}
                  onChange={(event) => setTendered(event.target.value)}
                  placeholder={String(parcel.totalPayable)}
                  className="h-9 border-amber-200 bg-white"
                />
                {tendered.trim() !== "" && !hasTendered && (
                  <p className="text-xs text-rose-600">
                    Enter a valid cash amount.
                  </p>
                )}
                {hasTendered && isShort && (
                  <p className="text-xs font-medium text-rose-600">
                    Insufficient cash — {formatTaka(Math.abs(changeAmount))} short.
                  </p>
                )}
                {hasTendered && !isShort && (
                  <p className="text-xs font-medium text-emerald-700">
                    Change to return: {formatTaka(changeAmount)}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700">
              Prepaid parcel — payment status is{" "}
              <span className="font-semibold">
                {getParcelPaymentStatusLabel(parcel.paymentStatus)}
              </span>
              . No cash is collected at delivery.
            </div>
          )}

          <ActionError message={actionError} />

          <Button type="submit" disabled={isSubmitting} className="gap-1.5">
            {isSubmitting && (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            )}
            {isSubmitting
              ? "Completing delivery..."
              : isCod
                ? "Deliver and collect cash"
                : "Mark as delivered"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function FailedDeliveryAction({
  parcel,
  onUpdated,
}: {
  parcel: OperatorParcel;
  onUpdated: () => void;
}) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionError(null);

    if (!reason.trim()) {
      setActionError("Enter the reason the delivery failed.");
      return;
    }

    setIsSubmitting(true);

    try {
      await deliveryFailedOperatorParcel(parcel.id, {
        reason: reason.trim(),
        note: note.trim() || undefined,
      });
      setReason("");
      setNote("");
      toast.success(
        "Failed delivery recorded. The parcel is back at the destination branch."
      );
      onUpdated();
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Could not record the failed delivery."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="bg-white">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <PackageX className="size-4 text-rose-600" aria-hidden="true" />
          Delivery failed
        </CardTitle>
        <CardDescription>
          Record why the parcel could not be delivered. It will return to the
          destination branch queue for another attempt.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="failed-reason">Failure reason</Label>
            <Input
              id="failed-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              required
              maxLength={200}
              placeholder="Receiver unreachable, refused, wrong address..."
              className="h-9 border-slate-200 bg-white"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="failed-note">Note (optional)</Label>
            <Input
              id="failed-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={300}
              placeholder="Any extra details for the next attempt"
              className="h-9 border-slate-200 bg-white"
            />
          </div>

          <ActionError message={actionError} />

          <Button
            type="submit"
            variant="outline"
            disabled={isSubmitting}
            className="gap-1.5 border-rose-200 bg-white text-rose-700 hover:bg-rose-100"
          >
            {isSubmitting && (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            )}
            {isSubmitting ? "Saving..." : "Mark delivery failed"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export function OperatorParcelActions({
  parcel,
  onUpdated,
}: OperatorParcelActionsProps) {
  const actions = parcel.availableActions;

  if (actions.length === 0) {
    return (
      <Card className="bg-white">
        <CardContent>
          <p className="text-sm text-slate-600">
            No operator action is available for this parcel in its current
            status.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {actions.includes("receive") && (
        <NoteOnlyAction
          title="Receive at origin"
          description="Confirm the parcel is physically at your origin branch."
          buttonLabel="Receive parcel"
          icon={Inbox}
          action={(note) => receiveOperatorParcel(parcel.id, { note })}
          successMessage="Parcel received at origin branch."
          onUpdated={onUpdated}
        />
      )}

      {actions.includes("dispatch") && (
        <DispatchAction parcel={parcel} onUpdated={onUpdated} />
      )}

      {actions.includes("arrive") && (
        <NoteOnlyAction
          title="Mark arrived at destination"
          description="Confirm this inbound parcel has reached your branch."
          buttonLabel="Mark as arrived"
          icon={MapPin}
          action={(note) => arriveOperatorParcel(parcel.id, { note })}
          successMessage="Parcel marked as arrived at destination branch."
          onUpdated={onUpdated}
        />
      )}

      {actions.includes("out-for-delivery") && (
        <NoteOnlyAction
          title="Start out for delivery"
          description="Move this parcel to the delivery run. The receiver can now be contacted."
          buttonLabel="Mark out for delivery"
          icon={Truck}
          action={(note) => outForDeliveryOperatorParcel(parcel.id, { note })}
          successMessage="Parcel is now out for delivery."
          onUpdated={onUpdated}
        />
      )}

      {actions.includes("deliver") && (
        <DeliverAction parcel={parcel} onUpdated={onUpdated} />
      )}

      {actions.includes("delivery-failed") && (
        <FailedDeliveryAction parcel={parcel} onUpdated={onUpdated} />
      )}
    </div>
  );
}
