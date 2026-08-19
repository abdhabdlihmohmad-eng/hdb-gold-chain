import { and, desc, eq, lt, sql } from "drizzle-orm";
import { createCipheriv, createHash, randomBytes } from "node:crypto";
import { drizzle } from "drizzle-orm/mysql2";
import { hdbChainState, hdbTransactions, hdbWallets, InsertUser, users } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}


const HDB_TOTAL_SUPPLY = BigInt("777000777000");
const HDB_PREFIX = "HDB_";

export function calculateMintAmount(remainingSupply: string) {
  const remaining = BigInt(remainingSupply);
  if (remaining <= BigInt(0)) throw new Error("No HDB remains to mint");
  return remaining / BigInt(2);
}

export function validateTransferAmount(amountText: string) {
  if (!/^[0-9]+$/.test(amountText)) throw new Error("Amount must be a whole number");
  const amount = BigInt(amountText);
  if (amount <= BigInt(0)) throw new Error("Amount must be positive");
  return amount;
}

export function validateTransferPair(senderAddress: string, receiverAddress: string) {
  if (senderAddress === receiverAddress) throw new Error("Cannot transfer to the same wallet");
}

export function ensureSufficientBalance(balance: string, amount: bigint) {
  if (BigInt(balance) < amount) throw new Error("Insufficient balance");
}

function getEncryptionKey() {
  return createHash("sha256").update(process.env.JWT_SECRET || "hdb-development-key").digest();
}

function encryptPrivateKey(value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${ciphertext.toString("base64url")}`;
}

function generateWalletMaterial() {
  const privateBytes = randomBytes(32);
  const privateKey = privateBytes.toString("base64url");
  const publicKey = createHash("sha256").update(privateBytes).digest("hex");
  const address = `${HDB_PREFIX}${publicKey.slice(0, 56)}`;
  return { privateKey, publicKey, address, privateKeyCiphertext: encryptPrivateKey(privateKey) };
}

async function requireDb() {
  const db = await getDb();
  if (!db) throw new Error("Database is not configured");
  return db;
}

export async function ensureWalletForUser(userId: number) {
  const db = await requireDb();
  const existing = await db.select().from(hdbWallets).where(eq(hdbWallets.userId, userId)).limit(1);
  if (existing[0]) return { wallet: existing[0], privateKey: null as string | null };
  const material = generateWalletMaterial();
  await db.insert(hdbWallets).values({ userId, address: material.address, publicKey: material.publicKey, privateKeyCiphertext: material.privateKeyCiphertext });
  const wallet = await db.select().from(hdbWallets).where(eq(hdbWallets.userId, userId)).limit(1);
  return { wallet: wallet[0], privateKey: material.privateKey };
}

export async function getWalletForUser(userId: number) {
  const db = await requireDb();
  const result = await db.select({ address: hdbWallets.address, publicKey: hdbWallets.publicKey, balance: hdbWallets.balance, hasMinted: hdbWallets.hasMinted, createdAt: hdbWallets.createdAt }).from(hdbWallets).where(eq(hdbWallets.userId, userId)).limit(1);
  return result[0];
}

export async function mintForUser(userId: number) {
  const db = await requireDb();
  return db.transaction(async (tx) => {
    const walletRows = await tx.select().from(hdbWallets).where(eq(hdbWallets.userId, userId)).limit(1);
    const wallet = walletRows[0];
    if (!wallet) throw new Error("Wallet not found");
    if (wallet.hasMinted) throw new Error("This wallet has already minted");
    const [lockedStateRows] = await tx.execute(sql`SELECT id, totalSupply, remainingSupply, usersCount FROM hdb_chain_state WHERE id = 1 FOR UPDATE`);
    const state = (lockedStateRows as unknown as Array<{ id: number; totalSupply: string; remainingSupply: string; usersCount: number }>)[0];
    if (!state) throw new Error("Chain state not initialized");
    const remaining = BigInt(state.remainingSupply);
    const amount = calculateMintAmount(state.remainingSupply);
    const claimed = await tx.update(hdbWallets).set({ balance: amount.toString(), hasMinted: true }).where(and(eq(hdbWallets.id, wallet.id), eq(hdbWallets.hasMinted, false)));
    if (claimed[0].affectedRows !== 1) throw new Error("This wallet has already minted");
    await tx.update(hdbChainState).set({ remainingSupply: (remaining - amount).toString(), usersCount: state.usersCount + 1 }).where(eq(hdbChainState.id, 1));
    await tx.insert(hdbTransactions).values({ senderAddress: null, receiverAddress: wallet.address, amount: amount.toString(), type: "mint" });
    return { address: wallet.address, amount: amount.toString(), remaining: (remaining - amount).toString(), sequence: state.usersCount + 1 };
  });
}

export async function transferFromUser(userId: number, receiverAddress: string, amountText: string) {
  const amount = validateTransferAmount(amountText);
  const db = await requireDb();
  return db.transaction(async (tx) => {
    const senderRows = await tx.select().from(hdbWallets).where(eq(hdbWallets.userId, userId)).limit(1);
    const sender = senderRows[0];
    if (!sender) throw new Error("Sender wallet not found");
    validateTransferPair(sender.address, receiverAddress);
    const receiverRows = await tx.select().from(hdbWallets).where(eq(hdbWallets.address, receiverAddress)).limit(1);
    const receiver = receiverRows[0];
    if (!receiver) throw new Error("Receiver wallet not found");
    ensureSufficientBalance(sender.balance, amount);
    const debited = await tx.update(hdbWallets).set({ balance: sql`${hdbWallets.balance} - ${amount.toString()}` }).where(and(eq(hdbWallets.id, sender.id), sql`${hdbWallets.balance} >= ${amount.toString()}`));
    if (debited[0].affectedRows !== 1) throw new Error("Insufficient balance");
    await tx.update(hdbWallets).set({ balance: sql`${hdbWallets.balance} + ${amount.toString()}` }).where(eq(hdbWallets.id, receiver.id));
    await tx.insert(hdbTransactions).values({ senderAddress: sender.address, receiverAddress, amount: amount.toString(), type: "transfer" });
    return { senderAddress: sender.address, receiverAddress, amount: amount.toString() };
  });
}

export async function getBalance(address: string) {
  const db = await requireDb();
  const rows = await db.select({ address: hdbWallets.address, publicKey: hdbWallets.publicKey, balance: hdbWallets.balance, hasMinted: hdbWallets.hasMinted, createdAt: hdbWallets.createdAt }).from(hdbWallets).where(eq(hdbWallets.address, address)).limit(1);
  return rows[0];
}

export async function getLedger(limit = 50) {
  const db = await requireDb();
  return db.select().from(hdbTransactions).orderBy(desc(hdbTransactions.createdAt)).limit(Math.min(Math.max(limit, 1), 100));
}

export async function getLedgerPage(limit = 20, cursor?: number) {
  const db = await requireDb();
  const safeLimit = Math.min(Math.max(limit, 1), 100);
  const rows = await db.select().from(hdbTransactions).where(cursor ? lt(hdbTransactions.id, cursor) : undefined).orderBy(desc(hdbTransactions.id)).limit(safeLimit + 1);
  const hasMore = rows.length > safeLimit;
  const items = hasMore ? rows.slice(0, safeLimit) : rows;
  return { items, nextCursor: hasMore ? Number(items[items.length - 1]?.id) : null };
}

export async function getChainStats() {
  const db = await requireDb();
  const rows = await db.select().from(hdbChainState).where(eq(hdbChainState.id, 1)).limit(1);
  const state = rows[0];
  if (!state) return { totalSupply: HDB_TOTAL_SUPPLY.toString(), remainingSupply: HDB_TOTAL_SUPPLY.toString(), usersCount: 0 };
  return state;
}

