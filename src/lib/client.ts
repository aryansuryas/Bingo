"use client";

export class ApiClientError extends Error {
  code: string;
  status: number;
  extra: Record<string, unknown>;

  constructor(message: string, code: string, status: number, extra: Record<string, unknown>) {
    super(message);
    this.code = code;
    this.status = status;
    this.extra = extra;
  }
}

type Options = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
};

/** One fetch wrapper so every error in the app has the same shape. */
export async function api<T = unknown>(path: string, options: Options = {}): Promise<T> {
  const { method = "GET", body } = options;
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      credentials: "include",
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiClientError("Network error — check your connection", "network", 0, {});
  }

  if (res.status === 204) return null as T;

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = (data as { error?: { code?: string; message?: string } } | null)?.error;
    throw new ApiClientError(
      err?.message ?? `Request failed (${res.status})`,
      err?.code ?? "unknown",
      res.status,
      (err as Record<string, unknown>) ?? {},
    );
  }
  return data as T;
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type PublicUser = {
  id: number;
  fullName: string;
  username: string;
  email: string;
  country: string;
  dateOfBirth: string | null;
  avatarColor: string | null;
  createdAt: string;
};
