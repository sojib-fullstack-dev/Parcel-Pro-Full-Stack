import { randomInt } from "node:crypto";
import { Types } from "mongoose";

import env from "../../config/env.js";
import { sslcommerzConfig } from "../../config/sslcommerz.js";
import { Parcel } from "../parcel/parcel.model.js";
import { ParcelStatus, ParcelPaymentStatus } from "../parcel/parcel.interface.js";
import { IPayment, PaymentStatus } from "./payment.interface.js";
import { Payment } from "./payment.model.js";

interface PaymentCustomer {
  id: string;
  email?: string;
  name?: string;
}

export interface PaymentInitiationDto {
  paymentId: string;
  parcelId: string;
  trackingId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  gatewayUrl: string | null;
  expiresAt?: Date;
}

export type GatewayOutcome = "success" | "failed" | "cancelled";

export interface GatewayResult {
  outcome: GatewayOutcome;
  tranId?: string;
  parcelId?: string;
  trackingId?: string;
  message?: string;
}

interface SslcommerzSessionResponse {
  status?: string;
  GatewayPageURL?: string;
  sessionkey?: string;
  store_id?: string;
  failedreason?: string;
}

interface SslcommerzValidationResponse {
  status?: string;
  tran_id?: string;
  amount?: string;
  currency?: string;
  store_id?: string;
  bank_tran_id?: string;
  val_id?: string;
}

const PAYABLE_PARCEL_STATUSES: ParcelStatus[] = [
  "PENDING_PAYMENT",
  "BOOKED",
];

const PAID_PARCEL_PAYMENT_STATUSES: ParcelPaymentStatus[] = [
  "PAID",
  "REFUND_PENDING",
  "REFUNDED",
];

const httpError = (statusCode: number, message: string) => {
  const error = new Error(message) as Error & { statusCode: number };
  error.statusCode = statusCode;
  return error;
};

const readText = (value: unknown): string => {
  if (typeof value === "string") {
    return value.trim();
  }

  if (Array.isArray(value) && typeof value[0] === "string") {
    return value[0].trim();
  }

  return "";
};

const generateProviderTranId = (): string => {
  return `PAY${Date.now().toString(36).toUpperCase()}${randomInt(
    1000,
    10000
  )}`;
};

const toInitiationDto = (
  payment: IPayment & { _id: Types.ObjectId },
  trackingId: string
): PaymentInitiationDto => ({
  paymentId: String(payment._id),
  parcelId: String(payment.parcelId),
  trackingId,
  amount: payment.amount,
  currency: payment.currency,
  status: payment.status,
  gatewayUrl: payment.gatewayUrl ?? null,
  expiresAt: payment.expiresAt,
});

const buildSessionPayload = (
  parcel: {
    trackingId: string;
    _id: Types.ObjectId;
    totalPayable: number;
    sender: {
      name: string;
      phone: string;
      address: string;
      district: string;
      area: string;
    };
    receiver: {
      name: string;
      phone: string;
      address: string;
      district: string;
      area: string;
    };
  },
  tranId: string,
  customer: PaymentCustomer
): URLSearchParams => {
  const payload = new URLSearchParams({
    store_id: sslcommerzConfig.storeId,
    store_passwd: sslcommerzConfig.storePassword,
    total_amount: String(parcel.totalPayable),
    currency: "BDT",
    tran_id: tranId,
    success_url: sslcommerzConfig.successUrl,
    fail_url: sslcommerzConfig.failUrl,
    cancel_url: sslcommerzConfig.cancelUrl,
    ipn_url: sslcommerzConfig.ipnUrl,
    cus_name: parcel.sender.name,
    cus_email: customer.email || "customer@parcelpro.local",
    cus_add1: parcel.sender.address,
    cus_add2: parcel.sender.area,
    cus_city: parcel.sender.district,
    cus_state: parcel.sender.district,
    cus_postcode: "0000",
    cus_country: "Bangladesh",
    cus_phone: parcel.sender.phone,
    ship_name: parcel.receiver.name,
    ship_add1: parcel.receiver.address,
    ship_add2: parcel.receiver.area,
    ship_city: parcel.receiver.district,
    ship_state: parcel.receiver.district,
    ship_postcode: "0000",
    ship_country: "Bangladesh",
    product_name: `Parcel ${parcel.trackingId}`,
    product_category: "Courier service",
    product_profile: "general",
    num_of_item: "1",
    value_a: String(parcel._id),
    value_b: parcel.trackingId,
    value_c: customer.id,
    value_d: "ParcelPro",
  });

  return payload;
};

const createGatewaySession = async (
  parcel: {
    trackingId: string;
    _id: Types.ObjectId;
    totalPayable: number;
    sender: {
      name: string;
      phone: string;
      address: string;
      district: string;
      area: string;
    };
    receiver: {
      name: string;
      phone: string;
      address: string;
      district: string;
      area: string;
    };
  },
  tranId: string,
  customer: PaymentCustomer
): Promise<SslcommerzSessionResponse> => {
  const response = await fetch(sslcommerzConfig.sessionApiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: buildSessionPayload(parcel, tranId, customer).toString(),
    signal: AbortSignal.timeout(15000),
  });

  const body = (await response.json().catch(() => null)) as
    | SslcommerzSessionResponse
    | null;

  if (!response.ok || !body) {
    throw new Error("The payment gateway did not respond.");
  }

  if (body.status !== "SUCCESS" || !body.GatewayPageURL) {
    throw new Error(
      body.failedreason || "The payment gateway rejected the request."
    );
  }

  return body;
};

const validateGatewayPayment = async (
  valId: string
): Promise<SslcommerzValidationResponse> => {
  const url = new URL(sslcommerzConfig.validationApiUrl);
  url.searchParams.set("val_id", valId);
  url.searchParams.set("store_id", sslcommerzConfig.storeId);
  url.searchParams.set("store_passwd", sslcommerzConfig.storePassword);
  url.searchParams.set("format", "json");

  const response = await fetch(url, {
    signal: AbortSignal.timeout(15000),
  });

  const body = (await response.json().catch(() => null)) as
    | SslcommerzValidationResponse
    | null;

  if (!response.ok || !body) {
    throw httpError(502, "Could not verify the payment with SSLCommerz.");
  }

  const gatewayStatus = (body.status ?? "").toUpperCase();

  if (gatewayStatus !== "VALID" && gatewayStatus !== "VALIDATED") {
    throw httpError(400, "The payment could not be validated.");
  }

  return body;
};

const initiatePayment = async (
  parcelId: string,
  customer: PaymentCustomer
): Promise<PaymentInitiationDto> => {
  if (!Types.ObjectId.isValid(parcelId)) {
    throw httpError(404, "Parcel not found.");
  }

  const parcel = await Parcel.findOne({
    _id: parcelId,
    customerId: customer.id,
  });

  if (!parcel) {
    throw httpError(404, "Parcel not found.");
  }

  if (parcel.paymentType !== "PREPAID") {
    throw httpError(
      400,
      "Only prepaid parcels can be paid online. COD parcels are paid on delivery."
    );
  }

  if (!PAYABLE_PARCEL_STATUSES.includes(parcel.status)) {
    throw httpError(400, "This parcel can no longer be paid.");
  }

  const paymentStatus = parcel.paymentStatus ?? "UNPAID";

  if (PAID_PARCEL_PAYMENT_STATUSES.includes(paymentStatus)) {
    throw httpError(400, "This parcel is already paid.");
  }

  const successfulPayment = await Payment.findOne({
    parcelId: parcel._id,
    type: "PREPAID",
    status: "SUCCESS",
  });

  if (successfulPayment) {
    parcel.paymentStatus = "PAID";
    await parcel.save();
    throw httpError(400, "This parcel is already paid.");
  }

  const existingPayment = await Payment.findOne({
    parcelId: parcel._id,
    customerId: customer.id,
    type: "PREPAID",
    status: "PENDING",
    gatewayUrl: { $exists: true, $ne: null },
    expiresAt: { $gt: new Date() },
  }).sort({ createdAt: -1 });

  if (existingPayment?.gatewayUrl) {
    if (parcel.paymentStatus !== "PENDING") {
      parcel.paymentStatus = "PENDING";
      await parcel.save();
    }

    return toInitiationDto(existingPayment, parcel.trackingId);
  }

  const tranId = generateProviderTranId();
  const now = new Date();

  const payment = await Payment.create({
    parcelId: parcel._id,
    customerId: customer.id,
    type: "PREPAID",
    method: "SSLCOMMERZ",
    status: "INITIATED",
    amount: parcel.totalPayable,
    currency: "BDT",
    providerTranId: tranId,
    initiatedAt: now,
    expiresAt: new Date(now.getTime() + 60 * 60 * 1000),
  });

  parcel.paymentStatus = "PENDING";
  await parcel.save();

  try {
    const gateway = await createGatewaySession(parcel, tranId, customer);

    payment.status = "PENDING";
    payment.gatewayUrl = gateway.GatewayPageURL;
    payment.providerSessionKey = gateway.sessionkey;
    payment.providerStatus = gateway.status;
    payment.providerResponse = {
      status: gateway.status,
      store_id: gateway.store_id,
    };
    await payment.save();

    return toInitiationDto(payment, parcel.trackingId);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Could not start the payment.";

    payment.status = "FAILED";
    payment.failureReason = message;
    payment.failedAt = new Date();
    await payment.save();

    parcel.paymentStatus = "FAILED";
    await parcel.save();

    throw httpError(
      502,
      "Could not connect to the payment gateway. Please try again."
    );
  }
};

const verifyPayment = async (tranId: string, valId: string): Promise<void> => {
  const payment = await Payment.findOne({ providerTranId: tranId });

  if (!payment) {
    throw httpError(404, "Payment not found.");
  }

  if (payment.status === "SUCCESS") {
    return;
  }

  const validation = await validateGatewayPayment(valId);
  const gatewayStatus = (validation.status ?? "").toUpperCase();

  if (validation.tran_id !== tranId) {
    throw httpError(400, "The payment transaction does not match.");
  }

  const amount = Number(validation.amount);

  if (!Number.isFinite(amount) || Math.abs(amount - payment.amount) > 0.01) {
    throw httpError(400, "The payment amount does not match.");
  }

  if (validation.currency && validation.currency !== payment.currency) {
    throw httpError(400, "The payment currency does not match.");
  }

  if (
    validation.store_id &&
    validation.store_id !== sslcommerzConfig.storeId
  ) {
    throw httpError(400, "The payment store does not match.");
  }

  payment.status = "SUCCESS";
  payment.providerTransactionId =
    validation.bank_tran_id || payment.providerTransactionId;
  payment.providerValidationId = valId;
  payment.providerStatus = gatewayStatus;
  payment.providerResponse = {
    status: gatewayStatus,
    store_id: validation.store_id,
  };
  payment.failureReason = undefined;
  payment.paidAt = new Date();
  await payment.save();

  const parcel = await Parcel.findById(payment.parcelId);

  if (!parcel) {
    return;
  }

  if (
    parcel.status === "CANCELLED" ||
    parcel.status === "DELIVERED" ||
    parcel.status === "RETURNED"
  ) {
    parcel.paymentStatus = "REFUND_PENDING";
  } else {
    parcel.paymentStatus = "PAID";

    if (parcel.status === "PENDING_PAYMENT") {
      parcel.status = "BOOKED";
    }
  }

  await parcel.save();
};

const handleGatewayResult = async (
  outcome: GatewayOutcome,
  payload: Record<string, unknown>
): Promise<GatewayResult> => {
  const tranId = readText(payload.tran_id);

  if (!tranId) {
    return {
      outcome: "failed",
      message: "The payment transaction was not provided.",
    };
  }

  const payment = await Payment.findOne({ providerTranId: tranId });
  const parcel = payment ? await Parcel.findById(payment.parcelId) : null;
  const base: GatewayResult = {
    outcome: "failed",
    tranId,
    parcelId: payment ? String(payment.parcelId) : undefined,
    trackingId: parcel?.trackingId,
  };

  if (outcome === "success") {
    const valId = readText(payload.val_id);

    if (!payment || !valId) {
      return {
        ...base,
        message: "The payment could not be verified.",
      };
    }

    try {
      await verifyPayment(tranId, valId);
      return { ...base, outcome: "success" };
    } catch (error) {
      if (payment.status !== "SUCCESS") {
        payment.status = "FAILED";
        payment.failureReason =
          error instanceof Error ? error.message : "Payment verification failed.";
        payment.failedAt = new Date();
        await payment.save();

        if (
          parcel &&
          parcel.paymentStatus !== "PAID" &&
          parcel.paymentStatus !== "REFUND_PENDING" &&
          parcel.paymentStatus !== "REFUNDED"
        ) {
          parcel.paymentStatus = "FAILED";
          await parcel.save();
        }
      }

      return {
        ...base,
        message: "The payment could not be verified.",
      };
    }
  }

  // The customer came back through the fail or cancel page. Only close a
  // payment that is still waiting; never downgrade one the IPN already
  // verified as successful.
  if (payment && (payment.status === "INITIATED" || payment.status === "PENDING")) {
    payment.status = outcome === "cancelled" ? "CANCELLED" : "FAILED";
    payment.failureReason =
      outcome === "cancelled"
        ? "The customer cancelled the payment."
        : "The payment failed at the gateway.";
    payment.failedAt = new Date();
    await payment.save();

    if (
      parcel &&
      parcel.paymentStatus !== "PAID" &&
      parcel.paymentStatus !== "REFUND_PENDING" &&
      parcel.paymentStatus !== "REFUNDED"
    ) {
      parcel.paymentStatus = "FAILED";
      await parcel.save();
    }
  }

  return {
    ...base,
    outcome: outcome === "cancelled" ? "cancelled" : "failed",
    message:
      outcome === "cancelled"
        ? "The payment was cancelled."
        : "The payment failed.",
  };
};

const getResultUrl = (result: GatewayResult): string => {
  const url = new URL("/dashboard/customer/payments/result", env.CLIENT_URL);

  url.searchParams.set("status", result.outcome);

  if (result.tranId) {
    url.searchParams.set("tran_id", result.tranId);
  }

  if (result.parcelId) {
    url.searchParams.set("parcel", result.parcelId);
  }

  if (result.trackingId) {
    url.searchParams.set("tracking", result.trackingId);
  }

  return url.toString();
};

export const PaymentService = {
  initiatePayment,
  verifyPayment,
  handleGatewayResult,
  getResultUrl,
};
