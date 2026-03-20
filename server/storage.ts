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
async deleteCalendarEntry(date: string): Promise<void> {
    await db.delete(calendarEntries).where(eq(calendarEntries.date, date));
  }

  // --- COMIENZA EL PERFIL ---
async getProfile(): Promise<UserProfile | undefined> {
const [profile] = await db.select().from(userProfile).limit(1);
    return profile;
  }

  async upsertProfile(data: UpsertProfile): Promise<UserProfile> {
    const [existing] = await db.select().from(userProfile).limit(1);

    if (existing) {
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

    const [created] = await db
      .insert(userProfile)
      .values({ ...data })
      .returning();
    return created;
  }
} // <--- ESTA LLAVE ES CLAVE. Cierra la clase DatabaseStorage.

export const storage = new DatabaseStorage();