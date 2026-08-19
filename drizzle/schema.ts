import { bigint, boolean, decimal, index, int, mysqlEnum, mysqlTable, text, timestamp, uniqueIndex, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const hdbWallets = mysqlTable("hdb_wallets", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id),
  address: varchar("address", { length: 128 }).notNull().unique(),
  publicKey: varchar("publicKey", { length: 128 }).notNull(),
  privateKeyCiphertext: varchar("privateKeyCiphertext", { length: 512 }).notNull(),
  balance: decimal("balance", { precision: 24, scale: 0 }).notNull().default("0"),
  hasMinted: boolean("hasMinted").notNull().default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  userUnique: uniqueIndex("hdb_wallets_user_unique").on(table.userId),
}));

export const hdbTransactions = mysqlTable("hdb_transactions", {
  id: bigint("id", { mode: "number", unsigned: true }).autoincrement().primaryKey(),
  senderAddress: varchar("senderAddress", { length: 128 }),
  receiverAddress: varchar("receiverAddress", { length: 128 }).notNull(),
  amount: decimal("amount", { precision: 24, scale: 0 }).notNull(),
  type: mysqlEnum("type", ["mint", "transfer"]).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  receiverIndex: index("hdb_transactions_receiver_idx").on(table.receiverAddress),
  senderIndex: index("hdb_transactions_sender_idx").on(table.senderAddress),
}));

export type HdbWallet = typeof hdbWallets.$inferSelect;
export type HdbTransaction = typeof hdbTransactions.$inferSelect;

export const hdbChainState = mysqlTable("hdb_chain_state", {
  id: int("id").primaryKey(),
  totalSupply: decimal("totalSupply", { precision: 24, scale: 0 }).notNull(),
  remainingSupply: decimal("remainingSupply", { precision: 24, scale: 0 }).notNull(),
  usersCount: int("usersCount").notNull().default(0),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type HdbChainState = typeof hdbChainState.$inferSelect;