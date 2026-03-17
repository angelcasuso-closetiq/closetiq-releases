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

export interface IStorage {
  // Clothes
  getClothes(): Promise<Clothing[]>;
  getClothing(id: number): Promise<Clothing | undefined>;
  createClothing(clothing: InsertClothing): Promise<Clothing>;
  deleteClothing(id: number): Promise<void>;

  // Outfits
  getOutfits(): Promise<(Outfit & { clothes: Clothing[] })[]>;
  getOutfit(
    id: number,
  ): Promise<(Outfit & { clothes: Clothing[] }) | undefined>;
  createOutfit(
    outfit: InsertOutfit,
    clothingIds: number[],
  ): Promise<Outfit & { clothes: Clothing[] }>;
  deleteOutfit(id: number): Promise<void>;

  // Calendar
  getCalendarEntries(): Promise<CalendarEntry[]>;
  getCalendarEntry(date: string): Promise<CalendarEntry | undefined>;
  upsertCalendarEntry(entry: InsertCalendarEntry): Promise<CalendarEntry>;
  deleteCalendarEntry(date: string): Promise<void>;

  // Profile
  getProfile(): Promise<UserProfile | undefined>;
  upsertProfile(data: UpsertProfile): Promise<UserProfile>;
} // <--- ESTA LLAVE ES VITAL. Cierra la interfaz IStorage.

export class DatabaseStorage implements IStorage {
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

  async getOutfits(): Promise<(Outfit & { clothes: Clothing[] })[]> {
    const allOutfits = await db
      .select()
      .from(outfits)
      .orderBy(desc(outfits.createdAt));

    // Fetch clothes for each outfit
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

  async getProfile(): Promise<UserProfile | undefined> {
    const [profile] = await db.select().from(userProfile).limit(1);
    return profile;
  }
  async upsertProfile(data: UpsertProfile): Promise<UserProfile> {
    // 1. Buscamos si existe CUALQUIER perfil
    const [existing] = await db.select().from(userProfile).limit(1);

    if (existing) {
      // 2. Si existe, actualizamos ese registro específico usando su ID real
      const [updated] = await db
        .update(userProfile)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(userProfile.id, existing.id))
        .returning();

      return updated;
    }

    // 3. Si no existe nada, lo creamos
    const [created] = await db
      .insert(userProfile)
      .values({
        ...data,
      })
      .returning();

    return created;
  }
} //
export const storage = new DatabaseStorage();

// Seed data function
export async function seedDatabase() {
  const existingClothes = await storage.getClothes();
  if (existingClothes.length === 0) {
    const c1 = await storage.createClothing({
      imageUrl:
        "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&q=80&w=600",
      category: "shirt",
      color: "white",
      brand: "Zara",
      season: "all",
      style: "casual",
    });

    const c2 = await storage.createClothing({
      imageUrl:
        "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&q=80&w=600",
      category: "pants",
      color: "blue",
      brand: "Levi's",
      season: "all",
      style: "casual",
    });

    const c3 = await storage.createClothing({
      imageUrl:
        "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&q=80&w=600",
      category: "shoes",
      color: "white",
      brand: "Nike",
      season: "all",
      style: "sport",
    });

    const c4 = await storage.createClothing({
      imageUrl:
        "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&q=80&w=600",
      category: "jacket",
      color: "black",
      brand: "AllSaints",
      season: "winter",
      style: "casual",
    });

    await storage.createOutfit(
      {
        name: "Classic Casual",
      },
      [c1.id, c2.id, c3.id],
    );
  }
}
