import { NextResponse } from "next/server";

/** Every error the API returns uses one shape: { error: { code, message } }. */
export class ApiError extends Error {
  status: number;
  code: string;
  extra?: Record<string, unknown>;

  constructor(status: number, code: string, message: string, extra?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

export const badRequest = (msg: string, code = "bad_request") => new ApiError(400, code, msg);
export const unauthorized = (msg = "Please log in to continue") =>
  new ApiError(401, "unauthorized", msg);
export const forbidden = (msg = "Not allowed") => new ApiError(403, "forbidden", msg);
export const notFound = (msg = "Not found") => new ApiError(404, "not_found", msg);
export const conflict = (msg: string, code = "conflict", extra?: Record<string, unknown>) =>
  new ApiError(409, code, msg, extra);
export const unprocessable = (msg: string, code = "invalid", extra?: Record<string, unknown>) =>
  new ApiError(422, code, msg, extra);
export const tooManyRequests = (retryAfterSec: number) =>
  new ApiError(429, "rate_limited", `Too many attempts. Try again in ${retryAfterSec} seconds.`, {
    retryAfter: retryAfterSec,
  });

/** Parse an id from a URL segment. "12abc" is invalid, not "12". */
export function parseId(raw: string): number {
  if (!/^\d{1,9}$/.test(raw)) throw badRequest("Invalid game id");
  return Number(raw);
}

/** Drizzle wraps driver errors; the Postgres code may sit on `cause`. */
export function isUniqueViolation(error: unknown): boolean {
  const e = error as { code?: string; cause?: { code?: string } } | null;
  return e?.code === "23505" || e?.cause?.code === "23505";
}

export function jsonError(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    const res = NextResponse.json(
      { error: { code: error.code, message: error.message, ...(error.extra ?? {}) } },
      { status: error.status },
    );
    if (error.status === 429 && typeof error.extra?.retryAfter === "number") {
      res.headers.set("Retry-After", String(error.extra.retryAfter));
    }
    return res;
  }
  // Never leak internals (SQL, stack traces) to the browser.
  console.error("[api]", error);
  return NextResponse.json(
    { error: { code: "internal", message: "Something went wrong on our side. Please try again." } },
    { status: 500 },
  );
}

/**
 * Cross-site request forgery guard for state-changing requests. Browsers always
 * send `Origin` on cross-site POSTs; if it names another site, refuse. Requests
 * with no Origin (curl, the smoke test) are not browser cross-site requests.
 * Set APP_ORIGIN (comma separated) if your host rewrites the Host header.
 */
function assertSameOrigin(req: Request) {
  if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") return;
  const origin = req.headers.get("origin");
  if (!origin) return;

  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw forbidden("Cross-site request blocked");
  }
  const allowed = new Set<string>();
  for (const h of [req.headers.get("host"), req.headers.get("x-forwarded-host")]) {
    if (h) allowed.add(h.split(",")[0].trim());
  }
  for (const o of (process.env.APP_ORIGIN ?? "").split(",")) {
    const t = o.trim();
    if (!t) continue;
    try {
      allowed.add(new URL(t).host);
    } catch {
      allowed.add(t);
    }
  }
  if (!allowed.has(originHost)) throw forbidden("Cross-site request blocked");
}

/** Wrap a route handler so no route can leak an unhandled stack trace. */
export function route<H extends (...args: never[]) => Promise<Response>>(handler: H): H {
  const wrapped = async (...args: never[]): Promise<Response> => {
    try {
      const first = args[0] as unknown;
      if (first instanceof Request) assertSameOrigin(first);
      return await handler(...args);
    } catch (error) {
      return jsonError(error);
    }
  };
  return wrapped as H;
}
