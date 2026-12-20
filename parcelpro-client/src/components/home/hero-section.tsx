"use client";

import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion, type Variants } from "framer-motion";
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

const HERO_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const HERO_CONTAINER: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } },
};

const HERO_ITEM: Variants = {
  hidden: { opacity: 0, y: 22 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: HERO_EASE },
  },
};

export function HeroSection() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [trackingCode, setTrackingCode] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleTrackSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = trackingCode.trim().toUpperCase();

    if (!cleaned) {
      setFeedback(
        "Please enter a ParcelPro tracking ID (e.g., PP7K2M9QX4T1)."
      );
      return;
    }

    setFeedback(null);
    router.push(`/track/${encodeURIComponent(cleaned)}`);
  };

  return (
    <section
      id="home"
      className="relative overflow-hidden bg-[#0F3178] pt-14 pb-20 text-white sm:pt-20 sm:pb-24 lg:pt-24 lg:pb-28"
    >
      {/* Courier photograph background with a left-side scrim for text contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[url('/hero-courier-bg.jpg')] bg-cover bg-no-repeat [background-position:62%_32%]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#071C4A]/88 via-[#0B2868]/62 to-[#071C4A]/86 lg:bg-gradient-to-r lg:from-[#06173F]/92 lg:via-[#0C2C71]/60 lg:to-[#0A2258]/5"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_86%_8%,rgba(255,184,74,0.12),transparent_55%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 right-[8%] size-[28rem] rounded-full border-[3.5rem] border-white/[0.06]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -left-24 size-96 rounded-full bg-[#FFB84A]/10 blur-2xl"
      />
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        {/* Left Column: Copy + Tracking Input */}
        <motion.div
          className="space-y-7 lg:col-span-6 lg:pr-5"
          variants={HERO_CONTAINER}
          initial={reduceMotion ? false : "hidden"}
          animate="show"
        >
          <motion.div variants={HERO_ITEM}>
            <Badge
              variant="secondary"
              className="gap-2 border border-[#FFD68A]/40 bg-[#FFD68A] px-3 py-1.5 text-xs font-semibold text-[#503500]"
            >
              <span className="size-1.5 rounded-full bg-[#1746A2]" />
              Nationwide Courier Management Platform
            </Badge>
          </motion.div>

          <motion.div className="space-y-4" variants={HERO_ITEM}>
            <h1 className="max-w-[13ch] text-[2.75rem] font-semibold leading-[1.04] tracking-[-0.065em] text-white sm:text-6xl lg:text-[4.25rem]">
              Every parcel, accounted for.
            </h1>
            <p className="max-w-lg text-base leading-7 text-blue-100 sm:text-lg sm:leading-8">
              Book a shipment, hand it off at a local branch, and follow its
              verified journey across Bangladesh.
            </p>
          </motion.div>

          {/* Parcel Tracking Form */}
          <motion.div
            id="track-parcel"
            variants={HERO_ITEM}
            className="scroll-mt-24 rounded-2xl border border-white/60 bg-white p-2 shadow-[0_20px_50px_-24px_rgba(4,20,66,0.6)]"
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
                  className="h-12 border-0 bg-[#F0F5FF] pl-10 text-sm text-slate-900 placeholder:text-slate-500 focus-visible:bg-white focus-visible:ring-[#1746A2]/30"
                />
              </div>
              <Button
                type="submit"
                size="lg"
                className="h-12 gap-2 rounded-xl bg-[#F26B4F] px-6 text-sm font-semibold text-white shadow-sm shadow-[#C64532]/30 transition-all hover:bg-[#D94F39]"
              >
                Track Now
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </form>

            {feedback && (
              <div
                role="status"
                className="mt-2.5 flex items-start gap-2 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
              >
                <Info
                  className="mt-0.5 size-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{feedback}</span>
              </div>
            )}
          </motion.div>

          {/* Trust bullets */}
          <motion.ul
            variants={HERO_ITEM}
            className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-sm text-blue-50"
          >
            {HERO_TRUST_POINTS.map((point) => (
              <li key={point} className="flex items-center gap-2">
                <CheckCircle2
                  className="size-4 shrink-0 text-[#8CE0BE]"
                  aria-hidden="true"
                />
                <span>{point}</span>
              </li>
            ))}
          </motion.ul>
        </motion.div>

        {/* Right Column: Professional Courier Visual (Illustrative UI Schematic) */}
        <motion.div
          className="relative lg:col-span-6"
          initial={reduceMotion ? false : { opacity: 0, x: 36, scale: 0.97 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.2, ease: HERO_EASE }}
        >
          <motion.div
            className="relative mx-auto max-w-lg lg:max-w-none"
            animate={reduceMotion ? undefined : { y: [0, -6, 0] }}
            transition={
              reduceMotion
                ? undefined
                : { duration: 6, repeat: Infinity, ease: "easeInOut" }
            }
          >
            <Card className="border-white/70 bg-white text-slate-900 shadow-[0_24px_64px_-32px_rgba(4,20,66,0.55)]">
              <CardContent className="p-5 sm:p-7">
                {/* Visual Header */}
                <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex size-11 items-center justify-center rounded-xl bg-[#1746A2] text-white">
                      <Package className="size-5 text-[#FFCA67]" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-500">
                        Parcel journey
                      </p>
                      <p className="text-sm font-semibold text-slate-900">
                        A clear chain of custody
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
                    <span className="rounded-full bg-[#E9F7F1] px-2.5 py-0.5 text-[11px] font-semibold text-[#19724F] ring-1 ring-[#B8E8D2]">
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
                      <div className="h-1 w-full rounded-full bg-gradient-to-r from-[#F26B4F] via-[#FFCA67] to-[#37B98A]" />
                      <motion.div
                        className="absolute left-1/2 -ml-[1.125rem] flex size-9 items-center justify-center rounded-full border-2 border-white bg-[#FFCA67] text-[#1746A2] shadow-md"
                        animate={reduceMotion ? undefined : { x: [-14, 14, -14] }}
                        transition={
                          reduceMotion
                            ? undefined
                            : { duration: 5, repeat: Infinity, ease: "easeInOut" }
                        }
                      >
                        <Truck className="size-4" aria-hidden="true" />
                      </motion.div>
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
                    ].map((stage, index) => (
                      <motion.div
                        key={stage.label}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
                          stage.active
                            ? "border-[#B8E8D2] bg-[#E9F7F1] text-[#19724F]"
                            : "border-slate-200 bg-slate-50 text-slate-500"
                        }`}
                        initial={
                          reduceMotion ? false : { opacity: 0, y: 8 }
                        }
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.4,
                          delay: 0.55 + index * 0.08,
                          ease: HERO_EASE,
                        }}
                      >
                        <span
                          className={`size-2 rounded-full ${
                            stage.active ? "bg-[#37B98A]" : "bg-slate-300"
                          }`}
                        />
                        {stage.label}
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* Footer Metric Strip */}
                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5">
                    <ShieldCheck
                      className="size-5 shrink-0 text-[#F26B4F]"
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
                      className="size-5 shrink-0 text-[#2876D2]"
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
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

