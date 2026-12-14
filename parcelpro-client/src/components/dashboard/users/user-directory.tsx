"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw, Search, UserRound } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/dashboard/layout/data-table";
import { EmptyState } from "@/components/dashboard/layout/empty-state";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth/client";
import { cn } from "cn";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role?: string | null;
  banned?: boolean | null;
  createdAt?: string | Date;
}

const ROLE_STYLES: Record<string, string> = {
  ADMIN: "bg-teal-50 text-teal-700",
  OPERATOR: "bg-sky-50 text-sky-700",
  CUSTOMER: "bg-slate-100 text-slate-700",
};

function formatJoined(value?: string | Date): string {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function UserDirectory() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = useCallback(async (): Promise<AdminUser[]> => {
    const result = await authClient.admin.listUsers({
      query: {
        limit: 100,
        offset: 0,
        sortBy: "createdAt",
        sortDirection: "desc",
      },
    });

    if (result.error) {
      throw new Error(result.error.message || "Could not load users.");
    }

    return (result.data?.users ?? []) as AdminUser[];
  }, []);

  useEffect(() => {
    let cancelled = false;

    fetchUsers()
      .then((data) => {
        if (!cancelled) {
          setUsers(data);
          setError(null);
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setUsers([]);
          setError(
            cause instanceof Error
              ? cause.message
              : "Could not reach the authentication server."
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [fetchUsers]);

  const refresh = async () => {
    setIsLoading(true);
    setError(null);

    try {
      setUsers(await fetchUsers());
    } catch (cause) {
      setUsers([]);
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not reach the authentication server."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const normalizedQuery = query.trim().toLowerCase();
  const visibleUsers = normalizedQuery
    ? users.filter(
        (user) =>
          user.name.toLowerCase().includes(normalizedQuery) ||
          user.email.toLowerCase().includes(normalizedQuery)
      )
    : users;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name or email"
            aria-label="Search users"
            className="h-9 border-slate-200 bg-white pl-9 text-slate-900"
          />
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void refresh()}
          disabled={isLoading}
          className="gap-1.5 border-slate-200 text-slate-700"
        >
          <RefreshCw
            className={cn("size-4", isLoading && "animate-spin")}
            aria-hidden="true"
          />
          Refresh
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-12 text-sm text-slate-500">
          <Loader2
            className="mr-2 size-5 animate-spin text-teal-600"
            aria-hidden="true"
          />
          Loading users...
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      ) : (
        <DataTable
          rows={visibleUsers}
          getRowKey={(user) => user.id}
          empty={
            <EmptyState
              icon={UserRound}
              title={normalizedQuery ? "No matching users" : "No users found"}
              description={
                normalizedQuery
                  ? "Try a different name or email address."
                  : "Registered users will appear here."
              }
            />
          }
          columns={[
            {
              header: "User",
              cell: (user) => (
                <div className="flex items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-600">
                    {getInitials(user.name) || "U"}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {user.email}
                    </p>
                  </div>
                </div>
              ),
            },
            {
              header: "Role",
              cell: (user) => (
                <Badge
                  variant="secondary"
                  className={cn(
                    ROLE_STYLES[user.role ?? "CUSTOMER"] ??
                      ROLE_STYLES.CUSTOMER
                  )}
                >
                  {user.role ?? "CUSTOMER"}
                </Badge>
              ),
            },
            {
              header: "Status",
              cell: (user) =>
                user.banned ? (
                  <Badge variant="destructive">Deactivated</Badge>
                ) : (
                  <Badge
                    variant="secondary"
                    className="bg-emerald-50 text-emerald-700"
                  >
                    Active
                  </Badge>
                ),
            },
            {
              header: "Joined",
              cell: (user) => (
                <span className="text-sm text-slate-500">
                  {formatJoined(user.createdAt)}
                </span>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
