"use client";

import { type FormEvent, useState } from "react";
import { Calculator, Scale } from "lucide-react";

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
import { computeRateEstimate } from "@/lib/parcel-pricing";
import type { FeeEstimate } from "@/types/home";

export function FeeEstimator() {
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
    <Card className="overflow-hidden border-slate-200 bg-white">
      <div className="grid lg:grid-cols-12">
        <div className="p-5 sm:p-6 lg:col-span-7">
          <form onSubmit={handleCalculate} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label
                  htmlFor="dashboard-origin"
                  className="text-sm font-semibold text-slate-800"
                >
                  Origin district
                </Label>
                <Select
                  value={origin}
                  onValueChange={(value) => {
                    if (value) setOrigin(value);
                  }}
                >
                  <SelectTrigger
                    id="dashboard-origin"
                    className="h-10 w-full border-slate-200 bg-slate-50/70"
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
                  htmlFor="dashboard-destination"
                  className="text-sm font-semibold text-slate-800"
                >
                  Destination district
                </Label>
                <Select
                  value={destination}
                  onValueChange={(value) => {
                    if (value) setDestination(value);
                  }}
                >
                  <SelectTrigger
                    id="dashboard-destination"
                    className="h-10 w-full border-slate-200 bg-slate-50/70"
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
                htmlFor="dashboard-weight"
                className="text-sm font-semibold text-slate-800"
              >
                Parcel weight (kg)
              </Label>
              <div className="relative">
                <Scale
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <Input
                  id="dashboard-weight"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max={PRICING_RULES.maxWeightKg}
                  value={weightInput}
                  onChange={(event) => {
                    setWeightInput(event.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="e.g. 2.4"
                  className="h-10 border-slate-200 bg-slate-50/70 pl-9 text-slate-900"
                />
              </div>
              <p className="text-xs text-slate-500">
                Partial kilograms round up. Maximum {PRICING_RULES.maxWeightKg}{" "}
                kg per parcel.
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
              className="h-10 w-full gap-2 bg-teal-600 text-sm font-semibold text-white hover:bg-teal-700 sm:w-auto sm:px-6"
            >
              <Calculator className="size-4" aria-hidden="true" />
              Calculate delivery fee
            </Button>
          </form>
        </div>

        <CardContent className="flex flex-col justify-between bg-slate-900 p-5 text-slate-100 sm:p-6 lg:col-span-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Estimated charge
              </span>
              <Badge className="bg-teal-500/20 text-teal-300 hover:bg-teal-500/20">
                {estimate.routeType}
              </Badge>
            </div>

            <div>
              <p className="text-sm text-slate-300">
                {estimate.origin} &rarr; {estimate.destination}
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold tracking-tight text-white">
                  {estimate.totalBdt}
                </span>
                <span className="text-sm font-semibold text-teal-400">BDT</span>
              </div>
            </div>

            <Separator className="bg-slate-800" />

            <dl className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-slate-400">Chargeable weight</dt>
                <dd className="font-semibold text-white">
                  {estimate.chargeableKg} kg
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-400">Base charge (1st kg)</dt>
                <dd className="font-semibold text-white">
                  {estimate.baseCharge} BDT
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-400">
                  Extra weight ({estimate.extraKgCount} kg)
                </dt>
                <dd className="font-semibold text-white">
                  {estimate.extraKgCharge} BDT
                </dd>
              </div>
            </dl>
          </div>

          <p className="mt-5 rounded-lg bg-slate-800/80 p-3 text-xs leading-relaxed text-slate-300">
            This is a rate estimate. The final charge is confirmed when branch
            staff weigh and record your parcel.
          </p>
        </CardContent>
      </div>
    </Card>
  );
}
