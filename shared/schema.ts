import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const clothes = pgTable("clothes", {
  id: serial("id").primaryKey(),
  imageUrl: text("image_url").notNull(),
  category: text("category").notNull(), // shirt, pants, dress, shoes, jacket, etc.
  color: text("color"),
  brand: text("brand"),
  season: text("season"), // summer, winter, fall, spring, all
  style: text("style"), // casual, formal, sport, etc.
  createdAt: timestamp("created_at").defaultNow(),
});

export const outfits = pgTable("outfits", {
  id: serial("id").primaryKey(),
  imageUrl: text("image_url"), // For OOTD photos
  name: text("name"),
  date: timestamp("date").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const outfitClothes = pgTable("outfit_clothes", {
  id: serial("id").primaryKey(),
  outfitId: integer("outfit_id").notNull(),
  clothingId: integer("clothing_id").notNull(),
});

export const calendarEntries = pgTable("calendar_entries", {
  id: serial("id").primaryKey(),
  date: text("date").notNull().unique(), // YYYY-MM-DD
  outfitId: integer("outfit_id"),        // nullable FK to outfits
  notes: text("notes"),
});

// Zod schemas
export const insertClothingSchema = createInsertSchema(clothes).omit({ id: true, createdAt: true });
export const insertOutfitSchema = createInsertSchema(outfits).omit({ id: true, createdAt: true });
export const insertOutfitClothingSchema = createInsertSchema(outfitClothes).omit({ id: true });
export const insertCalendarEntrySchema = createInsertSchema(calendarEntries).omit({ id: true });

export type Clothing = typeof clothes.$inferSelect;
export type InsertClothing = z.infer<typeof insertClothingSchema>;
export type Outfit = typeof outfits.$inferSelect;
export type InsertOutfit = z.infer<typeof insertOutfitSchema>;
export type CalendarEntry = typeof calendarEntries.$inferSelect;
export type InsertCalendarEntry = z.infer<typeof insertCalendarEntrySchema>;
