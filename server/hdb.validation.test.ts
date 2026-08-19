import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { appRouter } from "./routers";
import { calculateMintAmount, ensureSufficientBalance, validateTransferAmount, validateTransferPair } from "./db";
import type { TrpcContext } from "./_core/context";

function createContext(user: TrpcContext["user"] = null): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("HDB access and validation", () => {
  it("rejects minting when the visitor is not authenticated", async () => {
    const caller = appRouter.createCaller(createContext());
    await expect(caller.hdb.mint()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("rejects malformed balance addresses before touching the database", async () => {
    const caller = appRouter.createCaller(createContext());
    await expect(caller.hdb.balance({ address: "not-an-hdb-address" })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("blocks admin overview for a regular user", async () => {
    const caller = appRouter.createCaller(appRouterContext({ role: "user" }));
    await expect(caller.hdb.admin.overview()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("calculates the first mint as half of the remaining supply", () => {
    expect(calculateMintAmount("777000777000")).toBe(BigInt("388500388500"));
  });

  it("rejects zero, negative, and non-numeric transfer amounts", () => {
    expect(() => validateTransferAmount("0")).toThrow("Amount must be positive");
    expect(() => validateTransferAmount("-1")).toThrow("whole number");
    expect(() => validateTransferAmount("1.5")).toThrow("whole number");
  });

  it("rejects self-transfers and insufficient balances", () => {
    expect(() => validateTransferPair("HDB_same", "HDB_same")).toThrow("same wallet");
    expect(() => ensureSufficientBalance("10", BigInt("11"))).toThrow("Insufficient balance");
    expect(() => ensureSufficientBalance("10", BigInt("10"))).not.toThrow();
  });

  it("keeps minting behind an explicit click handler", () => {
    const home = readFileSync("client/src/pages/Home.tsx", "utf8");
    const handlerIndex = home.indexOf("const handleMint = async () =>");
    const mintCallIndex = home.indexOf("mint.mutateAsync");
    expect(handlerIndex).toBeGreaterThanOrEqual(0);
    expect(mintCallIndex).toBeGreaterThan(handlerIndex);
  });
});

function appRouterContext(overrides: { role: "user" | "admin" }): TrpcContext {
  return createContext({
    id: 1,
    openId: "test-user",
    name: "Test User",
    email: "test@example.com",
    loginMethod: "test",
    role: overrides.role,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  });
}
