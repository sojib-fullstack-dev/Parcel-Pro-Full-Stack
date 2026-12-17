import { API_URL, readApiError } from "@/lib/api-client";
import type { ParcelStatus } from "@/lib/parcels";

export interface PublicTrackingEvent {
  status: ParcelStatus;
  location: string;
  occurredAt: string;
  message: string;
}

export interface PublicTrackingData {
  trackingId: string;
  parcelStatus: ParcelStatus;
  statusLabel: string;
  originDistrict: string;
  destinationDistrict: string;
  estimatedDeliveryDate: string | null;
  events: PublicTrackingEvent[];
}

export async function fetchPublicTracking(
  trackingId: string
): Promise<PublicTrackingData> {
  const response = await fetch(
    `${API_URL}/api/v1/public/tracking/${encodeURIComponent(trackingId)}`,
    { cache: "no-store" }
  );

  const body = (await response.json().catch(() => null)) as {
    message?: string;
    error?: { message?: string };
    data?: PublicTrackingData;
  } | null;

  if (!response.ok) {
    throw new Error(
      readApiError(body, "Could not load tracking information.")
    );
  }

  if (!body?.data) {
    throw new Error("Tracking information not found.");
  }

  return body.data;
}
