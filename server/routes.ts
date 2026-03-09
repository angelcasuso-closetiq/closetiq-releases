import type { Express } from "express";
import type { Server } from "http";
import { storage, seedDatabase } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs";
import express from "express";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

const upload = multer({
  dest: path.join(process.cwd(), "uploads"),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Serve uploaded files statically
  app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

  // --- Clothes ---
  app.get(api.clothes.list.path, async (_req, res) => {
    const clothes = await storage.getClothes();
    res.json(clothes);
  });

  app.post(api.clothes.create.path, async (req, res) => {
    try {
      const input = api.clothes.create.input.parse(req.body);
      const clothing = await storage.createClothing(input);
      res.status(201).json(clothing);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      throw err;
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
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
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
  app.post(api.uploads.uploadImage.path, upload.single("image"), async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const url = `/uploads/${req.file.filename}`;

    // Run AI vision analysis in parallel with responding fast — we do it synchronously
    // so the frontend gets detected fields right away
    try {
      const imageBuffer = fs.readFileSync(req.file.path);
      const base64Image = imageBuffer.toString("base64");
      const mimeType = req.file.mimetype || "image/jpeg";

      const visionResponse = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        max_tokens: 200,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image_url",
                image_url: {
                  url: `data:${mimeType};base64,${base64Image}`,
                  detail: "low",
                },
              },
              {
                type: "text",
                text: `Analyze this clothing item photo and respond ONLY with a JSON object (no markdown, no code block) with these exact keys:
- "category": one of: tops, bottoms, dresses, outerwear, shoes, accessories
- "color": main color in 1-3 words (e.g. "navy blue", "white", "black")  
- "style": one of: casual, formal, sport, evening, work
- "season": one of: all, spring, summer, fall, winter

Example: {"category":"tops","color":"white","style":"casual","season":"all"}`,
              },
            ],
          },
        ],
      });

      const rawContent = visionResponse.choices[0]?.message?.content?.trim() || "{}";
      // Strip any markdown code fences if the model adds them
      const jsonStr = rawContent.replace(/^```[a-z]*\n?/i, "").replace(/\n?```$/i, "").trim();
      const detected = JSON.parse(jsonStr);

      return res.json({
        url,
        detectedCategory: detected.category,
        detectedColor: detected.color,
        detectedStyle: detected.style,
        detectedSeason: detected.season,
      });
    } catch (err) {
      console.error("AI vision analysis failed (non-fatal):", err);
      // Still return the URL even if analysis fails
      return res.json({ url });
    }
  });

  // --- AI: Suggest Outfits ---
  app.post(api.ai.suggestOutfit.path, async (req, res) => {
    try {
      const { occasion = "any" } = req.body;
      const clothes = await storage.getClothes();

      if (clothes.length === 0) {
        return res.json({
          outfits: [{
            clothingIds: [],
            name: "Empty Wardrobe",
            reasoning: "Your wardrobe is empty. Add some clothes first to get AI outfit suggestions!",
            colorHarmony: [],
          }]
        });
      }

      const wardrobeContext = clothes
        .map((c) => `ID: ${c.id}, Category: ${c.category}, Color: ${c.color || "unknown"}, Style: ${c.style || "unknown"}, Season: ${c.season || "all"}`)
        .join("\n");

      const occasionNote = occasion && occasion !== "any"
        ? `The user wants outfits suitable for: ${occasion}.`
        : "Generate versatile outfit combinations.";

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are a professional fashion stylist with expert knowledge of color theory and style coordination. 
${occasionNote}
Given the user's wardrobe items, generate UP TO 3 distinct outfit combinations. Use ONLY the IDs provided.

For each outfit:
- Pick 2-4 items that work well together
- Aim for variety: don't repeat the same items across outfits unless the wardrobe is small
- Consider color harmony (complementary, neutral, monochromatic etc.)
- Prioritize a top/dress + bottom combination; add shoes and jacket if available

Respond ONLY with a valid JSON object (no markdown):
{
  "outfits": [
    {
      "clothingIds": [1, 2, 3],
      "name": "Short outfit name (2-4 words)",
      "reasoning": "One sentence explanation of why this combination works, mentioning the specific colors and style.",
      "colorHarmony": ["color1", "color2", "color3"]
    }
  ]
}`,
          },
          {
            role: "user",
            content: `My wardrobe:\n${wardrobeContext}`,
          },
        ],
        response_format: { type: "json_object" },
      });

      const raw = response.choices[0]?.message?.content || '{"outfits":[]}';
      const result = JSON.parse(raw);
      // Ensure outfits is always an array
      if (!Array.isArray(result.outfits)) result.outfits = [];
      res.json(result);
    } catch (err) {
      console.error("AI Suggestion Error:", err);
      res.status(500).json({ message: "Failed to generate AI suggestion" });
    }
  });

  // --- AI: Shopping Assistant ---
  app.post(api.ai.shoppingAssistant.path, async (req, res) => {
    try {
      const input = api.ai.shoppingAssistant.input.parse(req.body);
      const clothes = await storage.getClothes();

      const wardrobeContext = clothes.length > 0
        ? clothes.map((c) => `Category: ${c.category}, Color: ${c.color || "unknown"}, Style: ${c.style || "unknown"}, Season: ${c.season || "unknown"}`).join("\n")
        : "Wardrobe is empty.";

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are a smart shopping assistant for a fashion app. The user wants to buy a new item. Check their wardrobe for similar items and advise them. Be conversational and helpful. Respond with JSON: { 'advice': string, 'similarItemsCount': number }.",
          },
          {
            role: "user",
            content: `I want to buy a new ${input.color ? input.color + " " : ""}${input.category}. My current wardrobe:\n${wardrobeContext}`,
          },
        ],
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(response.choices[0]?.message?.content || '{"advice":"Could not analyze wardrobe.", "similarItemsCount": 0}');
      res.json(result);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error("AI Shopping Assistant Error:", err);
      res.status(500).json({ message: "Failed to process shopping query" });
    }
  });

  // Seed database on startup
  seedDatabase().catch(console.error);

  return httpServer;
}
