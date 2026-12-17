import mongoose, { Types } from "mongoose";

import { Branch } from "../branch/branch.model.js";
import { Parcel } from "../parcel/parcel.model.js";
import {
  ParcelPaymentStatus,
  ParcelPaymentType,
  ParcelStatus,
} from "../parcel/parcel.interface.js";
import { Payment } from "../payment/payment.model.js";
import { PaymentStatus } from "../payment/payment.interface.js";

interface UserSummary {
  name: string;
  email: string;
  role?: string | null;
}

const readUserMap = async (
  ids: string[]
): Promise<Map<string, UserSummary>> => {
  const userMap = new Map<string, UserSummary>();
  const uniqueIds = [...new Set(ids.filter(Boolean))];

  if (uniqueIds.length === 0) {
    return userMap;
  }

  const db = mongoose.connection.db;

  if (!db) {
    return userMap;
  }

  const objectIds = uniqueIds
    .filter((id) => Types.ObjectId.isValid(id))
    .map((id) => new Types.ObjectId(id));

  const users = await db
    .collection("user")
    .find({
      $or: [
        { _id: { $in: uniqueIds as never[] } },
        { _id: { $in: objectIds as never[] } },
      ],
    })
    .project({ name: 1, email: 1, role: 1 })
    .toArray();

  for (const user of users) {
    userMap.set(String(user._id), {
      name: typeof user.name === "string" ? user.name : "",
      email: typeof user.email === "string" ? user.email : "",
      role: typeof user.role === "string" ? user.role : null,
    });
  }

  return userMap;
};

const readBranchMap = async (
  ids: Types.ObjectId[]
): Promise<Map<string, { name: string; branchCode: string }>> => {
  const branchMap = new Map<string, { name: string; branchCode: string }>();

  if (ids.length === 0) {
    return branchMap;
  }

  const branches = await Branch.find({ _id: { $in: ids } })
    .select({ name: 1, branchCode: 1 })
    .lean();

  for (const branch of branches) {
    branchMap.set(String(branch._id), {
      name: branch.name,
      branchCode: branch.branchCode,
    });
  }

  return branchMap;
};

const normalizeParcelStatus = (status?: string | null): ParcelStatus =>
  (status ?? "BOOKED") as ParcelStatus;

const normalizePaymentStatus = (
  status?: string | null
): ParcelPaymentStatus => (status ?? "UNPAID") as ParcelPaymentStatus;

export interface AdminPaymentDto {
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
  initiatedAt?: Date;
  paidAt?: Date;
  failedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CodDeliveredParcelDto {
  id: string;
  trackingId: string;
  customerName: string | null;
  customerEmail: string | null;
  totalPayable: number;
  paymentStatus: ParcelPaymentStatus;
  deliveredAt?: Date;
  paidAt?: Date;
  collectedAmount: number;
}

export interface AdminPaymentsResponse {
  payments: AdminPaymentDto[];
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
  codDeliveredParcels: CodDeliveredParcelDto[];
}

const listAdminPayments = async (): Promise<AdminPaymentsResponse> => {
  const payments = await Payment.find({}).sort({ createdAt: -1 }).lean();
  const parcelIds = [
    ...new Set(payments.map((payment) => String(payment.parcelId))),
  ];

  const [parcels, codParcels, codPayments] = await Promise.all([
    Parcel.find({ _id: { $in: parcelIds } })
      .select({
        trackingId: 1,
        customerId: 1,
      })
      .lean(),
    Parcel.find({ paymentType: "COD" }).sort({ updatedAt: -1 }).lean(),
    Payment.find({ type: "COD", status: "SUCCESS" }).lean(),
  ]);

  const parcelMap = new Map(
    parcels.map((parcel) => [String(parcel._id), parcel])
  );
  const codPaymentsByParcel = new Map<string, { amount: number; paidAt?: Date }>();

  for (const codPayment of codPayments) {
    const key = String(codPayment.parcelId);
    const current = codPaymentsByParcel.get(key);
    codPaymentsByParcel.set(key, {
      amount: (current?.amount ?? 0) + codPayment.amount,
      paidAt: codPayment.paidAt ?? current?.paidAt,
    });
  }

  const deliveredCod = codParcels.filter(
    (parcel) => normalizeParcelStatus(parcel.status) === "DELIVERED"
  );

  const userIds = [
    ...payments.map((payment) => payment.customerId),
    ...deliveredCod.map((parcel) => parcel.customerId),
  ];
  const userMap = await readUserMap(userIds);

  const paymentDtos: AdminPaymentDto[] = payments.map((payment) => {
    const parcel = parcelMap.get(String(payment.parcelId));
    const user = userMap.get(payment.customerId);

    return {
      id: String(payment._id),
      transactionId: payment.providerTranId || String(payment._id),
      parcelId: String(payment.parcelId),
      trackingId: parcel?.trackingId ?? null,
      customerId: payment.customerId,
      customerName: user?.name || null,
      customerEmail: user?.email || null,
      type: payment.type,
      method: payment.method,
      status: payment.status,
      amount: payment.amount,
      currency: payment.currency,
      providerTranId: payment.providerTranId ?? null,
      failureReason: payment.failureReason ?? null,
      initiatedAt: payment.initiatedAt,
      paidAt: payment.paidAt,
      failedAt: payment.failedAt,
      createdAt: payment.createdAt,
      updatedAt: payment.updatedAt,
    };
  });

  const codDeliveredParcels: CodDeliveredParcelDto[] = deliveredCod.map(
    (parcel) => {
      const user = userMap.get(parcel.customerId);
      const codPayment = codPaymentsByParcel.get(String(parcel._id));

      return {
        id: String(parcel._id),
        trackingId: parcel.trackingId,
        customerName: user?.name || null,
        customerEmail: user?.email || null,
        totalPayable: parcel.totalPayable,
        paymentStatus: normalizePaymentStatus(parcel.paymentStatus),
        deliveredAt: parcel.updatedAt,
        paidAt: codPayment?.paidAt,
        collectedAmount: codPayment?.amount ?? 0,
      };
    }
  );

  const summary = paymentDtos.reduce(
    (accumulator, payment) => {
      accumulator.totalPayments += 1;

      if (payment.status === "SUCCESS" && payment.type === "PREPAID") {
        accumulator.prepaidCollected += payment.amount;
        accumulator.onlineSuccessCount += 1;
      }

      if (payment.status === "SUCCESS" && payment.type === "COD") {
        accumulator.codCollected += payment.amount;
      }

      if (payment.status === "PENDING" || payment.status === "INITIATED") {
        accumulator.pendingCount += 1;
        accumulator.pendingAmount += payment.amount;
      }

      if (payment.status === "FAILED") {
        accumulator.failedCount += 1;
      }

      if (payment.status === "CANCELLED") {
        accumulator.cancelledCount += 1;
      }

      if (payment.status === "REFUND_PENDING") {
        accumulator.refundPendingCount += 1;
        accumulator.refundPendingAmount += payment.amount;
      }

      if (payment.status === "REFUNDED") {
        accumulator.refundedAmount += payment.amount;
      }

      return accumulator;
    },
    {
      totalPayments: 0,
      prepaidCollected: 0,
      onlineSuccessCount: 0,
      pendingCount: 0,
      pendingAmount: 0,
      failedCount: 0,
      cancelledCount: 0,
      refundPendingCount: 0,
      refundPendingAmount: 0,
      refundedAmount: 0,
      codCollected: 0,
      currency: "BDT",
    }
  );

  const codDeliveredExpected = codDeliveredParcels.reduce(
    (sum, parcel) => sum + parcel.totalPayable,
    0
  );
  const codDeliveredCollected = codDeliveredParcels.reduce(
    (sum, parcel) => sum + parcel.collectedAmount,
    0
  );

  return {
    payments: paymentDtos,
    summary: {
      ...summary,
      codDeliveredParcelCount: codDeliveredParcels.length,
      codDeliveredExpected,
      codDeliveredCollected,
      codDeliveredOutstanding: Math.max(
        0,
        codDeliveredExpected - codDeliveredCollected
      ),
    },
    codDeliveredParcels,
  };
};

export interface AdminOverviewResponse {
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
  counts: {
    customers: number;
    operators: number;
    admins: number;
    branches: number;
    activeBranches: number;
  };
  averageDeliveryHours: number | null;
  payments: {
    successCount: number;
    pendingCount: number;
    failedCount: number;
    cancelledCount: number;
    refundPendingCount: number;
    refundPendingAmount: number;
  };
}

const ACTIVE_TRANSIT_STATUSES: ParcelStatus[] = [
  "RECEIVED_AT_ORIGIN",
  "IN_TRANSIT",
  "AT_DESTINATION_BRANCH",
  "OUT_FOR_DELIVERY",
];

const getAdminOverview = async (): Promise<AdminOverviewResponse> => {
  const [parcels, payments, branchTotal, branchActive, customers, operators, admins] =
    await Promise.all([
      Parcel.find({})
        .select({
          status: 1,
          paymentStatus: 1,
          paymentType: 1,
          totalPayable: 1,
          createdAt: 1,
          updatedAt: 1,
        })
        .lean(),
      Payment.find({})
        .select({ status: 1, type: 1, amount: 1 })
        .lean(),
      Branch.countDocuments({}),
      Branch.countDocuments({ isActive: { $ne: false } }),
      mongoose.connection.db
        ? mongoose.connection.db.collection("user").countDocuments({ role: "CUSTOMER" })
        : Promise.resolve(0),
      mongoose.connection.db
        ? mongoose.connection.db.collection("user").countDocuments({ role: "OPERATOR" })
        : Promise.resolve(0),
      mongoose.connection.db
        ? mongoose.connection.db.collection("user").countDocuments({ role: "ADMIN" })
        : Promise.resolve(0),
    ]);

  const parcelStats = {
    total: parcels.length,
    delivered: 0,
    inTransit: 0,
    cancelled: 0,
    booked: 0,
    pendingPayment: 0,
  };
  let codOutstanding = 0;
  let deliveredDurationHours = 0;
  let deliveredDurationCount = 0;

  for (const parcel of parcels) {
    const status = normalizeParcelStatus(parcel.status);
    const paymentStatus = normalizePaymentStatus(parcel.paymentStatus);

    if (status === "DELIVERED") {
      parcelStats.delivered += 1;

      if (parcel.createdAt && parcel.updatedAt) {
        const durationHours =
          (new Date(parcel.updatedAt).getTime() -
            new Date(parcel.createdAt).getTime()) /
          (1000 * 60 * 60);

        if (Number.isFinite(durationHours) && durationHours >= 0) {
          deliveredDurationHours += durationHours;
          deliveredDurationCount += 1;
        }
      }
    } else if (status === "CANCELLED" || status === "RETURNED") {
      parcelStats.cancelled += 1;
    } else if (ACTIVE_TRANSIT_STATUSES.includes(status)) {
      parcelStats.inTransit += 1;
    } else if (status === "PENDING_PAYMENT") {
      parcelStats.pendingPayment += 1;
    } else {
      parcelStats.booked += 1;
    }

    if (
      parcel.paymentType === "COD" &&
      status !== "DELIVERED" &&
      status !== "CANCELLED" &&
      status !== "RETURNED" &&
      paymentStatus !== "PAID"
    ) {
      codOutstanding += parcel.totalPayable;
    }
  }

  const paymentStats = {
    successCount: 0,
    pendingCount: 0,
    failedCount: 0,
    cancelledCount: 0,
    refundPendingCount: 0,
    refundPendingAmount: 0,
  };
  const revenue = {
    prepaidCollected: 0,
    codCollected: 0,
    refunded: 0,
    totalCollected: 0,
    currency: "BDT",
  };

  for (const payment of payments) {
    if (payment.status === "SUCCESS") {
      paymentStats.successCount += 1;

      if (payment.type === "PREPAID") {
        revenue.prepaidCollected += payment.amount;
      }

      if (payment.type === "COD") {
        revenue.codCollected += payment.amount;
      }
    } else if (payment.status === "PENDING" || payment.status === "INITIATED") {
      paymentStats.pendingCount += 1;
    } else if (payment.status === "FAILED") {
      paymentStats.failedCount += 1;
    } else if (payment.status === "CANCELLED") {
      paymentStats.cancelledCount += 1;
    } else if (payment.status === "REFUND_PENDING") {
      paymentStats.refundPendingCount += 1;
      paymentStats.refundPendingAmount += payment.amount;
    }

    if (payment.status === "REFUNDED") {
      revenue.refunded += payment.amount;
    }
  }

  revenue.totalCollected = revenue.prepaidCollected + revenue.codCollected;

  return {
    parcels: parcelStats,
    revenue,
    codOutstanding,
    deliverySuccessRate:
      parcelStats.total > 0
        ? Number((parcelStats.delivered / parcelStats.total).toFixed(4))
        : 0,
    averageDeliveryHours:
      deliveredDurationCount > 0
        ? Number(
            (deliveredDurationHours / deliveredDurationCount).toFixed(1)
          )
        : null,
    counts: {
      customers,
      operators,
      admins,
      branches: branchTotal,
      activeBranches: branchActive,
    },
    payments: paymentStats,
  };
};

export interface AdminParcelDto {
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
  paymentType: ParcelPaymentType;
  paymentStatus: ParcelPaymentStatus;
  status: ParcelStatus;
  totalPayable: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const listAdminParcels = async (): Promise<AdminParcelDto[]> => {
  const parcels = await Parcel.find({}).sort({ createdAt: -1 }).lean();

  if (parcels.length === 0) {
    return [];
  }

  const branchIds = parcels.flatMap((parcel) => [
    parcel.originBranchId,
    parcel.destinationBranchId,
  ]);
  const [branchMap, userMap] = await Promise.all([
    readBranchMap(branchIds),
    readUserMap(parcels.map((parcel) => parcel.customerId)),
  ]);

  return parcels.map((parcel) => {
    const user = userMap.get(parcel.customerId);

    return {
      id: String(parcel._id),
      trackingId: parcel.trackingId,
      customerId: parcel.customerId,
      customerName: user?.name || null,
      customerEmail: user?.email || null,
      originDistrict: parcel.originDistrict,
      destinationDistrict: parcel.destinationDistrict,
      originBranchName:
        branchMap.get(String(parcel.originBranchId))?.name ?? null,
      destinationBranchName:
        branchMap.get(String(parcel.destinationBranchId))?.name ?? null,
      senderName: parcel.sender?.name ?? "",
      receiverName: parcel.receiver?.name ?? "",
      weightKg: parcel.weightKg,
      description: parcel.description,
      paymentType: parcel.paymentType,
      paymentStatus: normalizePaymentStatus(parcel.paymentStatus),
      status: normalizeParcelStatus(parcel.status),
      totalPayable: parcel.totalPayable,
      createdAt: parcel.createdAt,
      updatedAt: parcel.updatedAt,
    };
  });
};

export const AdminService = {
  listAdminPayments,
  getAdminOverview,
  listAdminParcels,
};
