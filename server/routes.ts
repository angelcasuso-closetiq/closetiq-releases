import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage, seedDatabase } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs";
import express from "express";
import { openai } from "./replit_integrations/audio/client"; // Reusing the openai instance from audio client or can just initialize directly

// Configure multer for file uploads
const upload = multer({
  dest: path.join(process.cwd(), "uploads"),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Serve uploaded files statically
  app.use('/uploads', express.static(path.join(process.cwd(), "uploads")));

  // API Routes
  
  // Clothes
  app.get(api.clothes.list.path, async (req, res) => {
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
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.delete(api.clothes.delete.path, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID" });
      }
      await storage.deleteClothing(id);
      res.status(204).send();
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Failed to delete clothing" });
    }
  });

  // Outfits
  app.get(api.outfits.list.path, async (req, res) => {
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
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.delete(api.outfits.delete.path, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID" });
      }
      await storage.deleteOutfit(id);
      res.status(204).send();
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Failed to delete outfit" });
    }
  });

  // Image Upload
  app.post(api.uploads.uploadImage.path, upload.single('image'), (req, res) => {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }
    
    // Return the URL to the uploaded file
    const url = `/uploads/${req.file.filename}`;
    res.json({ url });
  });

  // AI Routes
  app.post(api.ai.suggestOutfit.path, async (req, res) => {
    try {
      const clothes = await storage.getClothes();
      if (clothes.length === 0) {
        return res.json({ clothingIds: [], reasoning: "Your wardrobe is empty. Add some clothes first!" });
      }

      const wardrobeContext = clothes.map(c => 
        `ID: ${c.id}, Category: ${c.category}, Color: ${c.color || 'unknown'}, Style: ${c.style || 'unknown'}, Season: ${c.season || 'unknown'}`
      ).join('\n');

      const response = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: [
          {
            role: "system",
            content: "You are a professional fashion stylist. You will be given a list of clothes in a user's wardrobe. Your job is to create ONE stylish outfit combination using ONLY the provided items. Respond with a JSON object containing 'clothingIds' (array of integers) and 'reasoning' (a short explanation of why this outfit works). Make sure to include a top and a bottom, or a dress, and optionally shoes/jackets if available."
          },
          {
            role: "user",
            content: `Here is my wardrobe:\n${wardrobeContext}`
          }
        ],
        response_format: { type: "json_object" }
      });

      const result = JSON.parse(response.choices[0]?.message?.content || '{"clothingIds":[],"reasoning":"Could not generate an outfit."}');
      res.json(result);
      
    } catch (err) {
      console.error("AI Suggestion Error:", err);
      res.status(500).json({ message: "Failed to generate AI suggestion" });
    }
  });

  app.post(api.ai.shoppingAssistant.path, async (req, res) => {
    try {
      const input = api.ai.shoppingAssistant.input.parse(req.body);
      const clothes = await storage.getClothes();
      
      const wardrobeContext = clothes.map(c => 
        `Category: ${c.category}, Color: ${c.color || 'unknown'}, Style: ${c.style || 'unknown'}, Season: ${c.season || 'unknown'}`
      ).join('\n');

      const response = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: [
          {
            role: "system",
            content: "You are a smart shopping assistant. The user is asking if they should buy a new item. Check their wardrobe to see if they already own similar items. Provide advice on whether it's a good purchase or redundant. Respond with a JSON object containing 'advice' (string) and 'similarItemsCount' (integer)."
          },
          {
            role: "user",
            content: `I want to buy a new ${input.color ? input.color + ' ' : ''}${input.category}. Here is my current wardrobe:\n${wardrobeContext}`
          }
        ],
        response_format: { type: "json_object" }
      });

      const result = JSON.parse(response.choices[0]?.message?.content || '{"advice":"Could not analyze wardrobe.", "similarItemsCount": 0}');
      res.json(result);

    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
        });
      }
      console.error("AI Shopping Assistant Error:", err);
      res.status(500).json({ message: "Failed to process shopping query" });
    }
  });

  // Seed Database on startup
  seedDatabase().catch(console.error);

  return httpServer;
}
