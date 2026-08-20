import { desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertKnowledgeChunk,
  InsertUser,
  knowledgeChunks,
  users,
} from "../drizzle/schema";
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

export async function listActiveKnowledgeChunks() {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(knowledgeChunks)
    .where(eq(knowledgeChunks.isActive, 1))
    .orderBy(desc(knowledgeChunks.updatedAt));
}

export async function listKnowledgeChunks() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(knowledgeChunks).orderBy(desc(knowledgeChunks.updatedAt));
}

export async function createKnowledgeChunk(chunk: InsertKnowledgeChunk) {
  const db = await getDb();
  if (!db) throw new Error("Knowledge base database is unavailable");
  await db.insert(knowledgeChunks).values(chunk);
  return chunk;
}

export async function updateKnowledgeChunk(
  id: string,
  values: Partial<Pick<InsertKnowledgeChunk, "title" | "content" | "language" | "sourceLabel" | "sourceUrl" | "isActive">>
) {
  const db = await getDb();
  if (!db) throw new Error("Knowledge base database is unavailable");
  await db.update(knowledgeChunks).set(values).where(eq(knowledgeChunks.id, id));
}

export async function deleteKnowledgeChunk(id: string) {
  const db = await getDb();
  if (!db) throw new Error("Knowledge base database is unavailable");
  await db.delete(knowledgeChunks).where(eq(knowledgeChunks.id, id));
}
