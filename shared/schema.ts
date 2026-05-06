import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Singleton user profile (always id = 1)
export const userProfile = pgTable("user_profile", {
  id: serial("id").primaryKey(),
  name: text("name"),
  preferredStyle: text("preferred_style"),
  favoriteColors: text("favorite_colors"),
  topSize: text("top_size"),
  bottomSize: text("bottom_size"),
  dressSize: text("dress_size"),
  shoeSize: text("shoe_size"),
  profileImageUrl: text("profile_image"),
  userId: text("user_id"),
  plan: text("plan").default("trial"),
  trialEndsAt: timestamp("trial_ends_at"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const clothes = pgTable("clothes", {
  id: serial("id").primaryKey(),
  name: text("name"),
  imageUrl: text("image_url").notNull(),
  category: text("category").notNull(), // shirt, pants, dress, shoes, jacket, etc.
  color: text("color"),
  brand: text("brand"),
  season: text("season"), // summer, winter, fall, spring, all
  style: text("style"), // casual, formal, sport, etc.
  pattern: text("pattern"),
  detectedType: text("detected_type"),
  userId: text("user_id"),
  quantity: integer("quantity").default(1),
  fabric: text("fabric"),
  category2: text("category2"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const outfits = pgTable("outfits", {
  id: serial("id").primaryKey(),
  imageUrl: text("image_url"), // For OOTD photos
  name: text("name"),
  date: timestamp("date").defaultNow(),
  userId: text("user_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const inspirationPhotos = pgTable('inspiration_photos', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull(),
  imageUrl: text('image_url').notNull(),
  title: text('title'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const outfitClothes = pgTable("outfit_clothes", {
  id: serial("id").primaryKey(),
  outfitId: integer("outfit_id").notNull(),
  clothingId: integer("clothing_id").notNull(),
});

export const calendarEntries = pgTable("calendar_entries", {
  id: serial("id").primaryKey(),
  date: text("date").notNull().unique(),
  userId: text("user_id"),
  outfitId: integer("outfit_id"),
  notes: text("notes"),
});

// Zod schemas
export const insertClothingSchema = createInsertSchema(clothes).omit({
  id: true,
  createdAt: true,
});
export const insertOutfitSchema = createInsertSchema(outfits).omit({
  id: true,
  createdAt: true,
});
export const insertOutfitClothingSchema = createInsertSchema(
  outfitClothes,
).omit({ id: true });
export const insertCalendarEntrySchema = createInsertSchema(
  calendarEntries,
).omit({ id: true });
export const upsertProfileSchema = createInsertSchema(userProfile)
  .omit({
    id: true,
    updatedAt: true,
  })
  .partial();

export type Clothing = typeof clothes.$inferSelect;
export type InsertClothing = z.infer<typeof insertClothingSchema>;
export type Outfit = typeof outfits.$inferSelect;
export type InsertOutfit = z.infer<typeof insertOutfitSchema>;
export type CalendarEntry = typeof calendarEntries.$inferSelect;
export type InsertCalendarEntry = z.infer<typeof insertCalendarEntrySchema>;
export type UserProfile = typeof userProfile.$inferSelect;
export type UpsertProfile = z.infer<typeof upsertProfileSchema>;
