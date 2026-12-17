"use client";

import { useEffect, useState } from "react";
import {
  Clock3,
  CreditCard,
  History,
  Loader2,
  MapPin,
  Package,
  PackageCheck,
  Phone,
  UserRound,
} from "lucide-react";

import { OperatorParcelActions } from "@/components/dashboard/operator/operator-parcel-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  type OperatorBranch,
  type OperatorParcel,
  fetchOperatorParcel,
} from "@/lib/operator";
import {
  type ParcelContact,
  formatParcelDate,
  formatTaka,
  getParcelPaymentLabel,
  getParcelPaymentStatusLabel,
  getParcelStatusBadgeClass,
  getParcelStatusLabel,
} from "@/lib/parcels";

interface OperatorParcelDetailsProps {
  parcelId: string;
}

function formatDateTime(value?: string | null): string {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Dhaka",
  });
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <span className="shrink-0 text-slate-500">{label}</span>
      <span className="text-right font-medium text-slate-900">{value}</span>
    </div>
  );
}

function ContactCard({
  title,
  contact,
}: {
  title: string;
  contact: ParcelContact;
}) {
  return (
    <Card className="bg-white">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <UserRound className="size-4 text-teal-600" aria-hidden="true" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <DetailRow label="Name" value={contact.name} />
        <DetailRow label="Phone" value={contact.phone} />
        <DetailRow label="Address" value={contact.address} />
        <DetailRow
          label="Area"
          value={`${contact.area}, ${contact.district}`}
        />
      </CardContent>
    </Card>
  );
}

function BranchCard({
  label,
  branch,
  fallbackDistrict,
}: {
  label: string;
  branch: OperatorBranch | null;
  fallbackDistrict: string;
}) {
  return (
    <Card className="bg-white">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <MapPin className="size-4 text-teal-600" aria-hidden="true" />
          {label}
        </CardTitle>
        {branch && (
          <CardDescription className="font-mono text-xs">
            {branch.branchCode}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        <DetailRow label="Branch" value={branch?.name ?? fallbackDistrict} />
        {branch && (
          <>
            <DetailRow label="Address" value={branch.address} />
            <DetailRow
              label="Area"
              value={`${branch.area}, ${branch.district}`}
            />
            <DetailRow label="Phone" value={branch.phone} />
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function OperatorParcelDetails({ parcelId }: OperatorParcelDetailsProps) {
  const [parcel, setParcel] = useState<OperatorParcel | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await fetchOperatorParcel(parcelId);

        if (!cancelled) {
          setParcel(data);
          setError(null);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load this parcel."
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [parcelId, reloadToken]);

  const reload = () => {
    setReloadToken((token) => token + 1);
  };

  const retry = () => {
    setIsLoading(true);
    setError(null);
    reload();
  };

  if (isLoading && !parcel) {
    return (
      <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        Loading parcel details...
      </div>
    );
  }

  if (!parcel) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
      >
        <p className="font-semibold">Could not load parcel</p>
        <p className="mt-1">
          {error || "This parcel is not available at your branch."}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={retry}
          className="mt-3 border-rose-200 bg-white text-rose-700 hover:bg-rose-100"
        >
          Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{error}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={retry}
            className="w-fit border-rose-200 bg-white text-rose-700 hover:bg-rose-100"
          >
            Try again
          </Button>
        </div>
      )}

      <Card className="bg-white">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle className="flex flex-wrap items-center gap-2 text-lg">
              <span className="font-mono text-base text-slate-900 sm:text-lg">
                {parcel.trackingId}
              </span>
              <Badge
                variant="secondary"
                className={getParcelStatusBadgeClass(parcel.status)}
              >
                {getParcelStatusLabel(parcel.status)}
              </Badge>
            </CardTitle>
            <CardDescription className="mt-1">
              Booked on {formatParcelDate(parcel.createdAt ?? undefined)}
            </CardDescription>
          </div>

          <div className="rounded-xl border border-teal-100 bg-teal-50 px-4 py-2 text-left sm:text-right">
            <p className="text-[11px] font-semibold tracking-wider text-teal-700 uppercase">
              {parcel.paymentType === "COD"
                ? "COD amount due"
                : "Total payable"}
            </p>
            <p className="text-lg font-semibold text-teal-800">
              {formatTaka(parcel.totalPayable)}
            </p>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 p-3">
              <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <CreditCard className="size-3.5" aria-hidden="true" />
                Payment method
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {getParcelPaymentLabel(parcel.paymentType)}
              </p>
              <p className="text-xs text-slate-500">
                {getParcelPaymentStatusLabel(parcel.paymentStatus)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-3">
              <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Package className="size-3.5" aria-hidden="true" />
                Weight
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {parcel.weightKg} kg
              </p>
              <p className="text-xs text-slate-500">
                {parcel.chargeableWeightKg} kg chargeable
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-3">
              <p className="text-xs font-medium text-slate-500">
                Delivery charge
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {formatTaka(parcel.deliveryCharge)}
              </p>
              {parcel.paymentType === "COD" && (
                <p className="text-xs text-slate-500">
                  Collected: {formatTaka(parcel.codCollectedAmount)}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 p-3">
              <p className="text-xs font-medium text-slate-500">
                Parcel description
              </p>
              <p className="mt-1 text-sm font-medium text-slate-900">
                {parcel.description}
              </p>
            </div>
          </div>

          <div className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm sm:grid-cols-2">
            <p className="text-slate-600">
              <span className="font-medium text-slate-800">Route:</span>{" "}
              {parcel.originBranch?.name ?? parcel.originDistrict} →{" "}
              {parcel.destinationBranch?.name ?? parcel.destinationDistrict}
            </p>
            <p className="text-slate-600 sm:text-right">
              <span className="font-medium text-slate-800">Last update:</span>{" "}
              {formatDateTime(parcel.lastStatusAt ?? parcel.updatedAt)}
            </p>
          </div>

          {parcel.deliveryAttempts > 0 && (
            <div
              role="status"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              <p className="font-semibold">
                {parcel.deliveryAttempts}{" "}
                {parcel.deliveryAttempts === 1
                  ? "failed delivery attempt"
                  : "failed delivery attempts"}
              </p>
              <p className="mt-1 text-xs text-rose-700">
                {parcel.lastDeliveryAttemptReason
                  ? `Last reason: ${parcel.lastDeliveryAttemptReason}`
                  : "No reason recorded."}
                {" · "}
                {formatDateTime(parcel.lastDeliveryAttemptAt)}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <OperatorParcelActions parcel={parcel} onUpdated={reload} />

      {parcel.delivery && (
        <Card className="bg-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <PackageCheck className="size-4 text-teal-600" aria-hidden="true" />
              Delivery confirmation
            </CardTitle>
            <CardDescription>
              Handover details recorded at delivery.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <DetailRow
              label="Delivered at"
              value={formatDateTime(parcel.delivery.deliveredAt)}
            />
            <DetailRow
              label="Received by"
              value={`${parcel.delivery.receivedByName} (${parcel.delivery.receivedByRelation})`}
            />
            <DetailRow
              label="Delivered by"
              value={parcel.delivery.deliveredByName || "—"}
            />
            <DetailRow
              label="COD collected"
              value={
                parcel.paymentType === "COD"
                  ? formatTaka(parcel.codCollectedAmount)
                  : "Prepaid — no cash"
              }
            />
            {parcel.delivery.note && (
              <div className="sm:col-span-2">
                <DetailRow label="Note" value={parcel.delivery.note} />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card className="bg-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <History className="size-4 text-teal-600" aria-hidden="true" />
            Tracking timeline
          </CardTitle>
          <CardDescription>
            Branch-verified checkpoints for this parcel.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {parcel.timeline && parcel.timeline.length > 0 ? (
            <ol className="space-y-0">
              {[...parcel.timeline].reverse().map((event, index) => {
                const isLatest = index === 0;

                return (
                  <li
                    key={`${event.status}-${event.occurredAt}-${index}`}
                    className="relative flex gap-4 pb-5 last:pb-0"
                  >
                    <div className="flex flex-col items-center">
                      <span
                        className={`mt-1 size-3 shrink-0 rounded-full ring-4 ${
                          isLatest
                            ? "bg-teal-600 ring-teal-50"
                            : "bg-slate-300 ring-slate-50"
                        }`}
                      />
                      {index < parcel.timeline!.length - 1 && (
                        <span className="mt-1 w-px flex-1 bg-slate-200" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900">
                          {getParcelStatusLabel(event.status)}
                        </p>
                        {isLatest && (
                          <Badge
                            variant="secondary"
                            className="bg-teal-50 text-teal-700"
                          >
                            Latest
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-slate-600">
                        {event.message}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <MapPin className="size-3" aria-hidden="true" />
                          {event.location}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock3 className="size-3" aria-hidden="true" />
                          {formatDateTime(event.occurredAt)}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="text-sm text-slate-500">
              No tracking updates have been recorded yet.
            </p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <BranchCard
          label="Origin branch"
          branch={parcel.originBranch}
          fallbackDistrict={parcel.originDistrict}
        />
        <BranchCard
          label="Destination branch"
          branch={parcel.destinationBranch}
          fallbackDistrict={parcel.destinationDistrict}
        />
        <ContactCard title="Sender" contact={parcel.sender} />
        <ContactCard title="Receiver" contact={parcel.receiver} />
      </div>

      <p className="flex items-center gap-1.5 text-xs text-slate-500">
        <Phone className="size-3.5" aria-hidden="true" />
        Contact the receiver before starting a delivery run.
      </p>
    </div>
  );
}
