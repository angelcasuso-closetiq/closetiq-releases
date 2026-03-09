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

  // --- Weather helper ---
  async function fetchWeather(lat: number, lon: number) {
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&temperature_unit=celsius&timezone=auto`;
      const weatherRes = await fetch(url);
      if (!weatherRes.ok) return null;
      const data = await weatherRes.json() as any;
      const tempC: number = Math.round(data.current?.temperature_2m ?? 20);
      const code: number = data.current?.weather_code ?? 0;
      // WMO code → friendly label + emoji
      let condition = "Clear";
      let emoji = "☀️";
      if (code === 0) { condition = "Clear"; emoji = "☀️"; }
      else if (code <= 3) { condition = "Partly Cloudy"; emoji = "⛅"; }
      else if (code <= 48) { condition = "Foggy"; emoji = "🌫️"; }
      else if (code <= 67) { condition = "Rainy"; emoji = "🌧️"; }
      else if (code <= 77) { condition = "Snowy"; emoji = "❄️"; }
      else if (code <= 82) { condition = "Showery"; emoji = "🌦️"; }
      else if (code <= 86) { condition = "Snow Showers"; emoji = "🌨️"; }
      else { condition = "Stormy"; emoji = "⛈️"; }
      return { tempC, condition, emoji };
    } catch {
      return null;
    }
  }

  // GET /api/weather — used by the frontend weather widget
  app.get('/api/weather', async (req, res) => {
    const lat = parseFloat(req.query.lat as string);
    const lon = parseFloat(req.query.lon as string);
    if (isNaN(lat) || isNaN(lon)) {
      return res.status(400).json({ message: "lat and lon are required" });
    }
    const weather = await fetchWeather(lat, lon);
    if (!weather) return res.status(502).json({ message: "Could not fetch weather" });
    res.json(weather);
  });

  // --- AI: Suggest Outfits ---
  app.post(api.ai.suggestOutfit.path, async (req, res) => {
    try {
      const { occasion = "any", lat, lon } = req.body;
      const [clothes, calendarEntries] = await Promise.all([
        storage.getClothes(),
        storage.getCalendarEntries(),
      ]);

      if (clothes.length === 0) {
        return res.json({
          outfits: [{
            clothingIds: [],
            name: "Empty Wardrobe",
            reasoning: "Your wardrobe is empty. Add some clothes first!",
            colorHarmony: [],
          }]
        });
      }

      // Fetch weather if coordinates provided
      const weather = (lat && lon) ? await fetchWeather(Number(lat), Number(lon)) : null;

      // Build past-outfit context (last 30 days)
      const today = new Date();
      const cutoff = new Date(today);
      cutoff.setDate(cutoff.getDate() - 30);
      const cutoffStr = cutoff.toISOString().slice(0, 10);

      const recentEntries = calendarEntries.filter(e => e.date >= cutoffStr && e.outfitId);
      // outfitId → most recent date worn
      const recentOutfitMap: Record<number, string> = {};
      for (const e of recentEntries) {
        if (!e.outfitId) continue;
        if (!recentOutfitMap[e.outfitId] || e.date > recentOutfitMap[e.outfitId]) {
          recentOutfitMap[e.outfitId] = e.date;
        }
      }

      // Build worn-recently note for prompt
      const wornRecentlyLines = Object.entries(recentOutfitMap).map(([oid, date]) => {
        const daysAgo = Math.round((today.getTime() - new Date(date).getTime()) / 86400000);
        return `Outfit ID ${oid} was worn ${daysAgo} day${daysAgo !== 1 ? "s" : ""} ago — prefer avoiding if possible.`;
      });

      // Wardrobe context
      const wardrobeContext = clothes
        .map((c) => `ID: ${c.id}, Category: ${c.category}, Color: ${c.color || "unknown"}, Style: ${c.style || "unknown"}, Season: ${c.season || "all"}`)
        .join("\n");

      // Weather context
      let weatherNote = "";
      if (weather) {
        const { tempC, condition } = weather;
        let tempAdvice = "";
        if (tempC >= 25) tempAdvice = "It's warm — prefer light fabrics, avoid heavy outerwear.";
        else if (tempC >= 15) tempAdvice = "Mild weather — layers like jackets are great.";
        else if (tempC >= 5) tempAdvice = "Cool — recommend adding a jacket or coat.";
        else tempAdvice = "Very cold — prioritize warm outerwear and layering.";
        weatherNote = `Current weather: ${condition}, ${tempC}°C. ${tempAdvice}`;
        if (condition === "Rainy" || condition === "Stormy" || condition === "Showery") {
          weatherNote += " Avoid suede and delicate fabrics; practical footwear is key.";
        }
        if (condition === "Snowy" || condition === "Snow Showers") {
          weatherNote += " Prioritize warm boots and heavy outerwear.";
        }
      }

      const occasionNote = occasion && occasion !== "any"
        ? `Occasion: ${occasion}.`
        : "Occasion: everyday versatile wear.";

      const systemPrompt = `You are an expert fashion stylist with deep knowledge of color theory, outfit composition, and weather-appropriate dressing.

## Context
${occasionNote}
${weatherNote ? `## Weather\n${weatherNote}` : ""}
${wornRecentlyLines.length > 0 ? `## Recently Worn (avoid repeating if wardrobe allows)\n${wornRecentlyLines.join("\n")}` : ""}

## Your Task
Generate UP TO 3 distinct outfit combinations using ONLY the IDs provided. Each outfit must follow these rules:

### Category completeness
- Always include at least one top (shirt/dress) AND one bottom (pants/skirt) OR a dress alone
- Add shoes if available; add outerwear if the weather is cool/cold or rainy
- Do NOT create an outfit of only bottoms or only accessories

### Color compatibility
- NEUTRAL base: white/beige/black/grey pairs with almost anything
- COMPLEMENTARY: opposite colors on the wheel (e.g. blue + orange, purple + yellow)
- ANALOGOUS: neighboring colors (e.g. navy + sky blue + white)
- MONOCHROMATIC: same hue in different tones (e.g. light blue + denim blue)
- AVOID clashing combinations (red + pink, orange + purple) unless it's a bold fashion choice

### Variety
- Use different items across the 3 outfits as much as the wardrobe allows
- If an outfit was recently worn, try not to repeat it

Respond ONLY with a valid JSON object (no markdown):
{
  "outfits": [
    {
      "clothingIds": [1, 2, 3],
      "name": "Short outfit name (2-4 words)",
      "reasoning": "2 sentences: first explain the color harmony, then explain why it suits the weather/occasion.",
      "colorHarmony": ["color1", "color2", "color3"]
    }
  ]
}`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `My wardrobe:\n${wardrobeContext}` },
        ],
        response_format: { type: "json_object" },
      });

      const raw = response.choices[0]?.message?.content || '{"outfits":[]}';
      const result = JSON.parse(raw);
      if (!Array.isArray(result.outfits)) result.outfits = [];

      res.json({
        weather: weather ?? undefined,
        outfits: result.outfits,
      });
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

  // --- Calendar ---
  app.get(api.calendar.list.path, async (_req, res) => {
    const entries = await storage.getCalendarEntries();
    res.json(entries);
  });

  app.post(api.calendar.upsert.path, async (req, res) => {
    try {
      const input = api.calendar.upsert.input.parse(req.body);
      const entry = await storage.upsertCalendarEntry({
        date: input.date,
        outfitId: input.outfitId ?? null,
        notes: input.notes ?? null,
      });
      res.json(entry);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error("Calendar upsert error:", err);
      res.status(500).json({ message: "Failed to save calendar entry" });
    }
  });

  app.delete('/api/calendar/:date', async (req, res) => {
    await storage.deleteCalendarEntry(req.params.date);
    res.status(204).send();
  });

  // --- AI: Outfit From Photo ---
  app.post('/api/ai/outfit-from-photo', upload.single('photo'), async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ message: "No photo uploaded" });
    }

    try {
      // Save the file and build a URL for display
      const filename = req.file.filename;
      const url = `/uploads/${filename}`;

      const imageBuffer = fs.readFileSync(req.file.path);
      const base64Image = imageBuffer.toString("base64");
      const mimeType = req.file.mimetype || "image/jpeg";

      // Step 1: Vision — detect the clothing item
      const visionResponse = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        max_tokens: 200,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image_url",
                image_url: { url: `data:${mimeType};base64,${base64Image}`, detail: "low" },
              },
              {
                type: "text",
                text: `Analyze this clothing item. Respond ONLY with a JSON object (no markdown):
{
  "category": one of: tops, bottoms, dresses, outerwear, shoes, accessories,
  "color": main color in 1-3 words (e.g. "navy blue", "white", "floral print"),
  "description": one short phrase describing the item (e.g. "white linen button-down shirt")
}`,
              },
            ],
          },
        ],
      });

      const rawVision = visionResponse.choices[0]?.message?.content?.trim() || "{}";
      const jsonVision = rawVision.replace(/^```[a-z]*\n?/i, "").replace(/\n?```$/i, "").trim();
      const detectedItem = JSON.parse(jsonVision);
      if (!detectedItem.category) detectedItem.category = "tops";
      if (!detectedItem.color) detectedItem.color = "unknown";
      if (!detectedItem.description) detectedItem.description = "clothing item";

      // Step 2: Suggest 3 wardrobe outfits that complement this item
      const clothes = await storage.getClothes();
      if (clothes.length === 0) {
        return res.json({
          detectedItem,
          photoUrl: url,
          outfits: [],
        });
      }

      const wardrobeContext = clothes
        .map((c) => `ID: ${c.id}, Category: ${c.category}, Color: ${c.color || "unknown"}, Style: ${c.style || "unknown"}`)
        .join("\n");

      const styleResponse = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are a professional fashion stylist. The user has a NEW item (not in their wardrobe): a ${detectedItem.description} (category: ${detectedItem.category}, color: ${detectedItem.color}).

Suggest UP TO 3 distinct outfits by pairing this new item with items from their wardrobe. Pick 1-3 wardrobe items per outfit. 
Consider color compatibility and style. The new item is ALWAYS included — do NOT include its ID (it's not in the wardrobe).

Respond ONLY with a JSON object (no markdown):
{
  "outfits": [
    {
      "clothingIds": [wardrobe item IDs],
      "name": "Short outfit name (2-4 words)",
      "reasoning": "One sentence explaining why this combination works with the new item.",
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

      const rawStyle = styleResponse.choices[0]?.message?.content || '{"outfits":[]}';
      const result = JSON.parse(rawStyle);
      if (!Array.isArray(result.outfits)) result.outfits = [];

      res.json({
        detectedItem,
        photoUrl: url,
        outfits: result.outfits,
      });
    } catch (err) {
      console.error("Outfit From Photo Error:", err);
      res.status(500).json({ message: "Failed to analyze photo" });
    }
  });

  // Seed database on startup
  seedDatabase().catch(console.error);

  return httpServer;
}
