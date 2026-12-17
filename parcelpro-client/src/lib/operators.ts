import {
  API_URL,
  type ApiErrorBody,
  getBearerToken,
  readApiError,
} from "@/lib/api-client";

export interface AdminOperator {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  employeeId: string | null;
  branchId: string | null;
  branchName: string | null;
  branchActive: boolean | null;
  banned: boolean;
  banReason: string | null;
  createdAt?: string;
}

export interface BranchOption {
  _id: string;
  name: string;
  branchCode: string;
  district: string;
  area: string;
}

export interface CreateOperatorPayload {
  name: string;
  email: string;
  phone?: string;
  employeeId: string;
  branchId: string;
  password: string;
}

export async function fetchAdminOperators(): Promise<AdminOperator[]> {
  const token = await getBearerToken();
  const response = await fetch(`${API_URL}/api/v1/admin/operators`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  const body = (await response.json().catch(() => null)) as
    | (ApiErrorBody & { data?: AdminOperator[] })
    | null;

  if (!response.ok) {
    throw new Error(readApiError(body, "Could not load operators."));
  }

  return Array.isArray(body?.data) ? body.data : [];
}

export async function fetchActiveBranchOptions(): Promise<BranchOption[]> {
  const response = await fetch(`${API_URL}/api/v1/branches/active`, {
    cache: "no-store",
  });

  const body = (await response.json().catch(() => null)) as
    | (ApiErrorBody & { data?: BranchOption[] })
    | null;

  if (!response.ok) {
    throw new Error(readApiError(body, "Could not load active branches."));
  }

  return Array.isArray(body?.data) ? body.data : [];
}

export async function createAdminOperator(
  payload: CreateOperatorPayload
): Promise<AdminOperator> {
  const token = await getBearerToken();
  const response = await fetch(`${API_URL}/api/v1/admin/operators`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const body = (await response.json().catch(() => null)) as
    | (ApiErrorBody & { data?: AdminOperator })
    | null;

  if (!response.ok || !body?.data) {
    throw new Error(
      readApiError(body, "Could not create the operator account.")
    );
  }

  return body.data;
}

export async function reassignAdminOperator(
  operatorId: string,
  branchId: string
): Promise<AdminOperator> {
  const token = await getBearerToken();
  const response = await fetch(
    `${API_URL}/api/v1/admin/operators/${operatorId}/reassign`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ branchId }),
    }
  );

  const body = (await response.json().catch(() => null)) as
    | (ApiErrorBody & { data?: AdminOperator })
    | null;

  if (!response.ok || !body?.data) {
    throw new Error(
      readApiError(body, "Could not reassign the operator branch.")
    );
  }

  return body.data;
}

export async function setAdminOperatorActive(
  operatorId: string,
  active: boolean
): Promise<AdminOperator> {
  const token = await getBearerToken();
  const action = active ? "reactivate" : "deactivate";
  const response = await fetch(
    `${API_URL}/api/v1/admin/operators/${operatorId}/${action}`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    }
  );

  const body = (await response.json().catch(() => null)) as
    | (ApiErrorBody & { data?: AdminOperator })
    | null;

  if (!response.ok || !body?.data) {
    throw new Error(
      readApiError(body, "Could not update the operator account.")
    );
  }

  return body.data;
}
