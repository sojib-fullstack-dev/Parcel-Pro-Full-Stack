import { PRICING_RULES } from "@/data/homepage-data";
import type { FeeEstimate } from "@/types/home";

/**
 * Single source of truth for delivery fee estimation.
 * Used by the public calculator and the customer dashboard.
 */
export function computeRateEstimate(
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
