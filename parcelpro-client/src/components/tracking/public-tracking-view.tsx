"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Loader2,
  MapPin,
  Package,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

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
  getParcelStatusBadgeClass,
  getParcelStatusLabel,
} from "@/lib/parcels";
import {
  type PublicTrackingData,
  fetchPublicTracking,
} from "@/lib/tracking";

interface PublicTrackingViewProps {
  trackingId: string;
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

function formatDate(value?: string | null): string {
  if (!value) {
    return "Not available yet";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available yet";
  }

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  });
}

export function PublicTrackingView({ trackingId }: PublicTrackingViewProps) {
  const [tracking, setTracking] = useState<PublicTrackingData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await fetchPublicTracking(trackingId);

        if (!cancelled) {
          setTracking(data);
          setError(null);
        }
      } catch (loadError) {
        if (!cancelled) {
          setTracking(null);
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load tracking information."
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
  }, [trackingId, reloadToken]);

  const retry = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setReloadToken((token) => token + 1);
  }, []);

  if (isLoading) {
    return (
      <Card className="bg-white">
        <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-sm text-slate-500">
          <Loader2 className="size-6 animate-spin text-teal-600" />
          Loading tracking information for{" "}
          <span className="font-mono font-semibold text-slate-700">
            {trackingId.toUpperCase()}
          </span>
          ...
        </CardContent>
      </Card>
    );
  }

  if (error || !tracking) {
    const isNotFound = error?.toLowerCase().includes("not found");

    return (
      <Card className="bg-white">
        <CardContent className="flex flex-col items-center py-14 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-rose-50 text-rose-600 ring-1 ring-rose-100">
            <Package className="size-7" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-xl font-semibold text-slate-900">
            {isNotFound ? "Tracking ID not found" : "Tracking unavailable"}
          </h1>
          <p className="mt-2 max-w-md text-sm text-slate-600">
            {isNotFound
              ? `We could not find a parcel for "${trackingId.toUpperCase()}". Check the tracking ID and try again.`
              : error || "Could not load tracking information."}
          </p>

          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            {!isNotFound && (
              <Button
                type="button"
                variant="outline"
                onClick={retry}
                className="gap-2 border-slate-200 text-slate-700"
              >
                <RefreshCw className="size-4" aria-hidden="true" />
                Try again
              </Button>
            )}
            <Button
              className="gap-2 bg-teal-600 text-white hover:bg-teal-700"
              render={<Link href="/#track-parcel" />}
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Track another parcel
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const latestFirst = [...tracking.events].reverse();
  const bookedAt = tracking.events[0]?.occurredAt;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] text-teal-700 uppercase">
            Public tracking
          </p>
          <h1 className="mt-1 flex flex-wrap items-center gap-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            <span className="font-mono">{tracking.trackingId}</span>
            <Badge
              variant="secondary"
              className={getParcelStatusBadgeClass(tracking.parcelStatus)}
            >
              {tracking.statusLabel}
            </Badge>
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Follow every branch-verified checkpoint for this parcel.
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={retry}
            className="gap-1.5 border-slate-200 bg-white text-slate-700"
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 border-slate-200 bg-white text-slate-700"
            render={<Link href="/#track-parcel" />}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Track another
          </Button>
        </div>
      </div>

      <Card className="bg-white">
        <CardContent className="grid gap-4 py-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 p-4">
            <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <MapPin className="size-3.5 text-teal-600" aria-hidden="true" />
              Route
            </p>
            <p className="mt-1.5 text-sm font-semibold text-slate-900">
              {tracking.originDistrict} → {tracking.destinationDistrict}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <CalendarDays
                className="size-3.5 text-teal-600"
                aria-hidden="true"
              />
              Booking date
            </p>
            <p className="mt-1.5 text-sm font-semibold text-slate-900">
              {formatDate(bookedAt)}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Clock3 className="size-3.5 text-teal-600" aria-hidden="true" />
              Estimated delivery
            </p>
            <p className="mt-1.5 text-sm font-semibold text-slate-900">
              {formatDate(tracking.estimatedDeliveryDate)}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <CheckCircle2
                className="size-3.5 text-teal-600"
                aria-hidden="true"
              />
              Updates
            </p>
            <p className="mt-1.5 text-sm font-semibold text-slate-900">
              {tracking.events.length}{" "}
              {tracking.events.length === 1 ? "checkpoint" : "checkpoints"}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white">
        <CardHeader>
          <CardTitle className="text-lg">Tracking timeline</CardTitle>
          <CardDescription>
            Latest milestone updates appear first.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="space-y-0">
            {latestFirst.map((event, index) => {
              const isLatest = index === 0;

              return (
                <li
                  key={`${event.status}-${event.occurredAt}-${index}`}
                  className="relative flex gap-4 pb-6 last:pb-0"
                >
                  <div className="flex flex-col items-center">
                    <span
                      className={`mt-1 flex size-5 shrink-0 items-center justify-center rounded-full ring-4 ${
                        isLatest
                          ? "bg-teal-600 ring-teal-50"
                          : "bg-slate-300 ring-slate-50"
                      }`}
                    >
                      <span className="size-1.5 rounded-full bg-white" />
                    </span>
                    {index < latestFirst.length - 1 && (
                      <span className="mt-1 w-px flex-1 bg-slate-200" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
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
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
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
        </CardContent>
      </Card>

      <p className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500">
        <ShieldCheck
          className="mt-0.5 size-4 shrink-0 text-teal-600"
          aria-hidden="true"
        />
        Public tracking only shows the parcel status, districts, checkpoint
        location and time. Sender, receiver, address, phone, payment and staff
        details are never displayed publicly.
      </p>
    </div>
  );
}
