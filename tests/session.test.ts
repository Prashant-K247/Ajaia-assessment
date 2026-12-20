import { beforeAll, describe, expect, it } from "vitest";

beforeAll(() => {
  process.env.SESSION_SECRET = "test-secret-at-least-16-chars";
});

describe("session token", () => {
  it("round trips a user id", async () => {
    const { makeToken, readToken } = await import("../lib/session");
    expect(readToken(makeToken("user_1"))).toBe("user_1");
  });

  it("rejects a tampered or garbage token", async () => {
    const { makeToken, readToken } = await import("../lib/session");
    const [id, exp, sig] = makeToken("user_1").split(".");
    expect(readToken(`other.${exp}.${sig}`)).toBeNull();
    expect(readToken(`${id}.${Number(exp) + 1}.${sig}`)).toBeNull();
    expect(readToken("nonsense")).toBeNull();
    expect(readToken(undefined)).toBeNull();
  });

  it("rejects an expired token", async () => {
    const { readToken } = await import("../lib/session");
    const { createHmac } = await import("node:crypto");
    const payload = `user_1.${Date.now() - 1000}`;
    const sig = createHmac("sha256", process.env.SESSION_SECRET!).update(payload).digest("base64url");
    expect(readToken(`${payload}.${sig}`)).toBeNull();
  });
});
