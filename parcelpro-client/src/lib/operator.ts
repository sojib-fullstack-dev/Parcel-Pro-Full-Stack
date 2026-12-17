import {
  API_URL,
  type ApiErrorBody,
  getBearerToken,
  readApiError,
} from "@/lib/api-client";
import type {
  ParcelContact,
  ParcelPaymentStatus,
  ParcelPaymentType,
  ParcelStatus,
  ParcelTimelineEvent,
} from "@/lib/parcels";

export type OperatorParcelAction =
  | "receive"
  | "dispatch"
  | "arrive"
  | "out-for-delivery"
  | "deliver"
  | "delivery-failed";

export type OperatorQueueDirection =
  | "all"
  | "incoming"
  | "ready-to-send"
  | "out-for-delivery"
  | "delivered"
  | "failed-delivery";

export interface OperatorBranch {
  id: string;
  name: string;
  branchCode: string;
  district: string;
  area: string;
  address: string;
  phone: string;
  isActive: boolean;
}

export interface OperatorDelivery {
  deliveredAt: string;
  receivedByName: string;
  receivedByRelation: string;
  note: string | null;
  deliveredByName: string | null;
}

export interface OperatorParcel {
  id: string;
  trackingId: string;
  status: ParcelStatus;
  paymentType: ParcelPaymentType;
  paymentStatus: ParcelPaymentStatus;
  totalPayable: number;
  deliveryCharge: number;
  codCollectedAmount: number;
  weightKg: number;
  chargeableWeightKg: number;
  description: string;
  sender: ParcelContact;
  receiver: ParcelContact;
  originDistrict: string;
  destinationDistrict: string;
  originBranch: OperatorBranch | null;
  destinationBranch: OperatorBranch | null;
  originBranchId: string;
  destinationBranchId: string;
  currentBranchId: string | null;
  inTransitToBranchId: string | null;
  delivery: OperatorDelivery | null;
  deliveryAttempts: number;
  lastDeliveryAttemptAt: string | null;
  lastDeliveryAttemptReason: string | null;
  lastStatusAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  availableActions: OperatorParcelAction[];
  timeline?: ParcelTimelineEvent[];
}

export interface OperatorQueueCounts {
  toReceive: number;
  arriving: number;
  readyToDispatch: number;
  atDestination: number;
  outForDelivery: number;
  failedDelivery: number;
  delivered: number;
}

export interface OperatorRecentActivity {
  id: string;
  parcelId: string;
  trackingId: string | null;
  status: ParcelStatus;
  statusLabel: string;
  location: string;
  message: string;
  actorName: string | null;
  occurredAt: string;
}

export interface OperatorBranchSummary {
  branch: OperatorBranch;
  queues: OperatorQueueCounts;
  recentActivity: OperatorRecentActivity[];
}

interface OperatorRequestOptions extends RequestInit {
  fallback: string;
}

async function operatorRequest<T>(
  path: string,
  options: OperatorRequestOptions
): Promise<T> {
  const { fallback, headers, ...requestInit } = options;
  const token = await getBearerToken();
  const response = await fetch(`${API_URL}/api/v1/operator${path}`, {
    ...requestInit,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(requestInit.body ? { "Content-Type": "application/json" } : {}),
      ...(headers ?? {}),
    },
    cache: "no-store",
  });
  const body = (await response.json().catch(() => null)) as
    | (ApiErrorBody & { data?: T })
    | null;

  if (!response.ok) {
    throw new Error(readApiError(body, fallback));
  }

  return body?.data as T;
}

export function fetchOperatorBranchSummary(): Promise<OperatorBranchSummary> {
  return operatorRequest<OperatorBranchSummary>("/branch", {
    fallback: "Could not load your branch summary.",
  });
}

export function fetchOperatorParcels(filters?: {
  direction?: OperatorQueueDirection;
  status?: ParcelStatus | "ALL";
  q?: string;
}): Promise<OperatorParcel[]> {
  const params = new URLSearchParams();

  if (filters?.direction && filters.direction !== "all") {
    params.set("direction", filters.direction);
  }

  if (filters?.status && filters.status !== "ALL") {
    params.set("status", filters.status);
  }

  if (filters?.q?.trim()) {
    params.set("q", filters.q.trim());
  }

  const query = params.toString();
  const path = query ? `/parcels?${query}` : "/parcels";

  return operatorRequest<OperatorParcel[]>(path, {
    fallback: "Could not load parcels for your branch.",
  }).then((data) => (Array.isArray(data) ? data : []));
}

export function fetchOperatorParcel(parcelId: string): Promise<OperatorParcel> {
  return operatorRequest<OperatorParcel>(
    `/parcels/${encodeURIComponent(parcelId)}`,
    { fallback: "Could not load this parcel." }
  );
}

export interface OperatorTransitionResult {
  id: string;
  trackingId: string;
  parcelStatus: ParcelStatus;
  currentBranchId: string | null;
  inTransitToBranchId: string | null;
  lastStatusAt: string;
}

export interface OperatorDeliverResult {
  id: string;
  trackingId: string;
  parcelStatus: ParcelStatus;
  paymentStatus: ParcelPaymentStatus;
  codCollectedAmount: number;
  changeAmount: number;
  deliveredAt: string;
}

export interface OperatorDeliveryFailedResult {
  id: string;
  trackingId: string;
  parcelStatus: ParcelStatus;
  deliveryAttempts: number;
  lastDeliveryAttemptAt: string;
  lastDeliveryAttemptReason: string;
  lastStatusAt: string;
}

export function receiveOperatorParcel(
  parcelId: string,
  payload: { note?: string } = {}
): Promise<OperatorTransitionResult> {
  return operatorRequest<OperatorTransitionResult>(
    `/parcels/${encodeURIComponent(parcelId)}/receive`,
    {
      method: "POST",
      body: JSON.stringify(payload),
      fallback: "Could not receive this parcel.",
    }
  );
}

export function dispatchOperatorParcel(
  parcelId: string,
  payload: { toBranchId: string; note?: string }
): Promise<OperatorTransitionResult> {
  return operatorRequest<OperatorTransitionResult>(
    `/parcels/${encodeURIComponent(parcelId)}/dispatch`,
    {
      method: "POST",
      body: JSON.stringify(payload),
      fallback: "Could not dispatch this parcel.",
    }
  );
}

export function arriveOperatorParcel(
  parcelId: string,
  payload: { note?: string } = {}
): Promise<OperatorTransitionResult> {
  return operatorRequest<OperatorTransitionResult>(
    `/parcels/${encodeURIComponent(parcelId)}/arrive`,
    {
      method: "POST",
      body: JSON.stringify(payload),
      fallback: "Could not mark this parcel as arrived.",
    }
  );
}

export function outForDeliveryOperatorParcel(
  parcelId: string,
  payload: { note?: string } = {}
): Promise<OperatorTransitionResult> {
  return operatorRequest<OperatorTransitionResult>(
    `/parcels/${encodeURIComponent(parcelId)}/out-for-delivery`,
    {
      method: "POST",
      body: JSON.stringify(payload),
      fallback: "Could not mark this parcel out for delivery.",
    }
  );
}

export function deliverOperatorParcel(
  parcelId: string,
  payload: {
    receivedByName: string;
    receivedByRelation: string;
    note?: string;
    cod?: { tenderedAmount: number };
  }
): Promise<OperatorDeliverResult> {
  return operatorRequest<OperatorDeliverResult>(
    `/parcels/${encodeURIComponent(parcelId)}/deliver`,
    {
      method: "POST",
      body: JSON.stringify(payload),
      fallback: "Could not complete the delivery.",
    }
  );
}

export function deliveryFailedOperatorParcel(
  parcelId: string,
  payload: { reason: string; note?: string }
): Promise<OperatorDeliveryFailedResult> {
  return operatorRequest<OperatorDeliveryFailedResult>(
    `/parcels/${encodeURIComponent(parcelId)}/delivery-failed`,
    {
      method: "POST",
      body: JSON.stringify(payload),
      fallback: "Could not record the failed delivery.",
    }
  );
}
