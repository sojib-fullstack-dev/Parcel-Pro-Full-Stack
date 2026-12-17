"use client";

import { type FormEvent, useCallback, useEffect, useState } from "react";
import {
  ArrowLeftRight,
  Building2,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  type AdminOperator,
  type BranchOption,
  createAdminOperator,
  fetchActiveBranchOptions,
  fetchAdminOperators,
  reassignAdminOperator,
  setAdminOperatorActive,
} from "@/lib/operators";

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  employeeId: "",
  branchId: "",
  password: "",
  confirmPassword: "",
};

type OperatorForm = typeof EMPTY_FORM;

export function OperatorManager() {
  const [operators, setOperators] = useState<AdminOperator[]>([]);
  const [branches, setBranches] = useState<BranchOption[]>([]);
  const [form, setForm] = useState<OperatorForm>(EMPTY_FORM);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [busy, setBusy] = useState<{
    id: string;
    action: "toggle" | "reassign";
  } | null>(null);
  const [branchDrafts, setBranchDrafts] = useState<Record<string, string>>({});

  const loadOperators = useCallback(async () => {
    setIsLoading(true);

    try {
      setOperators(await fetchAdminOperators());
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not load operators."
      );
      setOperators([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    Promise.all([fetchAdminOperators(), fetchActiveBranchOptions()])
      .then(([operatorList, branchList]) => {
        if (cancelled) {
          return;
        }

        setOperators(operatorList);
        setBranches(branchList);
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }

        toast.error(
          error instanceof Error
            ? error.message
            : "Could not load operator data."
        );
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

  const updateField = (field: keyof OperatorForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const name = form.name.trim();
    const email = form.email.trim();
    const phone = form.phone.trim();
    const employeeId = form.employeeId.trim();

    if (name.length < 2) {
      toast.error("Enter the operator's full name.");
      return;
    }

    if (!email.includes("@")) {
      toast.error("Enter a valid email address.");
      return;
    }

    if (employeeId.length < 2) {
      toast.error("Enter the operator's employee ID.");
      return;
    }

    if (!form.branchId) {
      toast.error("Select an active branch for this operator.");
      return;
    }

    if (phone && !/^\+?[0-9\s-]{6,20}$/.test(phone)) {
      toast.error("Enter a valid phone number.");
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
      const created = await createAdminOperator({
        name,
        email,
        phone: phone || undefined,
        employeeId,
        branchId: form.branchId,
        password: form.password,
      });

      toast.success(
        `Operator account created for ${created.email}. Share the sign-in details securely.`
      );
      setForm(EMPTY_FORM);
      await loadOperators();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not create the operator account."
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleToggleOperator = async (operator: AdminOperator) => {
    const isDeactivated = operator.banned;

    if (
      !isDeactivated &&
      !window.confirm(
        `Deactivate ${operator.name}? They will be signed out immediately.`
      )
    ) {
      return;
    }

    setBusy({ id: operator.id, action: "toggle" });

    try {
      await setAdminOperatorActive(operator.id, isDeactivated);
      toast.success(
        isDeactivated ? "Operator reactivated." : "Operator deactivated."
      );
      await loadOperators();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not update the operator account."
      );
    } finally {
      setBusy(null);
    }
  };

  const handleReassign = async (operator: AdminOperator) => {
    const branchId =
      branchDrafts[operator.id] ?? operator.branchId ?? "";

    if (!branchId) {
      toast.error("Select an active branch first.");
      return;
    }

    if (branchId === operator.branchId) {
      toast.error("Choose a different branch to reassign this operator.");
      return;
    }

    const targetBranch = branches.find((branch) => branch._id === branchId);

    if (
      !window.confirm(
        `Move ${operator.name} to ${
          targetBranch?.name ?? "the selected branch"
        }? They will be signed out immediately.`
      )
    ) {
      return;
    }

    setBusy({ id: operator.id, action: "reassign" });

    try {
      await reassignAdminOperator(operator.id, branchId);
      toast.success("Operator branch updated. They must sign in again.");
      setBranchDrafts((current) => {
        const next = { ...current };
        delete next[operator.id];
        return next;
      });
      await loadOperators();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not reassign the operator branch."
      );
    } finally {
      setBusy(null);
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
            Operators are assigned to one active branch and cannot create
            accounts themselves.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {branches.length === 0 && !isLoading && (
            <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              No active branches found. Create or activate a branch before
              adding operators.
            </p>
          )}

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

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="operator-phone">Phone (optional)</Label>
                <Input
                  id="operator-phone"
                  value={form.phone}
                  onChange={(event) =>
                    updateField("phone", event.target.value)
                  }
                  placeholder="+8801912345678"
                  autoComplete="tel"
                  className="h-10 border-slate-200 bg-white text-slate-900"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="operator-employee-id">Employee ID</Label>
                <Input
                  id="operator-employee-id"
                  value={form.employeeId}
                  onChange={(event) =>
                    updateField("employeeId", event.target.value)
                  }
                  placeholder="EMP-1042"
                  className="h-10 border-slate-200 bg-white text-slate-900"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="operator-branch">Assigned branch</Label>
              <Select
                value={form.branchId}
                onValueChange={(value) =>
                  updateField("branchId", (value ?? "") as string)
                }
              >
                <SelectTrigger
                  id="operator-branch"
                  aria-label="Assigned branch"
                  className="h-10 w-full border-slate-200 bg-white text-slate-900"
                >
                  <SelectValue placeholder="Select an active branch">
                    {form.branchId
                      ? branches.find(
                          (branch) => branch._id === form.branchId
                        )?.name ?? "Select an active branch"
                      : "Select an active branch"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {branches.map((branch) => (
                    <SelectItem key={branch._id} value={branch._id}>
                      {branch.name} ({branch.branchCode})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
              disabled={isCreating || branches.length === 0}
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
                {operators.length}{" "}
                {operators.length === 1 ? "account" : "accounts"}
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
                const isDeactivated = operator.banned;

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

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span className="font-mono">
                          {operator.employeeId ?? "No employee ID"}
                        </span>
                        <span className="flex items-center gap-1">
                          <Building2
                            className="size-3.5"
                            aria-hidden="true"
                          />
                          {operator.branchName ?? "No branch assigned"}
                        </span>
                        {operator.phone && <span>{operator.phone}</span>}
                      </div>

                      {operator.createdAt && (
                        <p className="mt-1 text-xs text-slate-400">
                          Created{" "}
                          {new Date(operator.createdAt).toLocaleDateString()}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-col gap-2 sm:items-end">
                      <div className="flex flex-wrap items-center gap-2">
                        <Select
                          value={branchDrafts[operator.id] ?? ""}
                          onValueChange={(value) =>
                            setBranchDrafts((current) => ({
                              ...current,
                              [operator.id]: (value ?? "") as string,
                            }))
                          }
                        >
                          <SelectTrigger
                            aria-label={`Reassign branch for ${operator.name}`}
                            className="h-8 w-44 border-slate-200 bg-white text-xs text-slate-700"
                          >
                            <SelectValue placeholder="Move to branch...">
                              {branchDrafts[operator.id]
                                ? branches.find(
                                    (branch) =>
                                      branch._id === branchDrafts[operator.id]
                                  )?.name ?? "Move to branch..."
                                : "Move to branch..."}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {branches.map((branch) => (
                              <SelectItem key={branch._id} value={branch._id}>
                                {branch.name} ({branch.branchCode})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => void handleReassign(operator)}
                          disabled={
                            busy?.id === operator.id ||
                            branches.length === 0 ||
                            !(branchDrafts[operator.id] ?? "")
                          }
                          className="h-8 gap-1.5 border-slate-200 text-slate-700"
                        >
                          {busy?.id === operator.id &&
                          busy.action === "reassign" ? (
                            <Loader2
                              className="size-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <ArrowLeftRight
                              className="size-3.5"
                              aria-hidden="true"
                            />
                          )}
                          Reassign
                        </Button>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void handleToggleOperator(operator)}
                        disabled={busy?.id === operator.id}
                        className="shrink-0 gap-1.5 border-slate-200 text-slate-700"
                      >
                        {busy?.id === operator.id &&
                        busy.action === "toggle" ? (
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
                    </div>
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
