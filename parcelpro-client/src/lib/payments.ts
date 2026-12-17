import {
  API_URL,
  type ApiErrorBody,
  getBearerToken,
  readApiError,
} from "@/lib/api-client";
import type {
  ParcelPaymentStatus,
  ParcelStatus,
} from "@/lib/parcels";

export type PaymentStatus =
  | "INITIATED"
  | "PENDING"
  | "SUCCESS"
  | "FAILED"
  | "CANCELLED"
  | "REFUND_PENDING"
  | "REFUNDED";

export interface CustomerPayment {
  id: string;
  transactionId: string;
  parcelId: string;
  trackingId: string | null;
  type: string;
  method: string;
  status: PaymentStatus;
  amount: number;
  currency: string;
  failureReason?: string;
  initiatedAt?: string;
  paidAt?: string;
  failedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export async function fetchMyPayments(): Promise<CustomerPayment[]> {
  const token = await getBearerToken();
  const response = await fetch(`${API_URL}/api/v1/me/payments`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const body = (await response.json().catch(() => null)) as
    | (ApiErrorBody & { data?: CustomerPayment[] })
    | null;

  if (!response.ok) {
    throw new Error(readApiError(body, "Could not load your payments."));
  }

  return Array.isArray(body?.data) ? body.data : [];
}

export interface AdminPayment {
  id: string;
  transactionId: string;
  parcelId: string;
  trackingId: string | null;
  customerId: string;
  customerName: string | null;
  customerEmail: string | null;
  type: string;
  method: string;
  status: PaymentStatus;
  amount: number;
  currency: string;
  providerTranId: string | null;
  failureReason: string | null;
  initiatedAt?: string;
  paidAt?: string;
  failedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CodDeliveredParcel {
  id: string;
  trackingId: string;
  customerName: string | null;
  customerEmail: string | null;
  totalPayable: number;
  paymentStatus: ParcelPaymentStatus;
  deliveredAt?: string;
  paidAt?: string;
  collectedAmount: number;
}

export interface AdminPaymentsResponse {
  payments: AdminPayment[];
  summary: {
    totalPayments: number;
    prepaidCollected: number;
    onlineSuccessCount: number;
    pendingCount: number;
    pendingAmount: number;
    failedCount: number;
    cancelledCount: number;
    refundPendingCount: number;
    refundPendingAmount: number;
    refundedAmount: number;
    codCollected: number;
    codDeliveredParcelCount: number;
    codDeliveredExpected: number;
    codDeliveredCollected: number;
    codDeliveredOutstanding: number;
    currency: string;
  };
  codDeliveredParcels: CodDeliveredParcel[];
}

export async function fetchAdminPayments(): Promise<AdminPaymentsResponse> {
  const token = await getBearerToken();
  const response = await fetch(`${API_URL}/api/v1/admin/payments`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const body = (await response.json().catch(() => null)) as
    | (ApiErrorBody & { data?: AdminPaymentsResponse })
    | null;

  if (!response.ok || !body?.data) {
    throw new Error(readApiError(body, "Could not load payments."));
  }

  return body.data;
}

export interface AdminOverview {
  parcels: {
    total: number;
    delivered: number;
    inTransit: number;
    cancelled: number;
    booked: number;
    pendingPayment: number;
  };
  revenue: {
    prepaidCollected: number;
    codCollected: number;
    refunded: number;
    totalCollected: number;
    currency: string;
  };
  codOutstanding: number;
  deliverySuccessRate: number;
  averageDeliveryHours: number | null;
  counts: {
    customers: number;
    operators: number;
    admins: number;
    branches: number;
    activeBranches: number;
  };
  payments: {
    successCount: number;
    pendingCount: number;
    failedCount: number;
    cancelledCount: number;
    refundPendingCount: number;
    refundPendingAmount: number;
  };
}

export async function fetchAdminOverview(): Promise<AdminOverview> {
  const token = await getBearerToken();
  const response = await fetch(`${API_URL}/api/v1/admin/reports/overview`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const body = (await response.json().catch(() => null)) as
    | (ApiErrorBody & { data?: AdminOverview })
    | null;

  if (!response.ok || !body?.data) {
    throw new Error(readApiError(body, "Could not load dashboard statistics."));
  }

  return body.data;
}

export interface AdminParcel {
  id: string;
  trackingId: string;
  customerId: string;
  customerName: string | null;
  customerEmail: string | null;
  originDistrict: string;
  destinationDistrict: string;
  originBranchName: string | null;
  destinationBranchName: string | null;
  senderName: string;
  receiverName: string;
  weightKg: number;
  description: string;
  paymentType: string;
  paymentStatus: ParcelPaymentStatus;
  status: ParcelStatus;
  totalPayable: number;
  createdAt?: string;
  updatedAt?: string;
}

export async function fetchAdminParcels(): Promise<AdminParcel[]> {
  const token = await getBearerToken();
  const response = await fetch(`${API_URL}/api/v1/admin/parcels`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const body = (await response.json().catch(() => null)) as
    | (ApiErrorBody & { data?: AdminParcel[] })
    | null;

  if (!response.ok) {
    throw new Error(readApiError(body, "Could not load parcels."));
  }

  return Array.isArray(body?.data) ? body.data : [];
}

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  INITIATED: "Initiated",
  PENDING: "Pending",
  SUCCESS: "Paid",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
  REFUND_PENDING: "Refund pending",
  REFUNDED: "Refunded",
};

export function formatPaymentDate(value?: string | null): string {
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
