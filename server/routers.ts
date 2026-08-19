import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { getChainStats, getBalance, getLedger, getLedgerPage, getWalletForUser, ensureWalletForUser, mintForUser, transferFromUser } from "./db";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";

const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN", message: "Admin access required" });
  return next({ ctx });
});

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  hdb: router({
    stats: publicProcedure.query(() => getChainStats()),
    ledger: publicProcedure.input(z.object({ limit: z.number().int().min(1).max(100).default(50) }).optional()).query(({ input }) => getLedger(input?.limit ?? 50)),
    ledgerPage: publicProcedure.input(z.object({ limit: z.number().int().min(1).max(100).default(20), cursor: z.number().int().positive().optional() }).optional()).query(({ input }) => getLedgerPage(input?.limit ?? 20, input?.cursor)),
    balance: publicProcedure.input(z.object({ address: z.string().regex(/^HDB_[A-Za-z0-9_-]{20,}$/) })).query(({ input }) => getBalance(input.address)),
    wallet: protectedProcedure.query(({ ctx }) => getWalletForUser(ctx.user.id)),
    createWallet: protectedProcedure.mutation(({ ctx }) => ensureWalletForUser(ctx.user.id)),
    mint: protectedProcedure.mutation(({ ctx }) => mintForUser(ctx.user.id)),
    transfer: protectedProcedure.input(z.object({ receiverAddress: z.string().regex(/^HDB_[A-Za-z0-9_-]{20,}$/), amount: z.string().regex(/^[0-9]+$/) })).mutation(({ ctx, input }) => transferFromUser(ctx.user.id, input.receiverAddress, input.amount)),
    admin: router({
      overview: adminProcedure.query(async () => ({ stats: await getChainStats(), ledger: await getLedger(20) })),
    }),
  }),
});

export type AppRouter = typeof appRouter;
