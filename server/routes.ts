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
  },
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
      throw err;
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

      const url = req.file.path || req.file.url;

      // Run AI vision analysis in parallel with responding fast — we do it synchronously
      // so the frontend gets detected fields right away
      try {
        const imageUrl = req.file.path;
        const visionResponse = await openai.chat.completions.create({
          model: "gpt-4o",
          max_tokens: 200,
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "image_url",
                  image_url: {
                    url: imageUrl,
                    detail: "high",
                  },
                },
                {
                  type: "text",
                  text: `You are a professional fashion stylist AI.
                  Analyze this clothing item photo carefully and respond ONLY with a JSON object.

                  Identify the garment as accurately as possible.

                  Rules:
                  - category must be one of:
                                            tops,
                                            blouses,
                                            long_sleeve_tops,
                                            bottoms,
                                            shorts,
                                            skirts,
                                            sportswear,
                                            lingerie,
                                            dresses,
                                            outerwear,
                                            shoes,
                                            accessories
                  - color should be the dominant visible color
                  - style should be one of: casual, formal, sport, evening, work
                  - season should be the most suitable season for wearing the item
                  - pattern should describe the visible texture or print

                  Respond exactly in this format:

                 {
                  "clothingType": "specific garment name",
                  "category": "tops | bottoms | dresses | outerwear | shoes | accessories",
                  "material": "cotton | denim | leather | wool | polyester | linen | silk | unknown",
                  "color": "dominant color",
                  "brand": "brand name if visible otherwise unknown",
                  "style": "casual | formal | sport | evening | work",
                  "season": "all | spring | summer | fall | winter",
                   "pattern": "solid | stripes | plaid | floral | denim | graphic | animal"
                   }`,
                },
              ],
            },
          ],
        });

        const rawContent =
          visionResponse.choices[0]?.message?.content?.trim() || "{}";
        // Strip any markdown code fences if the model adds them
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
        console.error("AI vision analysis failed (non-fatal):", err);
        // Still return the URL even if analysis fails
        return res.json({
          url,
        });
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

      // WMO code → friendly label + emoji
      let condition = "Clear";
      let emoji = "☀️";
      if (code === 0) {
        condition = "Clear";
        emoji = "☀️";
      } else if (code <= 3) {
        condition = "Partly Cloudy";
        emoji = "⛅";
      } else if (code <= 48) {
        condition = "Foggy";
        emoji = "🌫️";
      } else if (code <= 67) {
        condition = "Rainy";
        emoji = "🌧️";
      } else if (code <= 77) {
        condition = "Snowy";
        emoji = "❄️";
      } else if (code <= 82) {
        condition = "Showery";
        emoji = "🌦️";
      } else if (code <= 86) {
        condition = "Snow Showers";
        emoji = "🌨️";
      } else {
        condition = "Stormy";
        emoji = " ��️";
      }
      return { tempC, condition, emoji };
    } catch {
      return null;
    }
  }

  // GET /api/weather — used by the frontend weather widget
  app.get("/api/weather", async (req, res) => {
    const lat = parseFloat(req.query.lat as string);
    const lon = parseFloat(req.query.lon as string);
    if (isNaN(lat) || isNaN(lon)) {
      return res.status(400).json({ message: "lat and lon are required" });
    }
    const weather = await fetchWeather(lat, lon);
    if (!weather)
      return res.status(502).json({ message: "Could not fetch weather" });
    res.json(weather);
  });

  // --- AI: Suggest Outfits ---
  app.get("/api/ai/suggest-outfits", async (req, res) => {
    try {
      const lat = req.query.lat ? Number(req.query.lat) : null;
      const lon = req.query.lon ? Number(req.query.lon) : null;
      const occasion = req.query.occasion as string;

      const clothes = await storage.getClothes();
      const profile = await storage.getProfile();
      const calendarEntries = await storage.getCalendarEntries();

      // Fetch weather if coordinates provided
      const weather = lat && lon ? await fetchWeather(lat, lon) : null;

      // Build past-outfit context (last 30 days)
      const today = new Date();
      const cutoff = new Date(today);
      cutoff.setDate(cutoff.getDate() - 30);
      const cutoffStr = cutoff.toISOString().slice(0, 10);

      const recentEntries = calendarEntries.filter(
        (e) => e.date >= cutoffStr && e.outfitId,
      );

      // ... (Aquí mantienes tu función normalizeCategory que ya tienes)
      function normalizeCategory(cat: string): string {
        const c = (cat || "").toLowerCase().trim();
        if (["blouse", "blusa"].some((k) => c.includes(k))) return "blouses";
        if (["long sleeve", "manga larga"].some((k) => c.includes(k)))
          return "long_sleeve_tops";
        if (["skirt", "falda"].some((k) => c.includes(k))) return "skirts";
        if (["pant", "jean", "bottom"].some((k) => c.includes(k)))
          return "bottoms";
        if (["dress", "vestido"].some((k) => c.includes(k))) return "dresses";
        if (["shoe", "zapato", "sneaker"].some((k) => c.includes(k)))
          return "shoes";
        return c;
      }

      // Build vision parts
      const contentParts: any[] = [
        {
          type: "text",
          text: "Analyze these items and suggest 3 outfits. Return JSON only.",
        },
      ];

      // (Agregamos las imágenes al prompt como ya tenías en tu lógica)
      for (const item of clothes) {
        if (item.imageUrl) {
          contentParts.push({
            type: "image_url",
            image_url: { url: item.imageUrl, detail: "low" },
          });
        }
      }

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: "You are a professional stylist." },
          { role: "user", content: contentParts },
        ],
        response_format: { type: "json_object" },
      });

      res.json(
        JSON.parse(response.choices[0].message.content || '{"outfits":[]}'),
      );
    } catch (err) {
      console.error("Suggest outfits error:", err);
      res.status(500).json({ message: "Error generating suggestions" });
    }
  });

  // --- AI: Mix & Match (COMPLETO) ---
  app.post("/api/ai/mix-match", async (req, res) => {
    try {
      const { clothingId } = z
        .object({ clothingId: z.number() })
        .parse(req.body);
      const allClothes = await storage.getClothes();
      const anchor = allClothes.find((c) => c.id === clothingId);

      if (!anchor) return res.status(404).json({ message: "Item not found" });

      const prompt = `Match this item (ID:${anchor.id}, ${anchor.category}, ${anchor.color}) 
      with 2-3 other items from this list: ${JSON.stringify(allClothes.filter((c) => c.id !== clothingId))}.
      Respond ONLY JSON: { "matchingIds": [numbers], "reasoning": "string" }`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(response.choices[0].message.content || "{}");
      res.json({ anchorId: clothingId, ...result });
    } catch (err) {
      res.status(500).json({ message: "Error in mix & match" });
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
