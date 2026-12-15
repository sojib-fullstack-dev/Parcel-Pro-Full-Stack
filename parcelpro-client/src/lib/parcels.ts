const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export type ParcelPaymentType = "PREPAID" | "COD";

export type ParcelPaymentStatus =
  | "UNPAID"
  | "PENDING"
  | "PAID"
  | "REFUND_PENDING"
  | "REFUNDED"
  | "FAILED";

export type ParcelStatus =
  | "PENDING_PAYMENT"
  | "BOOKED"
  | "RECEIVED_AT_ORIGIN"
  | "IN_TRANSIT"
  | "AT_DESTINATION_BRANCH"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED"
  | "RETURNED";

export interface ParcelContact {
  name: string;
  phone: string;
  address: string;
  district: string;
  area: string;
}

export interface ParcelBranchSummary {
  _id: string;
  name: string;
  branchCode: string;
  district: string;
  area: string;
  address: string;
  phone: string;
}

export interface CustomerParcel {
  _id: string;
  trackingId: string;
  sender: ParcelContact;
  receiver: ParcelContact;
  originBranch: ParcelBranchSummary | null;
  destinationBranch: ParcelBranchSummary | null;
  originDistrict: string;
  destinationDistrict: string;
  weightKg: number;
  chargeableWeightKg: number;
  description: string;
  paymentType: ParcelPaymentType;
  paymentStatus: ParcelPaymentStatus;
  status: ParcelStatus;
  deliveryCharge: number;
  totalPayable: number;
  createdAt?: string;
  updatedAt?: string;
}

interface ApiErrorBody {
  message?: string;
  error?: {
    message?: string;
  };
}

const readErrorMessage = (body: ApiErrorBody | null, fallback: string) =>
  body?.message || body?.error?.message || fallback;

/**
 * The API expects a Bearer JWT. Better Auth creates one from the current
 * session cookie, so the browser does not store a token itself.
 */
async function getBearerToken(): Promise<string> {
  const response = await fetch(`${API_URL}/api/auth/token`, {
    credentials: "include",
    cache: "no-store",
  });

  const body = (await response.json().catch(() => null)) as {
    token?: string;
  } | null;

  if (!response.ok || !body?.token) {
    throw new Error(
      "Your session could not be verified. Please sign in again."
    );
  }

  return body.token;
}

export async function fetchMyParcels(): Promise<CustomerParcel[]> {
  const token = await getBearerToken();

  const response = await fetch(`${API_URL}/api/v1/parcels`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  const body = (await response.json().catch(() => null)) as
    | (ApiErrorBody & { data?: CustomerParcel[] })
    | null;

  if (!response.ok) {
    throw new Error(readErrorMessage(body, "Could not load your parcels."));
  }

  return Array.isArray(body?.data) ? body.data : [];
}

export interface PaymentInitiation {
  paymentId: string;
  parcelId: string;
  trackingId: string;
  amount: number;
  currency: string;
  status: string;
  gatewayUrl: string;
  expiresAt?: string;
}

export async function initiateParcelPayment(
  parcelId: string
): Promise<PaymentInitiation> {
  const token = await getBearerToken();

  const response = await fetch(
    `${API_URL}/api/v1/parcels/${parcelId}/payments`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const body = (await response.json().catch(() => null)) as
    | (ApiErrorBody & { data?: PaymentInitiation })
    | null;

  if (!response.ok) {
    throw new Error(
      readErrorMessage(body, "Could not start the payment. Please try again.")
    );
  }

  if (!body?.data?.gatewayUrl) {
    throw new Error("The payment gateway did not return a payment page.");
  }

  return body.data;
}

export async function fetchParcelById(
  parcelId: string
): Promise<CustomerParcel> {
  const token = await getBearerToken();

  const response = await fetch(`${API_URL}/api/v1/parcels/${parcelId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  const body = (await response.json().catch(() => null)) as
    | (ApiErrorBody & { data?: CustomerParcel })
    | null;

  if (!response.ok) {
    throw new Error(readErrorMessage(body, "Could not load this parcel."));
  }

  if (!body?.data) {
    throw new Error("Parcel not found.");
  }

  return body.data;
}

export async function cancelParcel(parcelId: string): Promise<void> {
  const token = await getBearerToken();

  const response = await fetch(
    `${API_URL}/api/v1/parcels/${parcelId}/cancel`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as
      | ApiErrorBody
      | null;
    throw new Error(readErrorMessage(body, "Could not cancel this parcel."));
  }
}

export const PARCEL_STATUS_LABELS: Record<ParcelStatus, string> = {  PENDING_PAYMENT: "Pending payment",
  BOOKED: "Booked",
  RECEIVED_AT_ORIGIN: "Received at origin",
  IN_TRANSIT: "In transit",
  AT_DESTINATION_BRANCH: "At destination branch",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  RETURNED: "Returned",
};

export const PARCEL_PAYMENT_STATUS_LABELS: Record<
  ParcelPaymentStatus,
  string
> = {
  UNPAID: "Unpaid",
  PENDING: "Payment pending",
  PAID: "Paid",
  REFUND_PENDING: "Refund pending",
  REFUNDED: "Refunded",
  FAILED: "Payment failed",
};

export const IN_TRANSIT_STATUSES: ParcelStatus[] = [
  "RECEIVED_AT_ORIGIN",
  "IN_TRANSIT",
  "AT_DESTINATION_BRANCH",
  "OUT_FOR_DELIVERY",
];

const CANCELLABLE_STATUSES: ParcelStatus[] = ["PENDING_PAYMENT", "BOOKED"];

export type ParcelStatusFilter =
  | "ALL"
  | "BOOKED"
  | "IN_TRANSIT"
  | "DELIVERED"
  | "CANCELLED";

export const PARCEL_STATUS_FILTERS: {
  value: ParcelStatusFilter;
  label: string;
}[] = [
  { value: "ALL", label: "All statuses" },
  { value: "BOOKED", label: "Booked" },
  { value: "IN_TRANSIT", label: "In transit" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "CANCELLED", label: "Cancelled" },
];

export function matchesStatusFilter(
  status: ParcelStatus,
  filter: ParcelStatusFilter
): boolean {
  if (filter === "ALL") {
    return true;
  }

  if (filter === "BOOKED") {
    return status === "BOOKED" || status === "PENDING_PAYMENT";
  }

  if (filter === "IN_TRANSIT") {
    return IN_TRANSIT_STATUSES.includes(status);
  }

  if (filter === "DELIVERED") {
    return status === "DELIVERED";
  }

  return status === "CANCELLED";
}

export function isCancellable(status: ParcelStatus): boolean {
  return CANCELLABLE_STATUSES.includes(status);
}

export function getParcelStatusLabel(status: ParcelStatus): string {
  return PARCEL_STATUS_LABELS[status] ?? status;
}

export function getParcelPaymentLabel(
  paymentType: ParcelPaymentType
): string {
  return paymentType === "PREPAID" ? "Prepaid" : "Cash on Delivery";
}

export function getParcelPaymentStatusLabel(
  status: ParcelPaymentStatus
): string {
  return PARCEL_PAYMENT_STATUS_LABELS[status] ?? status;
}

export function getParcelStatusBadgeClass(status: ParcelStatus): string {
  if (IN_TRANSIT_STATUSES.includes(status)) {
    return "bg-sky-50 text-sky-700 ring-1 ring-sky-100";
  }

  if (status === "DELIVERED") {
    return "bg-teal-50 text-teal-700 ring-1 ring-teal-100";
  }

  if (status === "CANCELLED") {
    return "bg-rose-50 text-rose-700 ring-1 ring-rose-100";
  }

  if (status === "RETURNED") {
    return "bg-slate-100 text-slate-700 ring-1 ring-slate-200";
  }

  return "bg-amber-50 text-amber-700 ring-1 ring-amber-100";
}

export function formatParcelDate(value?: string): string {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatTaka(amount: number): string {
  return `৳${amount.toLocaleString("en-US")}`;
}
