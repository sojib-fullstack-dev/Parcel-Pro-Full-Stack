"use client";

import { type FormEvent, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Info,
  MapPin,
  Package,
  Search,
  ShieldCheck,
  Truck,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { HERO_TRUST_POINTS } from "@/data/homepage-data";

export function HeroSection() {
  const [trackingCode, setTrackingCode] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "error" | "info";
    message: string;
  } | null>(null);

  const handleTrackSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = trackingCode.trim().toUpperCase();

    if (!cleaned) {
      setFeedback({
        type: "error",
        message: "Please enter a ParcelPro tracking ID (e.g., PP7K2M9QX4T1).",
      });
      return;
    }

    setFeedback({
      type: "info",
      message: `Live tracking lookup for "${cleaned}" will be available once the tracking backend API is connected.`,
    });
  };

  return (
    <section
      id="home"
      className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-slate-50 via-white to-white pt-14 pb-20 sm:pt-20 sm:pb-24 lg:pt-24 lg:pb-28"
    >
      {/* Subtle SaaS grid & radial accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:24px_24px] opacity-40 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_20%,#000_65%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 right-0 h-96 w-96 rounded-full bg-teal-400/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-20 -left-24 h-80 w-80 rounded-full bg-sky-400/10 blur-3xl"
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        {/* Left Column: Copy + Tracking Input */}
        <div className="space-y-7 lg:col-span-6">
          <Badge
            variant="secondary"
            className="gap-1.5 border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700"
          >
            <span className="size-1.5 rounded-full bg-teal-500" />
            Nationwide Courier Management Platform
          </Badge>

          <div className="space-y-4">
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
              Fast, Reliable &amp;{" "}
              <span className="bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">
                Auditable
              </span>{" "}
              Parcel Delivery
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Book prepaid or Cash-on-Delivery shipments in seconds, drop off at
              any active ParcelPro hub, and follow every branch-verified
              checkpoint until safe doorstep delivery.
            </p>
          </div>

          {/* Parcel Tracking Form */}
          <div
            id="track-parcel"
            className="scroll-mt-24 rounded-2xl border border-slate-200/90 bg-white p-2.5 shadow-lg shadow-slate-200/50"
          >
            <form
              onSubmit={handleTrackSubmit}
              className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
            >
              <label htmlFor="hero-tracking-input" className="sr-only">
                Parcel Tracking ID
              </label>
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <Input
                  id="hero-tracking-input"
                  type="text"
                  value={trackingCode}
                  onChange={(e) => {
                    setTrackingCode(e.target.value);
                    if (feedback) setFeedback(null);
                  }}
                  placeholder="Enter Tracking ID (e.g. PP7K2M9QX4T1)"
                  className="h-11 border-0 bg-slate-50/70 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:bg-white focus-visible:ring-teal-500/30"
                />
              </div>
              <Button
                type="submit"
                size="lg"
                className="h-11 gap-2 rounded-xl bg-teal-600 px-6 text-sm font-semibold text-white shadow-sm shadow-teal-600/25 transition-all hover:bg-teal-700"
              >
                Track Now
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </form>

            {feedback && (
              <div
                role="status"
                className={`mt-2.5 flex items-start gap-2 rounded-xl px-3 py-2 text-xs font-medium ${
                  feedback.type === "error"
                    ? "bg-rose-50 text-rose-700"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                <Info
                  className="mt-0.5 size-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{feedback.message}</span>
              </div>
            )}
          </div>

          {/* Trust bullets */}
          <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-sm text-slate-600">
            {HERO_TRUST_POINTS.map((point) => (
              <li key={point} className="flex items-center gap-2">
                <CheckCircle2
                  className="size-4 shrink-0 text-teal-600"
                  aria-hidden="true"
                />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Right Column: Professional Courier Visual (Illustrative UI Schematic) */}
        <div className="relative lg:col-span-6">
          <div className="relative mx-auto max-w-lg lg:max-w-none">
            <Card className="border-slate-200/90 bg-white/95 shadow-2xl shadow-slate-200/70 backdrop-blur">
              <CardContent className="p-6 sm:p-7">
                {/* Visual Header */}
                <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex size-11 items-center justify-center rounded-xl bg-slate-900 text-white">
                      <Package className="size-5 text-teal-400" />
                    </div>
                    <div>
                      <p className="text-xs font-medium tracking-wider text-slate-400 uppercase">
                        Platform Preview
                      </p>
                      <p className="font-mono text-sm font-bold text-slate-900">
                        Controlled Branch Dispatch
                      </p>
                    </div>
                  </div>
                  <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50">
                    COD &amp; Prepaid Ready
                  </Badge>
                </div>

                {/* Route Flow Visual */}
                <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Origin Hub</span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-teal-700 ring-1 ring-teal-200">
                      Direct Branch Routing
                    </span>
                    <span>Destination Hub</span>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">
                        Dhaka
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        Mirpur Central
                      </p>
                    </div>

                    <div className="relative flex flex-1 items-center">
                      <div className="h-0.5 w-full bg-gradient-to-r from-teal-500 via-teal-400 to-emerald-500" />
                      <div className="absolute left-1/2 flex size-8 -translate-x-1/2 items-center justify-center rounded-full border border-teal-200 bg-white text-teal-600 shadow-sm">
                        <Truck className="size-4" aria-hidden="true" />
                      </div>
                    </div>

                    <div className="min-w-0 text-right">
                      <p className="truncate text-sm font-bold text-slate-900">
                        Chattogram
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        Agrabad Hub
                      </p>
                    </div>
                  </div>
                </div>

                {/* Lifecycle Checkpoints Illustration */}
                <div className="mt-5 space-y-3">
                  <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                    Verified Checkpoint Flow
                  </p>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {[
                      { label: "Booked", active: true },
                      { label: "At Origin", active: true },
                      { label: "In Transit", active: true },
                      { label: "Delivered", active: false },
                    ].map((stage) => (
                      <div
                        key={stage.label}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
                          stage.active
                            ? "border-teal-200 bg-teal-50/70 text-teal-800"
                            : "border-slate-200 bg-slate-50 text-slate-500"
                        }`}
                      >
                        <span
                          className={`size-2 rounded-full ${
                            stage.active ? "bg-teal-500" : "bg-slate-300"
                          }`}
                        />
                        {stage.label}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Footer Metric Strip */}
                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5">
                    <ShieldCheck
                      className="size-5 shrink-0 text-teal-600"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-[11px] font-medium text-slate-500">
                        Intra-Dhaka Base
                      </p>
                      <p className="text-sm font-bold text-slate-900">
                        60 BDT / kg
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5">
                    <MapPin
                      className="size-5 shrink-0 text-teal-600"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-[11px] font-medium text-slate-500">
                        Inter-District Base
                      </p>
                      <p className="text-sm font-bold text-slate-900">
                        120 BDT / kg
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}

