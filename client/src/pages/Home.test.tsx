import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Home from "./Home";

const mocks = vi.hoisted(() => ({
  startLogin: vi.fn(),
  mintMutateAsync: vi.fn().mockResolvedValue({ amount: "10", remaining: "20", sequence: 1, address: "HDB_test" }),
  createWalletMutateAsync: vi.fn().mockResolvedValue({ privateKey: "private-once", wallet: { address: "HDB_test" } }),
  refetch: vi.fn().mockResolvedValue(undefined),
}));
const { startLogin, mintMutateAsync, createWalletMutateAsync, refetch } = mocks;
const auth = vi.hoisted(() => ({ current: { user: null as { name: string } | null, isAuthenticated: false, loading: false } }));
const queryData = vi.hoisted(() => ({ stats: { totalSupply: "100", remainingSupply: "100", usersCount: 0 }, ledger: { items: [], nextCursor: null } }));

vi.mock("@/const", () => ({ startLogin: mocks.startLogin }));
vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => auth.current }));
vi.mock("@/lib/trpc", () => ({
  trpc: {
    hdb: {
      stats: { useQuery: () => ({ data: queryData.stats, refetch: mocks.refetch }) },
      ledgerPage: { useQuery: () => ({ data: queryData.ledger, refetch: mocks.refetch, isFetching: false }) },
      wallet: { useQuery: () => ({ data: undefined, refetch: mocks.refetch }) },
      createWallet: { useMutation: () => ({ mutateAsync: mocks.createWalletMutateAsync, isPending: false }) },
      mint: { useMutation: () => ({ mutateAsync: mocks.mintMutateAsync, isPending: false }) },
      transfer: { useMutation: () => ({ mutateAsync: vi.fn(), isPending: false }) },
    },
  },
}));

afterEach(() => cleanup());

beforeEach(() => {
  auth.current = { user: null, isAuthenticated: false, loading: false };
  startLogin.mockClear();
  mintMutateAsync.mockClear();
  createWalletMutateAsync.mockClear();
  refetch.mockClear();
});

describe("Home mint interaction", () => {
  it("does not mint while loading or after authentication state changes", async () => {
    const { rerender } = render(<Home />);
    expect(mintMutateAsync).not.toHaveBeenCalled();

    auth.current = { user: { name: "User" }, isAuthenticated: true, loading: false };
    rerender(<Home />);
    await waitFor(() => expect(screen.getByRole("button", { name: /سك الآن/ })).toBeInTheDocument());
    expect(mintMutateAsync).not.toHaveBeenCalled();
  });

  it("starts the login flow before minting for an anonymous visitor", () => {
    render(<Home />);
    fireEvent.click(screen.getByRole("button", { name: /سك الآن/ }));
    expect(startLogin).toHaveBeenCalledTimes(1);
    expect(mintMutateAsync).not.toHaveBeenCalled();
  });

  it("calls mint only after an authenticated visitor clicks", async () => {
    auth.current = { user: { name: "User" }, isAuthenticated: true, loading: false };
    render(<Home />);
    fireEvent.click(screen.getByRole("button", { name: /سك الآن/ }));
    await waitFor(() => expect(mintMutateAsync).toHaveBeenCalledTimes(1));
  });
});
