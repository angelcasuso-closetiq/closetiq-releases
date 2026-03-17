import { CloudinaryStorage } from "multer-storage-cloudinary";
import cloudinary from "./cloudinary";
import multer from "multer";
import path from "path";
import fs from "fs";
import express from "express";
import type { Express } from "express";
import type { Server } from "http";
import { storage, seedDatabase } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import OpenAI from "openai";

const uploadDir = path.join(process.cwd(), "uploads");
const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

const storageCloud = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: "wardrobe",
    allowed_formats: ["jpg", "png", "jpeg"],
  } as any,
});

const upload = multer({ storage: storageCloud });

export async function registerRoutes(
  httpServer: Server,
  app: Express,
): Promise<Server> {
  // Serve uploaded files statically
  app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

  // --- Clothes ---
  app.get(api.clothes.list.path, async (_req, res) => {
    const clothes = await storage.getClothes();
    const clothesWithImages = clothes.map((item) => ({
      ...item,
      imageUrl: item.imageUrl,
    }));
    res.json(clothesWithImages);
  });

  app.post(api.clothes.create.path, async (req, res) => {
    try {
      const input = api.clothes.create.input.parse(req.body);
      const clothing = await storage.createClothing(input);
      res.status(201).json(clothing);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
        });
      }
      console.error(err);
      res.status(500).json({
        message: "Failed to create clothing",
      });
    }
  });

  app.delete(api.clothes.delete.path, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });
      await storage.deleteClothing(id);
      res.status(204).send();
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Failed to delete clothing" });
    }
  });

  // --- Outfits ---
  app.get(api.outfits.list.path, async (_req, res) => {
    const outfits = await storage.getOutfits();
    res.json(outfits);
  });

  app.post(api.outfits.create.path, async (req, res) => {
    try {
      const input = api.outfits.create.input.parse(req.body);
      const { clothingIds, ...outfitData } = input;
      const outfit = await storage.createOutfit(outfitData, clothingIds);
      res.status(201).json(outfit);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join("."),
        });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.delete(api.outfits.delete.path, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });
      await storage.deleteOutfit(id);
      res.status(204).send();
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Failed to delete outfit" });
    }
  });

  // --- Image Upload + AI Analysis ---
  app.post(
    api.uploads.uploadImage.path,
    upload.single("image"),
    async (req, res) => {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }
      const url = req.file.path;
      try {
        const visionResponse = await openai.chat.completions.create({
          model: "gpt-4o",
          max_tokens: 200,
          messages: [
            {
              role: "user",
              content: [
                { type: "image_url", image_url: { url: url, detail: "high" } },
                {
                  type: "text",
                  text: "Analyze this clothing item and respond ONLY with JSON.",
                },
              ],
            },
          ],
        });

        const rawContent =
          visionResponse.choices[0]?.message?.content?.trim() || "{}";
        const jsonStr = rawContent
          .replace(/^```[a-z]*\n?/i, "")
          .replace(/\n?```$/i, "")
          .trim();
        const detected = JSON.parse(jsonStr);

        return res.json({
          url,
          detectedType: detected.clothingType,
          detectedCategory: detected.category,
          detectedColor: detected.color,
          detectedStyle: detected.style,
          detectedSeason: detected.season,
          detectedPattern: detected.pattern,
          detectedMaterial: detected.material || "unknown",
          detectedBrand: detected.brand || "unknown",
        });
      } catch (err) {
        return res.json({ url });
      }
    },
  );

  // --- Weather helper ---
  async function fetchWeather(lat: number, lon: number) {
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&temperature_unit=celsius&timezone=auto`;
      const weatherRes = await fetch(url);
      if (!weatherRes.ok) return null;
      const data = await weatherRes.json();
      const tempC = Math.round(data.current?.temperature_2m ?? 20);
      const code = data.current?.weather_code ?? 0;
      let condition = "Clear";
      let emoji = "☀️";
      if (code <= 3) {
        condition = "Partly Cloudy";
        emoji = "⛅";
      } else if (code <= 67) {
        condition = "Rainy";
        emoji = "🌧️";
      }
      return { tempC, condition, emoji };
    } catch {
      return null;
    }
  }

  app.get("/api/weather", async (req, res) => {
    const lat = parseFloat(req.query.lat as string);
    const lon = parseFloat(req.query.lon as string);
    if (isNaN(lat) || isNaN(lon))
      return res.status(400).json({ message: "Error" });
    const weather = await fetchWeather(lat, lon);
    res.json(weather);
  });

  // --- AI: Suggest Outfits ---
  app.get("/api/ai/suggest-outfits", async (req, res) => {
    try {
      const lat = req.query.lat ? Number(req.query.lat) : null;
      const lon = req.query.lon ? Number(req.query.lon) : null;
      const clothes = await storage.getClothes();
      const calendarEntries = await storage.getCalendarEntries();
      const today = new Date();
      const cutoff = new Date(today);
      cutoff.setDate(cutoff.getDate() - 30);
      const cutoffStr = cutoff.toISOString().slice(0, 10);

      const recentEntries = calendarEntries.filter(
        (e) => e.date >= cutoffStr && e.outfitId,
      );

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [{ role: "system", content: "You are a stylist." }],
        response_format: { type: "json_object" },
      });

      res.json(
        JSON.parse(response.choices[0].message.content || '{"outfits":[]}'),
      );
    } catch (err) {
      res.status(500).json({ message: "Error" });
    }
  });

  // --- AI: Mix & Match ---
  app.post("/api/ai/mix-match", async (req, res) => {
    try {
      const { clothingId } = req.body;
      const allClothes = await storage.getClothes();
      const prompt = `Match item ${clothingId} with others. JSON ONLY.`;
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
      });
      res.json(JSON.parse(response.choices[0].message.content || "{}"));
    } catch (err) {
      res.status(500).json({ message: "Error" });
    }
  });

  // --- Calendar ---
  app.get("/api/calendar", async (_req, res) => {
    const entries = await storage.getCalendarEntries();
    res.json(entries);
  });

  app.post("/api/calendar", async (req, res) => {
    const entry = await storage.upsertCalendarEntry(req.body);
    res.json(entry);
  });

  // --- Profile ---
  app.get("/api/user/profile", async (_req, res) => {
    const profile = await storage.getProfile();
    res.json(profile || {});
  });

  app.patch("/api/user/profile", async (req, res) => {
    const updated = await storage.upsertProfile(req.body);
    res.json(updated);
  });

  return httpServer;
}
