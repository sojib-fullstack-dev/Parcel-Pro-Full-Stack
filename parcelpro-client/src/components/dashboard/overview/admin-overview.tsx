"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  CreditCard,
  Package,
  Truck,
  UserCog,
  Users,
} from "lucide-react";

import { StatCard } from "@/components/dashboard/layout/stat-card";
import { authClient } from "@/lib/auth/client";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface OverviewCounts {
  customers: number | null;
  operators: number | null;
  branches: number | null;
}

async function readRoleCount(role: string): Promise<number | null> {
  try {
    const result = await authClient.admin.listUsers({
      query: {
        limit: 1,
        offset: 0,
        filterField: "role",
        filterValue: role,
      },
    });

    if (result.error) {
      return null;
    }

    return result.data?.total ?? 0;
  } catch {
    return null;
  }
}

async function readBranchCount(): Promise<number | null> {
  try {
    const response = await fetch(`${API_URL}/api/v1/branches`, {
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    const body = (await response.json()) as { data?: unknown };
    return Array.isArray(body.data) ? body.data.length : null;
  } catch {
    return null;
  }
}

function displayValue(value: number | null, isLoading: boolean): string {
  if (isLoading) {
    return "—";
  }

  return value === null ? "—" : value.toLocaleString("en-BD");
}

function countHint(
  value: number | null,
  isLoading: boolean,
  emptyHint: string
): string {
  if (isLoading) {
    return "Loading...";
  }

  if (value === null) {
    return "Unavailable right now";
  }

  return value === 0 ? emptyHint : "Registered in ParcelPro";
}

export function AdminOverview() {
  const [counts, setCounts] = useState<OverviewCounts>({
    customers: null,
    operators: null,
    branches: null,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadCounts() {
      const [customers, operators, branches] = await Promise.all([
        readRoleCount("CUSTOMER"),
        readRoleCount("OPERATOR"),
        readBranchCount(),
      ]);

      if (cancelled) {
        return;
      }

      setCounts({ customers, operators, branches });
      setIsLoading(false);
    }

    void loadCounts();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <StatCard
        label="Customers"
        value={displayValue(counts.customers, isLoading)}
        hint={countHint(counts.customers, isLoading, "No customers yet")}
        icon={Users}
        tone="teal"
      />
      <StatCard
        label="Operators"
        value={displayValue(counts.operators, isLoading)}
        hint={countHint(counts.operators, isLoading, "No operators yet")}
        icon={UserCog}
        tone="blue"
      />
      <StatCard
        label="Branches"
        value={displayValue(counts.branches, isLoading)}
        hint={countHint(counts.branches, isLoading, "No branches yet")}
        icon={Building2}
        tone="amber"
      />
      <StatCard
        label="Parcels"
        value="0"
        hint="No parcel records yet"
        icon={Package}
        tone="slate"
      />
      <StatCard
        label="Deliveries"
        value="0"
        hint="No delivery records yet"
        icon={Truck}
        tone="slate"
      />
      <StatCard
        label="Payments"
        value="৳0"
        hint="No payment records yet"
        icon={CreditCard}
        tone="slate"
      />
    </div>
  );
}
