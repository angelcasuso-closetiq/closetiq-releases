import type { Express } from "express";
import type { Server } from "http";
import { storage, seedDatabase } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import multer from "multer";
import path from "path";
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

  // --- Image Upload ---
  app.post(api.uploads.uploadImage.path, upload.single("image"), (req, res) => {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }
    const url = `/uploads/${req.file.filename}`;
    res.json({ url });
  });

  // --- AI: Suggest Outfit ---
  app.post(api.ai.suggestOutfit.path, async (_req, res) => {
    try {
      const clothes = await storage.getClothes();
      if (clothes.length === 0) {
        return res.json({ clothingIds: [], reasoning: "Your wardrobe is empty. Add some clothes first to get AI outfit suggestions!" });
      }

      const wardrobeContext = clothes
        .map((c) => `ID: ${c.id}, Category: ${c.category}, Color: ${c.color || "unknown"}, Style: ${c.style || "unknown"}, Season: ${c.season || "unknown"}`)
        .join("\n");

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are a professional fashion stylist. Given a list of clothes, create ONE stylish outfit using ONLY the provided items. Respond with a JSON object containing 'clothingIds' (array of integers from the IDs listed) and 'reasoning' (a short explanation). Aim to include a top/dress and bottom, plus shoes/jacket if available.",
          },
          { role: "user", content: `Here is my wardrobe:\n${wardrobeContext}` },
        ],
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(response.choices[0]?.message?.content || '{"clothingIds":[],"reasoning":"Could not generate an outfit."}');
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
