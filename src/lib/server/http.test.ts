import { describe, expect, it } from "vitest";
import { ApiError, isUniqueViolation, parseId, route } from "./http";

describe("parseId", () => {
  it("accepts plain digits only", () => {
    expect(parseId("42")).toBe(42);
    for (const bad of ["12abc", "-1", "1.5", "", " 7", "99999999999"]) {
      expect(() => parseId(bad)).toThrow(ApiError);
    }
  });
});

describe("isUniqueViolation", () => {
  it("sees the Postgres code directly or wrapped by drizzle", () => {
    expect(isUniqueViolation({ code: "23505" })).toBe(true);
    expect(isUniqueViolation({ cause: { code: "23505" } })).toBe(true);
    expect(isUniqueViolation({ code: "42P01" })).toBe(false);
    expect(isUniqueViolation(null)).toBe(false);
  });
});

describe("route() same-origin guard", () => {
  const ok = route(async (_req: Request) => new Response("ok"));
  const post = (headers: Record<string, string>) =>
    new Request("http://bingo.test/api/x", { method: "POST", headers: { host: "bingo.test", ...headers } });

  it("lets same-site and header-less requests through", async () => {
    expect((await ok(post({ origin: "http://bingo.test" }))).status).toBe(200);
    expect((await ok(post({}))).status).toBe(200);
  });

  it("blocks a POST that names another site as its origin", async () => {
    const res = await ok(post({ origin: "https://evil.example" }));
    expect(res.status).toBe(403);
  });

  it("never leaks internal error text", async () => {
    const boom = route(async (_req: Request): Promise<Response> => {
      throw new Error("select * from users — secret detail");
    });
    const res = await boom(new Request("http://bingo.test/api/x"));
    expect(res.status).toBe(500);
    expect(await res.text()).not.toContain("secret detail");
  });
});
