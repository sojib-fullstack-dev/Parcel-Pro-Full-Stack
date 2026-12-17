"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Ban,
  KeyRound,
  Loader2,
  RefreshCw,
  Search,
  UserCheck,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/dashboard/layout/data-table";
import { EmptyState } from "@/components/dashboard/layout/empty-state";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatRole, normalizeRole } from "@/lib/auth/roles";
import {
  type AdminUser,
  banAdminUser,
  changeAdminUserRole,
  fetchAdminUsers,
  revokeAdminUserSessions,
  unbanAdminUser,
} from "@/lib/users";
import { cn } from "cn";

type RoleFilter = "ALL" | "CUSTOMER" | "OPERATOR" | "ADMIN";
type StatusFilter = "ALL" | "ACTIVE" | "BANNED";

const ROLE_FILTERS: { value: RoleFilter; label: string }[] = [
  { value: "ALL", label: "All roles" },
  { value: "CUSTOMER", label: "Customers" },
  { value: "OPERATOR", label: "Operators" },
  { value: "ADMIN", label: "Admins" },
];

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "BANNED", label: "Deactivated" },
];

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

interface UserDirectoryProps {
  currentUserId: string;
}

export function UserDirectory({ currentUserId }: UserDirectoryProps) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    const data = await fetchAdminUsers();
    setUsers(data);
    setError(null);
  }, []);

  useEffect(() => {
    let cancelled = false;

    fetchAdminUsers()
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
              : "Could not reach the server."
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
  }, []);

  const refresh = async () => {
    setIsLoading(true);
    setError(null);

    try {
      await loadUsers();
    } catch (cause) {
      setUsers([]);
      setError(
        cause instanceof Error ? cause.message : "Could not reach the server."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const replaceUser = (updated: AdminUser) => {
    setUsers((current) =>
      current.map((user) => (user.id === updated.id ? updated : user))
    );
  };

  const handleToggleBan = async (user: AdminUser) => {
    let reason: string | null = "";

    if (user.banned) {
      if (!window.confirm(`Unban ${user.name}? They will be able to sign in again.`)) {
        return;
      }
    } else {
      reason = window.prompt(
        `Ban ${user.name}? Enter a reason (optional):`,
        ""
      );

      if (reason === null) {
        return;
      }
    }

    const action = user.banned ? "unban" : "ban";
    setBusyKey(`${user.id}:${action}`);

    try {
      const updated = user.banned
        ? await unbanAdminUser(user.id)
        : await banAdminUser(user.id, reason?.trim());

      replaceUser(updated);
      toast.success(
        user.banned ? "User unbanned." : "User banned and sessions revoked."
      );
    } catch (cause) {
      toast.error(
        cause instanceof Error
          ? cause.message
          : "Could not update the user account."
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleRoleChange = async (
    user: AdminUser,
    nextRole: "CUSTOMER" | "ADMIN"
  ) => {
    const currentRole = normalizeRole(user.role) ?? "CUSTOMER";

    if (currentRole === nextRole) {
      return;
    }

    if (
      !window.confirm(
        `Change ${user.name}'s role from ${formatRole(
          currentRole
        )} to ${formatRole(nextRole)}? Their sessions will be revoked.`
      )
    ) {
      return;
    }

    setBusyKey(`${user.id}:role`);

    try {
      const updated = await changeAdminUserRole(user.id, nextRole);
      replaceUser(updated);
      toast.success(`Role changed to ${formatRole(nextRole)}.`);
    } catch (cause) {
      toast.error(
        cause instanceof Error
          ? cause.message
          : "Could not change the user role."
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleRevokeSessions = async (user: AdminUser) => {
    if (
      !window.confirm(
        `Revoke all active sessions for ${user.name}? They will need to sign in again.`
      )
    ) {
      return;
    }

    setBusyKey(`${user.id}:revoke`);

    try {
      const result = await revokeAdminUserSessions(user.id);
      toast.success(
        `${result.sessionsRevoked} ${
          result.sessionsRevoked === 1 ? "session" : "sessions"
        } revoked.`
      );
    } catch (cause) {
      toast.error(
        cause instanceof Error
          ? cause.message
          : "Could not revoke the user sessions."
      );
    } finally {
      setBusyKey(null);
    }
  };

  const visibleUsers = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return users.filter((user) => {
      const role = normalizeRole(user.role) ?? "CUSTOMER";

      if (roleFilter !== "ALL" && role !== roleFilter) {
        return false;
      }

      if (statusFilter === "ACTIVE" && user.banned) {
        return false;
      }

      if (statusFilter === "BANNED" && !user.banned) {
        return false;
      }

      if (!normalizedQuery) {
        return true;
      }

      const haystack = [
        user.name,
        user.email,
        user.phone,
        user.employeeId,
        user.branchName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(normalizedQuery);
    });
  }, [users, query, roleFilter, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name, email or phone"
              aria-label="Search users"
              className="h-9 border-slate-200 bg-white pl-9 text-slate-900"
            />
          </div>

          <Select
            value={roleFilter}
            onValueChange={(value) =>
              setRoleFilter((value ?? "ALL") as RoleFilter)
            }
          >
            <SelectTrigger
              aria-label="Filter users by role"
              className="h-9 w-full border-slate-200 bg-white text-sm text-slate-700 sm:w-40"
            >
              <SelectValue placeholder="Role">
                {ROLE_FILTERS.find((filter) => filter.value === roleFilter)
                  ?.label ?? "All roles"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {ROLE_FILTERS.map((filter) => (
                <SelectItem key={filter.value} value={filter.value}>
                  {filter.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={statusFilter}
            onValueChange={(value) =>
              setStatusFilter((value ?? "ALL") as StatusFilter)
            }
          >
            <SelectTrigger
              aria-label="Filter users by status"
              className="h-9 w-full border-slate-200 bg-white text-sm text-slate-700 sm:w-40"
            >
              <SelectValue placeholder="Status">
                {STATUS_FILTERS.find(
                  (filter) => filter.value === statusFilter
                )?.label ?? "All statuses"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {STATUS_FILTERS.map((filter) => (
                <SelectItem key={filter.value} value={filter.value}>
                  {filter.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void refresh()}
          disabled={isLoading}
          className="w-fit gap-1.5 border-slate-200 text-slate-700"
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
          <p>{error}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refresh()}
            className="mt-3 border-rose-200 bg-white text-rose-700 hover:bg-rose-100"
          >
            Try again
          </Button>
        </div>
      ) : (
        <>
          <p className="text-xs text-slate-500">
            Showing {visibleUsers.length} of {users.length}{" "}
            {users.length === 1 ? "user" : "users"}
          </p>

          <DataTable
            rows={visibleUsers}
            getRowKey={(user) => user.id}
            empty={
              <EmptyState
                icon={UserRound}
                title={
                  users.length === 0 ? "No users found" : "No matching users"
                }
                description={
                  users.length === 0
                    ? "Registered users will appear here."
                    : "Try a different search or filter."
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
                        {user.id === currentUserId && (
                          <span className="ml-2 text-xs font-normal text-slate-400">
                            (you)
                          </span>
                        )}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {user.email}
                        {user.phone ? ` · ${user.phone}` : ""}
                      </p>
                      {(user.employeeId || user.branchName) && (
                        <p className="truncate text-xs text-slate-400">
                          {[user.employeeId, user.branchName]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      )}
                    </div>
                  </div>
                ),
              },
              {
                header: "Role",
                cell: (user) => {
                  const role = normalizeRole(user.role) ?? "CUSTOMER";

                  return (
                    <Badge
                      variant="secondary"
                      className={cn(ROLE_STYLES[role] ?? ROLE_STYLES.CUSTOMER)}
                    >
                      {formatRole(role)}
                    </Badge>
                  );
                },
              },
              {
                header: "Status",
                cell: (user) => (
                  <div className="space-y-1">
                    {user.banned ? (
                      <Badge variant="destructive">Deactivated</Badge>
                    ) : (
                      <Badge
                        variant="secondary"
                        className="bg-emerald-50 text-emerald-700"
                      >
                        Active
                      </Badge>
                    )}
                    {user.banned && user.banReason && (
                      <p className="max-w-44 text-xs text-slate-400">
                        {user.banReason}
                      </p>
                    )}
                  </div>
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
              {
                header: "Actions",
                cell: (user) => {
                  const isSelf = user.id === currentUserId;
                  const role = normalizeRole(user.role) ?? "CUSTOMER";
                  const rowBusy = busyKey?.startsWith(`${user.id}:`) ?? false;

                  if (isSelf) {
                    return (
                      <span className="text-xs font-medium text-slate-400">
                        Your account
                      </span>
                    );
                  }

                  return (
                    <div className="flex flex-wrap items-center gap-2">
                      <Select
                        value={role}
                        onValueChange={(value) => {
                          if (value === "CUSTOMER" || value === "ADMIN") {
                            void handleRoleChange(user, value);
                          }
                        }}
                      >
                        <SelectTrigger
                          aria-label={`Change role for ${user.name}`}
                          disabled={rowBusy}
                          className="h-8 w-32 border-slate-200 bg-white text-xs text-slate-700"
                        >
                          <SelectValue>{formatRole(role)}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="OPERATOR" disabled>
                            Operator
                          </SelectItem>
                          <SelectItem value="CUSTOMER">Customer</SelectItem>
                          <SelectItem value="ADMIN">Admin</SelectItem>
                        </SelectContent>
                      </Select>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void handleToggleBan(user)}
                        disabled={rowBusy}
                        className={cn(
                          "h-8 gap-1.5",
                          user.banned
                            ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                            : "border-rose-200 text-rose-700 hover:bg-rose-50"
                        )}
                      >
                        {busyKey === `${user.id}:${user.banned ? "unban" : "ban"}` ? (
                          <Loader2
                            className="size-3.5 animate-spin"
                            aria-hidden="true"
                          />
                        ) : user.banned ? (
                          <UserCheck className="size-3.5" aria-hidden="true" />
                        ) : (
                          <Ban className="size-3.5" aria-hidden="true" />
                        )}
                        {user.banned ? "Unban" : "Ban"}
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void handleRevokeSessions(user)}
                        disabled={rowBusy}
                        className="h-8 gap-1.5 border-slate-200 text-slate-700"
                      >
                        {busyKey === `${user.id}:revoke` ? (
                          <Loader2
                            className="size-3.5 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <KeyRound className="size-3.5" aria-hidden="true" />
                        )}
                        Revoke sessions
                      </Button>
                    </div>
                  );
                },
              },
            ]}
          />
        </>
      )}
    </div>
  );
}
