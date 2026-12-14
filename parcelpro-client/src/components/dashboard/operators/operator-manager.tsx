"use client";

import { type FormEvent, useCallback, useEffect, useState } from "react";
import {
  Loader2,
  RefreshCw,
  UserCheck,
  UserPlus,
  UserX,
} from "lucide-react";
import { toast } from "sonner";

import { PasswordInput } from "@/components/auth/forms/password-input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth/client";

interface OperatorUser {
  id: string;
  name: string;
  email: string;
  role?: string | null;
  banned?: boolean | null;
  createdAt?: string | Date;
}

const EMPTY_FORM = {
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
};

export function OperatorManager() {
  
  const [operators, setOperators] = useState<OperatorUser[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchOperators = useCallback(async (): Promise<OperatorUser[]> => {
    const result = await authClient.admin.listUsers({
      query: {
        limit: 100,
        offset: 0,
        filterField: "role",
        filterValue: "OPERATOR",
        sortBy: "createdAt",
        sortDirection: "desc",
      },
    });

    if (result.error) {
      throw new Error(result.error.message || "Could not load operators.");
    }

    return (result.data?.users ?? []) as OperatorUser[];
  }, []);

  const loadOperators = useCallback(async () => {
    setIsLoading(true);

    try {
      setOperators(await fetchOperators());
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not reach the authentication server."
      );
      setOperators([]);
    } finally {
      setIsLoading(false);
    }
  }, [fetchOperators]);

  useEffect(() => {
    let cancelled = false;

    fetchOperators()
      .then((users) => {
        if (!cancelled) {
          setOperators(users);
        }
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }

        toast.error(
          error instanceof Error
            ? error.message
            : "Could not reach the authentication server."
        );
        setOperators([]);
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [fetchOperators]);

  const updateField = (field: keyof typeof EMPTY_FORM, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const name = form.name.trim();
    const email = form.email.trim();

    if (name.length < 2) {
      toast.error("Enter the operator's full name.");
      return;
    }

    if (!email.includes("@")) {
      toast.error("Enter a valid email address.");
      return;
    }

    if (form.password.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setIsCreating(true);

    try {
      const result = await authClient.admin.createUser({
        name,
        email,
        password: form.password,
        role: "OPERATOR",
      });

      if (result.error) {
        toast.error(
          result.error.message || "Could not create the operator account."
        );
        return;
      }

      toast.success(`Operator account created for ${email}.`);
      setForm(EMPTY_FORM);
      await loadOperators();
    } catch {
      toast.error("Could not reach the authentication server.");
    } finally {
      setIsCreating(false);
    }
  };

  const handleToggleOperator = async (operator: OperatorUser) => {
    const isDeactivated = Boolean(operator.banned);

    if (
      !isDeactivated &&
      !window.confirm(
        `Deactivate ${operator.name}? They will be signed out immediately.`
      )
    ) {
      return;
    }

    setBusyId(operator.id);

    try {
      const result = isDeactivated
        ? await authClient.admin.unbanUser({ userId: operator.id })
        : await authClient.admin.banUser({
            userId: operator.id,
            banReason: "Deactivated by an administrator",
          });

      if (result.error) {
        toast.error(
          result.error.message || "Could not update the operator account."
        );
        return;
      }

      toast.success(
        isDeactivated ? "Operator reactivated." : "Operator deactivated."
      );
      await loadOperators();
    } catch {
      toast.error("Could not reach the authentication server.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
      <Card className="bg-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <UserPlus className="size-5 text-teal-600" aria-hidden="true" />
            Create operator
          </CardTitle>
          <CardDescription>
            Operators can sign in, but they cannot create accounts themselves.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleCreate} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="operator-name">Operator name</Label>
              <Input
                id="operator-name"
                value={form.name}
                onChange={(event) => updateField("name", event.target.value)}
                placeholder="Rahim Uddin"
                autoComplete="name"
                className="h-10 border-slate-200 bg-white text-slate-900"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="operator-email">Email address</Label>
              <Input
                id="operator-email"
                type="email"
                value={form.email}
                onChange={(event) => updateField("email", event.target.value)}
                placeholder="operator@example.com"
                autoComplete="email"
                className="h-10 border-slate-200 bg-white text-slate-900"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="operator-password">Password</Label>
              <PasswordInput
                id="operator-password"
                value={form.password}
                onChange={(event) =>
                  updateField("password", event.target.value)
                }
                placeholder="Minimum 8 characters"
                autoComplete="new-password"
                className="h-10 border-slate-200 bg-white text-slate-900"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="operator-confirm-password">
                Confirm password
              </Label>
              <PasswordInput
                id="operator-confirm-password"
                value={form.confirmPassword}
                onChange={(event) =>
                  updateField("confirmPassword", event.target.value)
                }
                placeholder="Re-enter the password"
                autoComplete="new-password"
                className="h-10 border-slate-200 bg-white text-slate-900"
              />
            </div>

            <Button
              type="submit"
              disabled={isCreating}
              className="h-10 w-full gap-2 bg-teal-600 text-sm font-semibold text-white hover:bg-teal-700"
            >
              {isCreating ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <UserPlus className="size-4" aria-hidden="true" />
              )}
              {isCreating ? "Creating..." : "Create operator"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="bg-white">
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-lg">Operators</CardTitle>
              <CardDescription>
                {operators.length} {operators.length === 1 ? "account" : "accounts"}
              </CardDescription>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadOperators()}
              disabled={isLoading}
              className="gap-1.5 border-slate-200 text-slate-700"
            >
              <RefreshCw
                className={isLoading ? "size-4 animate-spin" : "size-4"}
                aria-hidden="true"
              />
              Refresh
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-slate-500">
              <Loader2 className="size-6 animate-spin text-teal-600" />
              <span className="ml-2 text-sm">Loading operators...</span>
            </div>
          ) : operators.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center">
              <p className="text-sm font-medium text-slate-900">
                No operators yet
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Create the first operator account with the form.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {operators.map((operator) => {
                const isDeactivated = Boolean(operator.banned);

                return (
                  <li
                    key={operator.id}
                    className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {operator.name}
                        </p>
                        <Badge
                          variant={isDeactivated ? "destructive" : "secondary"}
                        >
                          {isDeactivated ? "Deactivated" : "Active"}
                        </Badge>
                      </div>

                      <p className="truncate text-sm text-slate-600">
                        {operator.email}
                      </p>

                      {operator.createdAt && (
                        <p className="mt-0.5 text-xs text-slate-400">
                          Created{" "}
                          {new Date(operator.createdAt).toLocaleDateString()}
                        </p>
                      )}
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleToggleOperator(operator)}
                      disabled={busyId === operator.id}
                      className="shrink-0 gap-1.5 border-slate-200 text-slate-700"
                    >
                      {busyId === operator.id ? (
                        <Loader2
                          className="size-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : isDeactivated ? (
                        <UserCheck className="size-4" aria-hidden="true" />
                      ) : (
                        <UserX className="size-4" aria-hidden="true" />
                      )}
                      {isDeactivated ? "Reactivate" : "Deactivate"}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
