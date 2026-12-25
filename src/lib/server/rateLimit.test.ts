import { beforeEach, describe, expect, it } from "vitest";
import { clientKey, rateLimit, resetRateLimits } from "./rateLimit";

beforeEach(() => {
  resetRateLimits();
  delete process.env.TRUST_PROXY;
});

describe("rateLimit", () => {
  it("allows up to the limit, then blocks with a retry time", () => {
    for (let i = 0; i < 3; i++) expect(rateLimit("k", 3, 60_000, 1000 + i).ok).toBe(true);
    const blocked = rateLimit("k", 3, 60_000, 1010);
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.retryAfterSec).toBeGreaterThan(0);
  });

  it("frees the key once the window has passed", () => {
    for (let i = 0; i < 3; i++) rateLimit("k", 3, 1000, 0);
    expect(rateLimit("k", 3, 1000, 500).ok).toBe(false);
    expect(rateLimit("k", 3, 1000, 1500).ok).toBe(true);
  });

  it("keeps different keys independent", () => {
    for (let i = 0; i < 3; i++) rateLimit("a", 3, 60_000, 0);
    expect(rateLimit("a", 3, 60_000, 1).ok).toBe(false);
    expect(rateLimit("b", 3, 60_000, 1).ok).toBe(true);
  });
});

describe("clientKey", () => {
  const req = (headers: Record<string, string>) => new Request("http://x.test", { headers });

  it("ignores a forged X-Forwarded-For unless TRUST_PROXY is on", () => {
    expect(clientKey(req({ "x-forwarded-for": "6.6.6.6" }))).toBe("shared");
  });

  it("reads the address the proxy appended (the last entry) when trusted", () => {
    process.env.TRUST_PROXY = "true";
    expect(clientKey(req({ "x-forwarded-for": "6.6.6.6, 203.0.113.9" }))).toBe("203.0.113.9");
  });
});
