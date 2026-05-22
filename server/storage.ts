import { db } from "./db";
import {
  clothes,
  outfits,
  outfitClothes,
  calendarEntries,
  userProfile,
  type Clothing,
  type InsertClothing,
  type Outfit,
  type InsertOutfit,
  type CalendarEntry,
  type InsertCalendarEntry,
  type UserProfile,
  type UpsertProfile,
} from "@shared/schema";
import { eq, inArray, desc } from "drizzle-orm";

// 1. DEFINICIÓN DE LA INTERFACE (Solo los nombres de las funciones)
export interface IStorage {
  getClothes(): Promise<Clothing[]>;
  getClothesByUser(userId: string): Promise<Clothing[]>;
  getClothing(id: number): Promise<Clothing | undefined>;
  createClothing(clothing: InsertClothing): Promise<Clothing>;
  deleteClothing(id: number): Promise<void>;
  updateClothing(id: number, data: Partial<InsertClothing>): Promise<Clothing>;
  getOutfits(): Promise<(Outfit & { clothes: Clothing[] })[]>;
  getOutfitsByUser(userId: string): Promise<(Outfit & { clothes: Clothing[] })[]>;
  getOutfit(
    id: number,
  ): Promise<(Outfit & { clothes: Clothing[] }) | undefined>;
  createOutfit(
    outfit: InsertOutfit,
    clothingIds: number[],
  ): Promise<Outfit & { clothes: Clothing[] }>;
  deleteOutfit(id: number): Promise<void>;
  getCalendarEntries(): Promise<CalendarEntry[]>;
  getCalendarEntriesByUser(userId: string): Promise<CalendarEntry[]>;
  getCalendarEntry(date: string): Promise<CalendarEntry | undefined>;
  upsertCalendarEntry(entry: InsertCalendarEntry): Promise<CalendarEntry>;
  deleteCalendarEntry(date: string): Promise<void>;
  getProfile(): Promise<UserProfile | undefined>;
  getAdminStats(): Promise<any>;
  getProfileByUser(userId: string): Promise<UserProfile | undefined>;
  upsertProfile(data: UpsertProfile): Promise<UserProfile>;
}

// 2. IMPLEMENTACIÓN DE LA CLASE (Aquí va toda la lógica)
export class DatabaseStorage implements IStorage {
  async getClothesByUser(userId: string): Promise<Clothing[]> {
    return await db.select().from(clothes).where(eq(clothes.userId, userId)).orderBy(desc(clothes.createdAt));
  }
  async getClothes(): Promise<Clothing[]> {
    return await db.select().from(clothes).orderBy(desc(clothes.createdAt));
  }

  async getClothing(id: number): Promise<Clothing | undefined> {
    const [clothing] = await db
      .select()
      .from(clothes)
      .where(eq(clothes.id, id));
    return clothing;
  }

  async createClothing(clothing: InsertClothing): Promise<Clothing> {
    const [newClothing] = await db.insert(clothes).values(clothing).returning();
    return newClothing;
  }

  async deleteClothing(id: number): Promise<void> {
    await db.delete(clothes).where(eq(clothes.id, id));
  }
  async updateClothing(id: number, data: Partial<InsertClothing>): Promise<Clothing> {
    const [updated] = await db.update(clothes).set(data).where(eq(clothes.id, id)).returning();
    return updated;
  }

  async getOutfitsByUser(userId: string): Promise<(Outfit & { clothes: Clothing[] })[]> {
    const allOutfits = await db.select().from(outfits).where(eq(outfits.userId, userId)).orderBy(desc(outfits.createdAt));
    return Promise.all(allOutfits.map(async (outfit) => {
      const outfitClothesRows = await db.select({ clothing: clothes }).from(outfitClothes).innerJoin(clothes, eq(outfitClothes.clothingId, clothes.id)).where(eq(outfitClothes.outfitId, outfit.id));
      return { ...outfit, clothes: outfitClothesRows.map(r => r.clothing) };
    }));
  }
    async getOutfits(): Promise<(Outfit & { clothes: Clothing[] })[]> {
    const allOutfits = await db
      .select()
      .from(outfits)
      .orderBy(desc(outfits.createdAt));
    const result = [];
    for (const outfit of allOutfits) {
      const oc = await db
        .select()
        .from(outfitClothes)
        .where(eq(outfitClothes.outfitId, outfit.id));
      let outfitClothingItems: Clothing[] = [];
      if (oc.length > 0) {
        outfitClothingItems = await db
          .select()
          .from(clothes)
          .where(
            inArray(
              clothes.id,
              oc.map((o) => o.clothingId),
            ),
          );
      }
      result.push({ ...outfit, clothes: outfitClothingItems });
    }
    return result;
  }

  async getOutfit(
    id: number,
  ): Promise<(Outfit & { clothes: Clothing[] }) | undefined> {
    const [outfit] = await db.select().from(outfits).where(eq(outfits.id, id));
    if (!outfit) return undefined;
    const oc = await db
      .select()
      .from(outfitClothes)
      .where(eq(outfitClothes.outfitId, outfit.id));
    let outfitClothingItems: Clothing[] = [];
    if (oc.length > 0) {
      outfitClothingItems = await db
        .select()
        .from(clothes)
        .where(
          inArray(
            clothes.id,
            oc.map((o) => o.clothingId),
          ),
        );
    }
    return { ...outfit, clothes: outfitClothingItems };
  }

  async createOutfit(
    outfit: InsertOutfit,
    clothingIds: number[],
  ): Promise<Outfit & { clothes: Clothing[] }> {
    const [newOutfit] = await db.insert(outfits).values(outfit).returning();
    if (clothingIds && clothingIds.length > 0) {
      const outfitClothesToInsert = clothingIds.map((clothingId) => ({
        outfitId: newOutfit.id,
        clothingId,
      }));
      await db.insert(outfitClothes).values(outfitClothesToInsert);
    }
    return this.getOutfit(newOutfit.id) as Promise<
      Outfit & { clothes: Clothing[] }
    >;
  }

  async deleteOutfit(id: number): Promise<void> {
    await db.delete(outfitClothes).where(eq(outfitClothes.outfitId, id));
    await db.delete(outfits).where(eq(outfits.id, id));
  }

  async getCalendarEntriesByUser(userId: string): Promise<CalendarEntry[]> {
    return await db.select().from(calendarEntries).where(eq(calendarEntries.userId, userId));
  }
    async getCalendarEntries(): Promise<CalendarEntry[]> {
    return await db
      .select()
      .from(calendarEntries)
      .orderBy(desc(calendarEntries.date));
  }

  async getCalendarEntry(date: string): Promise<CalendarEntry | undefined> {
    const [entry] = await db
      .select()
      .from(calendarEntries)
      .where(eq(calendarEntries.date, date));
    return entry;
  }

  async upsertCalendarEntry(
    entry: InsertCalendarEntry,
  ): Promise<CalendarEntry> {
    const existing = await this.getCalendarEntry(entry.date);
    if (existing) {
      const [updated] = await db
        .update(calendarEntries)
        .set({ outfitId: entry.outfitId, notes: entry.notes })
        .where(eq(calendarEntries.date, entry.date))
        .returning();
      return updated;
    }
    const [created] = await db
      .insert(calendarEntries)
      .values(entry)
      .returning();
    return created;
  }

  async deleteCalendarEntry(date: string): Promise<void> {
    await db.delete(calendarEntries).where(eq(calendarEntries.date, date));
  }

  async getProfileByUser(userId: string): Promise<UserProfile | undefined> {
    const [profile] = await db.select().from(userProfile).where(eq(userProfile.userId, userId)).limit(1);
    return profile;
  }
  async getProfile(): Promise<UserProfile | undefined> {
    const [profile] = await db.select().from(userProfile).limit(1);
    return profile;
  }

  async upsertProfile(data: UpsertProfile): Promise<UserProfile> {
    const [existing] = data.userId 
      ? await db.select().from(userProfile).where(eq(userProfile.userId, data.userId)).limit(1)
      : await db.select().from(userProfile).limit(1);
    if (existing) {
      const [updated] = await db
        .update(userProfile)
        .set({
          name: data.name,
          preferredStyle: data.preferredStyle,
          favoriteColors: data.favoriteColors,
          topSize: data.topSize,
          bottomSize: data.bottomSize,
          dressSize: data.dressSize,
          shoeSize: data.shoeSize,
          profileImageUrl: data.profileImageUrl,
          plan: data.plan ?? undefined,
          trialEndsAt: data.trialEndsAt ?? undefined,
          updatedAt: new Date(),
        })
        .where(eq(userProfile.id, existing.id))
        .returning();
      return updated;
    }
    const [created] = await db
      .insert(userProfile)
      .values({
        userId: data.userId,
        name: data.name,
        preferredStyle: data.preferredStyle,
        favoriteColors: data.favoriteColors,
        topSize: data.topSize,
        bottomSize: data.bottomSize,
        dressSize: data.dressSize,
        shoeSize: data.shoeSize,
        profileImageUrl: data.profileImageUrl,
      })
      .returning();
    return created;
  }
}

// Inspiration photos
export async function getInspirationByUser(userId: string) {
  const { db } = await import('./db');
  const { inspirationPhotos } = await import('../shared/schema');
  const { desc } = await import('drizzle-orm');
  return db.select().from(inspirationPhotos).where(eq(inspirationPhotos.userId, userId)).orderBy(desc(inspirationPhotos.createdAt));
}

export async function addInspirationPhoto(userId: string, imageUrl: string, title?: string) {
  const { db } = await import('./db');
  const { inspirationPhotos } = await import('../shared/schema');
  const [created] = await db.insert(inspirationPhotos).values({ userId, imageUrl, title: title || null }).returning();
  return created;
}

export async function deleteInspirationPhoto(id: number) {
  const { db } = await import('./db');
  const { inspirationPhotos } = await import('../shared/schema');
  await db.delete(inspirationPhotos).where(eq(inspirationPhotos.id, id));
}

export async function getAdminStats() {

    const { Pool } = await import('pg');
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    try {
      const [totalUsers, byPlan, totalClothes, totalOutfits, users] = await Promise.all([
        pool.query('SELECT COUNT(*) FROM user_profile'),
        pool.query('SELECT plan, COUNT(*) as count FROM user_profile GROUP BY plan'),
        pool.query('SELECT COUNT(*) FROM clothes'),
        pool.query("SELECT COUNT(*) FROM outfits WHERE user_id IS NOT NULL"),
        pool.query('SELECT id, user_id, name, plan, trial_ends_at FROM user_profile ORDER BY id DESC'),
      ]);
      const usersWithCounts = await Promise.all(users.rows.map(async (u: any) => {
        const [c, o] = await Promise.all([
          pool.query('SELECT COUNT(*) FROM clothes WHERE user_id = $1', [u.user_id || '']),
          pool.query('SELECT COUNT(*) FROM outfits WHERE user_id = $1', [u.user_id || '']),
        ]);
        return {
          id: u.id,
          userId: u.user_id,
          name: u.name,
          plan: u.plan,
          trialEndsAt: u.trial_ends_at,
          clothesCount: Number(c.rows[0].count),
          outfitsCount: Number(o.rows[0].count),
        };
      }));
      return {
        totalUsers: Number(totalUsers.rows[0].count),
        byPlan: byPlan.rows.map((p: any) => ({ plan: p.plan, count: Number(p.count) })),
        totalClothes: Number(totalClothes.rows[0].count),
        totalOutfits: Number(totalOutfits.rows[0].count),
        users: usersWithCounts,
      };
    } finally {
      await pool.end();
    }
}

export const storage = new DatabaseStorage();
