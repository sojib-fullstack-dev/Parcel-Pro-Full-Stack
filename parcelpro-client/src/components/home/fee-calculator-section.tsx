"use client";

import { type FormEvent, useState } from "react";
import { Calculator, Info, Scale } from "lucide-react";

import { SectionHeader } from "@/components/shared/section-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { DISTRICTS, PRICING_RULES } from "@/data/homepage-data";
import type { FeeEstimate } from "@/types/home";

function computeRateEstimate(
  origin: string,
  destination: string,
  weightKg: number
): FeeEstimate {
  const chargeableKg = Math.max(1, Math.ceil(weightKg));
  const isIntraDhaka = origin === "Dhaka" && destination === "Dhaka";
  const baseCharge = isIntraDhaka
    ? PRICING_RULES.intraDhakaBaseBdt
    : PRICING_RULES.interDistrictBaseBdt;
  const extraKgCount = Math.max(0, chargeableKg - 1);
  const extraKgCharge = extraKgCount * PRICING_RULES.perExtraKgBdt;

  return {
    origin,
    destination,
    routeType: isIntraDhaka ? "Intra-Dhaka" : "Inter-District",
    weightKg,
    chargeableKg,
    baseCharge,
    extraKgCount,
    extraKgCharge,
    totalBdt: baseCharge + extraKgCharge,
  };
}

export function FeeCalculatorSection() {
  const [origin, setOrigin] = useState("Dhaka");
  const [destination, setDestination] = useState("Chattogram");
  const [weightInput, setWeightInput] = useState("1.5");
  const [error, setError] = useState<string | null>(null);
  const [estimate, setEstimate] = useState<FeeEstimate>(() =>
    computeRateEstimate("Dhaka", "Chattogram", 1.5)
  );

  const handleCalculate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const parsedWeight = Number(weightInput);
    if (!Number.isFinite(parsedWeight) || parsedWeight <= 0) {
      setError("Please enter a valid parcel weight greater than 0 kg.");
      return;
    }

    if (parsedWeight > PRICING_RULES.maxWeightKg) {
      setError(
        `Maximum standard parcel weight is ${PRICING_RULES.maxWeightKg} kg.`
      );
      return;
    }

    setError(null);
    setEstimate(computeRateEstimate(origin, destination, parsedWeight));
  };

  return (
    <section
      id="calculator"
      className="scroll-mt-20 bg-white py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Delivery Fee Calculator"
          title="Transparent BDT pricing with zero surprises"
          description="Estimate your delivery charge upfront based on origin district, destination district, and parcel weight."
        />

        <div className="mx-auto mt-12 max-w-5xl">
          <Card className="overflow-hidden border-slate-200/90 bg-white shadow-xl shadow-slate-200/50">
            <div className="grid lg:grid-cols-12">
              {/* Form Side */}
              <div className="p-6 sm:p-8 lg:col-span-7">
                <form onSubmit={handleCalculate} className="space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label
                        htmlFor="calc-origin"
                        className="text-sm font-semibold text-slate-800"
                      >
                        Origin District
                      </Label>
                      <Select
                        value={origin}
                        onValueChange={(value) => {
                          if (value) setOrigin(value);
                        }}
                      >
                        <SelectTrigger
                          id="calc-origin"
                          className="h-11 w-full border-slate-200 bg-slate-50/70"
                        >
                          <SelectValue placeholder="Select origin" />
                        </SelectTrigger>
                        <SelectContent>
                          {DISTRICTS.map((district) => (
                            <SelectItem
                              key={`origin-${district.value}`}
                              value={district.value}
                            >
                              {district.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label
                        htmlFor="calc-destination"
                        className="text-sm font-semibold text-slate-800"
                      >
                        Destination District
                      </Label>
                      <Select
                        value={destination}
                        onValueChange={(value) => {
                          if (value) setDestination(value);
                        }}
                      >
                        <SelectTrigger
                          id="calc-destination"
                          className="h-11 w-full border-slate-200 bg-slate-50/70"
                        >
                          <SelectValue placeholder="Select destination" />
                        </SelectTrigger>
                        <SelectContent>
                          {DISTRICTS.map((district) => (
                            <SelectItem
                              key={`dest-${district.value}`}
                              value={district.value}
                            >
                              {district.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label
                      htmlFor="calc-weight"
                      className="text-sm font-semibold text-slate-800"
                    >
                      Parcel Weight (kg)
                    </Label>
                    <div className="relative">
                      <Scale
                        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400"
                        aria-hidden="true"
                      />
                      <Input
                        id="calc-weight"
                        type="number"
                        step="0.1"
                        min="0.1"
                        max={PRICING_RULES.maxWeightKg}
                        value={weightInput}
                        onChange={(e) => {
                          setWeightInput(e.target.value);
                          if (error) setError(null);
                        }}
                        placeholder="e.g. 2.4"
                        className="h-11 border-slate-200 bg-slate-50/70 pl-10 text-slate-900"
                      />
                    </div>
                    <p className="text-xs text-slate-500">
                      Partial kilograms round up to the next whole chargeable kg
                      (up to {PRICING_RULES.maxWeightKg} kg).
                    </p>
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
                    >
                      {error}
                    </p>
                  )}

                  <Button
                    type="submit"
                    size="lg"
                    className="h-11 w-full gap-2 rounded-xl bg-teal-600 text-sm font-semibold text-white shadow-sm shadow-teal-600/20 hover:bg-teal-700 sm:w-auto sm:px-8"
                  >
                    <Calculator className="size-4" aria-hidden="true" />
                    Calculate Delivery Fee
                  </Button>
                </form>
              </div>

              {/* Rate Breakdown Panel */}
              <CardContent className="flex flex-col justify-between bg-slate-900 p-6 text-slate-100 sm:p-8 lg:col-span-5">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                      Rate Card Estimate
                    </span>
                    <Badge className="bg-teal-500/20 text-teal-300 hover:bg-teal-500/20">
                      {estimate.routeType}
                    </Badge>
                  </div>

                  <div>
                    <p className="text-sm text-slate-300">
                      {estimate.origin} &rarr; {estimate.destination}
                    </p>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-4xl font-extrabold tracking-tight text-white">
                        {estimate.totalBdt}
                      </span>
                      <span className="text-base font-semibold text-teal-400">
                        BDT
                      </span>
                    </div>
                  </div>

                  <Separator className="bg-slate-800" />

                  <dl className="space-y-2.5 text-sm">
                    <div className="flex items-center justify-between">
                      <dt className="text-slate-400">Chargeable Weight</dt>
                      <dd className="font-semibold text-white">
                        {estimate.chargeableKg} kg
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-slate-400">Base Charge (1st kg)</dt>
                      <dd className="font-semibold text-white">
                        {estimate.baseCharge} BDT
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-slate-400">
                        Extra Weight ({estimate.extraKgCount} kg &times;{" "}
                        {PRICING_RULES.perExtraKgBdt} BDT)
                      </dt>
                      <dd className="font-semibold text-white">
                        {estimate.extraKgCharge} BDT
                      </dd>
                    </div>
                  </dl>
                </div>

                <p className="mt-6 flex items-start gap-2 rounded-xl bg-slate-800/80 p-3 text-xs leading-relaxed text-slate-300">
                  <Info
                    className="mt-0.5 size-4 shrink-0 text-teal-400"
                    aria-hidden="true"
                  />
                  <span>
                    Standard rate card preview only. Final payable charge is
                    verified by the server at parcel booking.
                  </span>
                </p>
              </CardContent>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}

