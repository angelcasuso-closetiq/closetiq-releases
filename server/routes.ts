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
  app.post(
    "/api/ai/detect-outfit",
    upload.single("image"),
    async (req, res) => {
      if (!req.file) {
        return res.status(400).json({ message: "No image uploaded" });
      }

      try {
        const imageUrl = req.file.path;

        const response = await openai.chat.completions.create({
          model: "gpt-4o",
          max_tokens: 400,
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
                  text: `
Analyze this photo.

Detect ALL clothing items visible on the person.

Respond ONLY JSON:

{
 "items":[
   {
    "category":"tops | bottoms | dresses | outerwear | shoes | accessories",
    "type":"specific garment name",
    "color":"dominant color",
    "material":"cotton | denim | leather | wool | polyester | silk | linen | unknown"
   }
 ]
}
`,
                },
              ],
            },
          ],
        });

        const raw = response.choices[0]?.message?.content || "{}";

        const json = raw
          .replace(/^```[a-z]*\n?/i, "")
          .replace(/\n?```$/i, "")
          .trim();

        const detected = JSON.parse(json);

        const savedItems = [];

        for (const item of detected.items || []) {
          const clothing = await storage.createClothing({
            category: item.category,
            color: item.color || null,
            material: item.material || null,
            imageUrl: imageUrl,
          });

          savedItems.push(clothing);
        }

        res.json({
          imageUrl,
          items: savedItems,
        });
      } catch (err) {
        console.error("AI outfit detection error:", err);

        res.status(500).json({
          message: "Failed to analyze outfit",
        });
      }
    },
  );

  // --- AI: Today Outfit ---

  app.get("/api/ai/today-outfit", async (req, res) => {
    try {
      const { lat, lon } = req.query;

      const clothes = await storage.getClothes();

      if (clothes.length === 0) {
        return res.json({
          message: "Your wardrobe is empty. Add clothes first.",
        });
      }

      let weatherInfo = "";

      if (lat && lon) {
        const weather = await fetchWeather(Number(lat), Number(lon));
        if (weather) {
          weatherInfo = `Weather today: ${weather.condition}, ${weather.tempC}°C`;
        }
      }

      const wardrobe = clothes
        .map((c) => `ID:${c.id} | ${c.category} | ${c.color}`)
        .join("\n");

      const prompt = `
You are a professional fashion stylist.

Based on the user's wardrobe and the weather, suggest ONE outfit for today.

${weatherInfo}

Wardrobe:
${wardrobe}

Rules:
- choose 3-5 items maximum
- outfit must be realistic
- prioritize color harmony
- include shoes if available

Respond ONLY JSON:

{
 "clothingIds":[numbers],
 "name":"short outfit name",
 "reason":"why this outfit fits today's weather"
}
`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: "You are a fashion stylist." },
          { role: "user", content: prompt },
        ],
        response_format: { type: "json_object" },
      });

      const raw = response.choices[0]?.message?.content || "{}";
      const outfit = JSON.parse(raw);

      res.json(outfit);
    } catch (err) {
      console.error("Today outfit error:", err);
      res.status(500).json({ message: "Failed to generate today's outfit" });
    }
  });

  // --- AI: Suggest Outfits ---
  app.get("/api/ai/suggest-outfits", async (req, res) => {
    try {
      // Fetch weather if coordinates provided
      const weather =
        lat && lon ? await fetchWeather(Number(lat), Number(lon)) : null;

      // Build past-outfit context (last 30 days)
      const today = new Date();
      const cutoff = new Date(today);
      cutoff.setDate(cutoff.getDate() - 30);
      const cutoffStr = cutoff.toISOString().slice(0, 10);

      const recentEntries = calendarEntries.filter(
        (e) => e.date >= cutoffStr && e.outfitId,
      );
      const recentOutfitMap: Record<number, string> = {};
      for (const e of recentEntries) {
        if (!e.outfitId) continue;
        if (
          !recentOutfitMap[e.outfitId] ||
          e.date > recentOutfitMap[e.outfitId]
        ) {
          recentOutfitMap[e.outfitId] = e.date;
        }
      }

      const wornRecentlyLines = Object.entries(recentOutfitMap).map(
        ([oid, date]) => {
          const daysAgo = Math.round(
            (today.getTime() - new Date(date).getTime()) / 86400000,
          );
          return `Outfit ID ${oid} was worn ${daysAgo} day${daysAgo !== 1 ? "s" : ""} ago — prefer avoiding if possible.`;
        },
      );

      // Normalize category names for the AI context (handles legacy seed data)
      function normalizeCategory(cat: string): string {
        const c = (cat || "").toLowerCase().trim();
        if (["blouse", "blusa"].some((k) => c.includes(k))) return "blouses";
        if (["long sleeve", "manga larga", "3/4"].some((k) => c.includes(k)))
          return "long_sleeve_tops";
        if (["skirt", "falda"].some((k) => c.includes(k))) return "skirts";
        if (
          [
            "tee",
            "t-shirt",
            "top",
            "sweater",
            "hoodie",
            "jumper",
            "pullover",
          ].some((k) => c.includes(k))
        )
          return "tops";
        if (["short", "shorts", "pantalon corto"].some((k) => c.includes(k)))
          return "shorts";
        if (["sport", "gym", "training", "athletic"].some((k) => c.includes(k)))
          return "sportswear";
        if (
          ["lingerie", "bra", "panty", "underwear", "lenceria"].some((k) =>
            c.includes(k),
          )
        )
          return "lingerie";
        if (
          ["pant", "jean", "trouser", "legging", "bottom"].some((k) =>
            c.includes(k),
          )
        )
          return "bottoms";
        if (["dress", "gown", "frock"].some((k) => c.includes(k)))
          return "dresses";
        if (
          ["jacket", "coat", "blazer", "outerwear", "cardigan", "vest"].some(
            (k) => c.includes(k),
          )
        )
          return "outerwear";
        if (
          [
            "shoe",
            "boot",
            "sneaker",
            "heel",
            "sandal",
            "loafer",
            "pump",
            "flat",
          ].some((k) => c.includes(k))
        )
          return "shoes";
        if (
          [
            "bag",
            "belt",
            "hat",
            "scarf",
            "jewelry",
            "watch",
            "accessory",
            "accessories",
          ].some((k) => c.includes(k))
        )
          return "accessories";
        return cat;
      }

      // Group wardrobe by normalized category for context
      const byCategory: Record<string, typeof clothes> = {};
      for (const c of clothes) {
        const cat = normalizeCategory(c.category);
        if (!byCategory[cat]) byCategory[cat] = [];
        byCategory[cat].push(c);
      }

      // Build vision content array — include each item's actual image so the AI
      // can visually match colors, patterns, and styles across pieces
      type VisionPart =
        | { type: "text"; text: string }
        | { type: "image_url"; image_url: { url: string; detail: "high" } };

      const contentParts: VisionPart[] = [
        {
          type: "text",
          text: "Here are all the clothing items in my wardrobe. Each entry shows the photo of the item followed by its metadata. Study the actual visual appearance — color, pattern, texture — to inform your outfit choices:\n\n",
        },
      ];

      for (const item of clothes) {
        const cat = normalizeCategory(item.category);
        const meta = `ID:${item.id} | ${cat.toUpperCase()} | Color:${item.color || "?"} | Style:${item.style || "any"} | Season:${item.season || "all"}`;

        // Resolve image URL: local uploads → base64; external → pass URL directly
        let imageUrl: string | null = null;
        if (item.imageUrl.startsWith("/uploads/")) {
          const filename = item.imageUrl.slice("/uploads/".length);
          const filePath = path.join(process.cwd(), "uploads", filename);
          try {
            const buf = fs.readFileSync(filePath);
            imageUrl = `data:image/jpeg;base64,${buf.toString("base64")}`;
          } catch {
            // file not found — fall through to text-only for this item
          }
        } else if (item.imageUrl.startsWith("http")) {
          imageUrl = item.imageUrl;
        }

        if (imageUrl) {
          contentParts.push({
            type: "image_url",
            image_url: { url: imageUrl, detail: "high" },
          });
        }
        contentParts.push({ type: "text", text: `${meta}\n` });
      }

      contentParts.push({
        type: "text",
        text: "\nBased on the visual appearance of the items above, generate 3 stylish outfit combinations.",
      });

      // Weather context + advice
      let weatherNote = "";
      let needsOuterwear = false;
      if (weather) {
        const { tempC, condition } = weather;
        if (tempC >= 25)
          weatherNote = `${condition}, ${tempC}°C — light fabrics only, skip heavy outerwear.`;
        else if (tempC >= 15) {
          weatherNote = `${condition}, ${tempC}°C — mild, a light jacket is optional.`;
        } else if (tempC >= 5) {
          weatherNote = `${condition}, ${tempC}°C — cool, include a jacket or coat.`;
          needsOuterwear = true;
        } else {
          weatherNote = `${condition}, ${tempC}°C — very cold, prioritize warm outerwear and layers.`;
          needsOuterwear = true;
        }
        if (["Rainy", "Stormy", "Showery"].includes(condition)) {
          weatherNote += " Practical footwear is important — avoid suede.";
        }
        if (["Snowy", "Snow Showers"].includes(condition)) {
          weatherNote += " Warm boots and heavy outerwear are essential.";
        }
      }

      const occasionNote =
        occasion && occasion !== "any"
          ? `Occasion: ${occasion}`
          : "Occasion: everyday versatile wear";

      const outerwearRule =
        needsOuterwear && byCategory["outerwear"]?.length
          ? "- MUST include one outerwear item from the OUTERWEAR section due to the cold/wet weather."
          : "- Outerwear is optional unless the weather requires it.";

      // Build profile context for personalisation
      let profileNote = "";
      if (profile) {
        const parts: string[] = [];
        if (profile.name) parts.push(`User's name: ${profile.name}`);
        if (profile.preferredStyle)
          parts.push(
            `Preferred style: ${profile.preferredStyle} — strongly prefer outfits that match this aesthetic`,
          );
        if (profile.favoriteColors)
          parts.push(
            `Favorite colors: ${profile.favoriteColors} — prioritize these colors when choosing items`,
          );
        if (profile.clothingSize)
          parts.push(`Clothing size: ${profile.clothingSize}`);
        if (parts.length > 0) profileNote = parts.join(". ") + ".";
      }

      const systemPrompt = `You are a professional fashion stylist personalizing outfits for a specific user. Generate EXACTLY 3 distinct outfit suggestions using ONLY the clothing IDs listed below.

## Rules — every outfit MUST follow all of these:
1. TOPS/DRESS: Include exactly one top OR one dress. A dress alone satisfies both top and bottom.
2. BOTTOMS: Include exactly one bottom (pants/skirt/shorts) UNLESS the outfit already has a dress.
3. SHOES: You MUST include one item from the SHOES section in every outfit (if shoes exist in wardrobe).
4. OUTERWEAR: ${outerwearRule}
5. VARIETY: Try to use different items across outfits, but you MAY reuse the same item in multiple outfits if the wardrobe is small. Generating 3 outfits is always required.
6. ONLY USE VALID IDs: Use only the IDs shown in the wardrobe above — never invent IDs.

## Color compatibility rules:
- Neutral base (white/black/grey/beige) pairs with almost anything.
- Complementary colors (blue+orange, purple+yellow) create bold contrast.
- Analogous colors (navy+sky blue+white) are harmonious and safe.
- Monochromatic (same hue, different tones) is always elegant.
- Avoid clashing: red+pink, orange+purple.

## Context:
- ${occasionNote}
${weatherNote ? `- Weather: ${weatherNote}` : ""}
${profileNote ? `- User profile: ${profileNote}` : ""}
${wornRecentlyLines.length > 0 ? `- Wear history (avoid repeating):\n  ${wornRecentlyLines.join("\n  ")}` : ""}

Respond ONLY with valid JSON (no markdown, no explanation):
{
  "outfits": [
    {
      "clothingIds": [array of integer IDs],
      "name": "2-4 word outfit name",
      "reasoning": "One sentence on color harmony. One sentence on weather/occasion fit.",
      "colorHarmony": ["color1", "color2", "color3"],
      "harmonyType": "one of: Neutral Base | Complementary | Analogous | Monochromatic | Bold Contrast"
    }
  ]
}`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        max_tokens: 800,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: contentParts as any },
        ],
        response_format: { type: "json_object" },
      });

      const raw = response.choices[0]?.message?.content || '{"outfits":[]}';
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.outfits)) parsed.outfits = [];

      // ── Server-side validation + auto-fix ───────────────────────────────
      const validIds = new Set(clothes.map((c) => c.id));
      const clotheById = new Map(clothes.map((c) => [c.id, c]));
      const shoeItems = clothes.filter(
        (c) => normalizeCategory(c.category) === "shoes",
      );
      const usedIds = new Set<number>();

      const TOP_CATS = new Set(["tops", "dresses", "outerwear"]);
      const BOTTOM_CATS = new Set(["bottoms", "dresses"]);
      const DRESS_CATS = new Set(["dresses"]);

      const validatedOutfits = [];

      for (const outfit of parsed.outfits) {
        if (!Array.isArray(outfit.clothingIds)) continue;

        // 1. Filter to only valid, known IDs
        let ids: number[] = outfit.clothingIds
          .map((id: unknown) => Number(id))
          .filter((id: number) => validIds.has(id));

        const items = ids.map((id) => clotheById.get(id)!);
        const hasDress = items.some((i) =>
          DRESS_CATS.has(normalizeCategory(i.category)),
        );
        const hasTop = items.some((i) =>
          TOP_CATS.has(normalizeCategory(i.category)),
        );
        const hasBottom = items.some((i) =>
          BOTTOM_CATS.has(normalizeCategory(i.category)),
        );
        const hasShoes = items.some(
          (i) => normalizeCategory(i.category) === "shoes",
        );

        // 2. Skip outfits missing both a top and bottom (no valid base)
        if (!hasTop && !hasDress) continue;
        if (!hasBottom && !hasDress) continue;

        // 3. Auto-add shoes if missing and shoes exist in wardrobe
        if (!hasShoes && shoeItems.length > 0) {
          // Prefer unused shoes for variety; fall back to any shoe
          const unusedShoe = shoeItems.find((s) => !usedIds.has(s.id));
          const shoeToAdd = unusedShoe || shoeItems[0];
          ids.push(shoeToAdd.id);
        }

        // 4. Track used IDs to encourage variety across outfits
        for (const id of ids) usedIds.add(id);

        validatedOutfits.push({
          clothingIds: ids,
          name: outfit.name || "Styled Look",
          reasoning: outfit.reasoning || "",
          colorHarmony: Array.isArray(outfit.colorHarmony)
            ? outfit.colorHarmony
            : [],
          harmonyType: outfit.harmonyType || "",
        });

        if (validatedOutfits.length === 3) break;
      }
      res.json({ outfits: validatedOutfits });
    } catch (err) {
      console.error("AI Suggest Outfit Error:", err);
      res
        .status(500)
        .json({ message: "Failed to generate outfit suggestions" });
    }
  });
  // --- AI: Shopping Assistant ---
  app.post(api.ai.shoppingAssistant.path, async (req, res) => {
    try {
      const input = api.ai.shoppingAssistant.input.parse(req.body);
      const clothes = await storage.getClothes();

      const wardrobeContext =
        clothes.length > 0
          ? clothes
              .map(
                (c) =>
                  `Category: ${c.category}, Color: ${c.color || "unknown"}, Style: ${c.style || "unknown"}, Season: ${c.season || "unknown"}`,
              )
              .join("\n")
          : "Wardrobe is empty.";

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content:
              "You are a smart shopping assistant for a fashion app. The user wants to buy a new item. Check their wardrobe for similar items and advise them. Be conversational and helpful. Respond with JSON: { 'advice': string, 'similarItemsCount': number }.",
          },
          {
            role: "user",
            content: `I want to buy a new ${input.color ? input.color + " " : ""}${input.category}. My current wardrobe:\n${wardrobeContext}`,
          },
        ],
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(
        response.choices[0]?.message?.content ||
          '{"advice":"Could not analyze wardrobe.", "similarItemsCount": 0}',
      );
      res.json(result);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error("AI Shopping Assistant Error:", err);
      res.status(500).json({ message: "Failed to process shopping query" });
    }
  });

  // --- AI: Organize Wardrobe ---
  app.get("/api/ai/organize-wardrobe", async (req, res) => {
    try {
      const clothes = await storage.getClothes();

      if (clothes.length === 0) {
        return res.json({
          message: "Wardrobe empty",
        });
      }

      const wardrobe = clothes.map((c) => ({
        id: c.id,
        category: c.category,
        color: c.color,
        style: c.style,
        season: c.season,
      }));

      const prompt = `
You are a fashion wardrobe organizer.

Group these clothing items into logical sections.

Clothing:
${JSON.stringify(wardrobe)}

Organize by:
- color
- season
- style

Respond ONLY JSON:

{
 "byColor": {
   "black":[ids],
   "white":[ids]
 },
 "bySeason":{
   "summer":[ids],
   "winter":[ids]
 },
 "byStyle":{
   "casual":[ids],
   "formal":[ids]
 }
}
`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: "You organize wardrobes." },
          { role: "user", content: prompt },
        ],
        response_format: { type: "json_object" },
      });

      const raw = response.choices[0]?.message?.content || "{}";
      const organized = JSON.parse(raw);

      res.json(organized);
    } catch (err) {
      console.error("Wardrobe organization error:", err);
      res.status(500).json({ message: "Failed to organize wardrobe" });
    }
  });

  // --- AI: Mix & Match ---
  app.post("/api/ai/mix-match", async (req, res) => {
    try {
      const { clothingId } = z
        .object({ clothingId: z.number() })
        .parse(req.body);
      const [allClothes, profile] = await Promise.all([
        storage.getClothes(),
        storage.getProfile(),
      ]);

      const anchor = allClothes.find((c) => c.id === clothingId);
      if (!anchor)
        return res.status(404).json({ message: "Clothing item not found" });

      if (allClothes.length < 3) {
        return res.json({
          anchorId: clothingId,
          matches: [],
          reasoning:
            "Add more items to your wardrobe to get mix & match suggestions.",
        });
      }

      const others = allClothes.filter((c) => c.id !== clothingId);

      function normCat(cat: string): string {
        const c = (cat || "").toLowerCase();
        if (
          [
            "tops",
            "shirt",
            "blouse",
            "tee",
            "t-shirt",
            "sweater",
            "hoodie",
          ].some((k) => c.includes(k))
        )
          return "tops";
        if (
          [
            "bottoms",
            "pant",
            "jean",
            "trouser",
            "skirt",
            "short",
            "legging",
          ].some((k) => c.includes(k))
        )
          return "bottoms";
        if (["dress", "gown", "frock"].some((k) => c.includes(k)))
          return "dresses";
        if (
          ["outerwear", "jacket", "coat", "blazer", "cardigan"].some((k) =>
            c.includes(k),
          )
        )
          return "outerwear";
        if (
          ["shoes", "shoe", "boot", "sneaker", "heel", "sandal", "loafer"].some(
            (k) => c.includes(k),
          )
        )
          return "shoes";
        return cat;
      }

      const anchorCat = normCat(anchor.category);
      const othersByCategory = others.reduce(
        (acc, c) => {
          const cat = normCat(c.category);
          if (!acc[cat]) acc[cat] = [];
          acc[cat].push(c);
          return acc;
        },
        {} as Record<string, typeof others>,
      );

      const wardrobeLines = Object.entries(othersByCategory)
        .map(([cat, items]) => {
          return `${cat.toUpperCase()}: ${items.map((c) => `ID:${c.id}(${c.color || "?"},${c.style || "any"},${c.season || "all"})`).join(", ")}`;
        })
        .join("\n");

      let profileNote = "";
      if (profile) {
        const parts: string[] = [];
        if (profile.preferredStyle)
          parts.push(`Preferred style: ${profile.preferredStyle}`);
        if (profile.favoriteColors)
          parts.push(`Favorite colors: ${profile.favoriteColors}`);
        if (parts.length > 0) profileNote = parts.join(". ") + ".";
      }

      const prompt = `You are a fashion stylist. The user has selected this anchor piece:
ANCHOR: ID:${anchor.id} | Category:${anchorCat} | Color:${anchor.color || "unknown"} | Style:${anchor.style || "any"} | Season:${anchor.season || "all"}

Their remaining wardrobe:
${wardrobeLines}

${profileNote ? `User profile: ${profileNote}` : ""}

Find the BEST matching items from the wardrobe to pair with the anchor piece. Select ONE item from each relevant category (excluding the anchor's own category). Prioritize color harmony, style compatibility, and season. If no shoes exist, skip shoes.

Respond ONLY with a JSON object (no markdown):
{
  "matches": [
    { "clothingId": <number>, "category": "<category>", "reason": "<1 sentence why it pairs well>" },
    ...
  ],
  "reasoning": "<2-3 sentence overall styling note for this combination>"
}`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        max_tokens: 400,
        messages: [{ role: "user", content: prompt }],
      });

      const raw = response.choices[0]?.message?.content?.trim() || "{}";
      const jsonStr = raw
        .replace(/^```[a-z]*\n?/i, "")
        .replace(/\n?```$/i, "")
        .trim();
      const result = JSON.parse(jsonStr);

      return res.json({
        anchorId: clothingId,
        matches: (result.matches || []).filter(
          (m: any) =>
            typeof m.clothingId === "number" &&
            allClothes.some((c) => c.id === m.clothingId),
        ),
        reasoning: result.reasoning || "",
      });
    } catch (err) {
      if (err instanceof z.ZodError)
        return res.status(400).json({ message: err.errors[0].message });
      console.error("Mix & Match error:", err);
      res.status(500).json({ message: "Failed to find matches" });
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

  app.delete("/api/calendar/:date", async (req, res) => {
    await storage.deleteCalendarEntry(req.params.date);
    res.status(204).send();
  });

  // --- AI: Outfit From Photo ---
  app.post(
    "/api/ai/outfit-from-photo",
    upload.single("photo"),
    async (req, res) => {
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
          model: "gpt-4o",
          max_tokens: 200,
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "image_url",
                  image_url: {
                    url: `data:${mimeType};base64,${base64Image}`,
                    detail: "high",
                  },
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

        const rawVision =
          visionResponse.choices[0]?.message?.content?.trim() || "{}";
        const jsonVision = rawVision
          .replace(/^```[a-z]*\n?/i, "")
          .replace(/\n?```$/i, "")
          .trim();
        const detectedItem = JSON.parse(jsonVision);
        if (!detectedItem.category) detectedItem.category = "tops";
        if (!detectedItem.color) detectedItem.color = "unknown";
        if (!detectedItem.description)
          detectedItem.description = "clothing item";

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
          .map(
            (c) =>
              `ID: ${c.id}, Category: ${c.category}, Color: ${c.color || "unknown"}, Style: ${c.style || "unknown"}`,
          )
          .join("\n");

        const styleResponse = await openai.chat.completions.create({
          model: "gpt-4o",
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

        const rawStyle =
          styleResponse.choices[0]?.message?.content || '{"outfits":[]}';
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
    },
  );

  // --- AI: Rate My Outfit ---
  app.post("/api/ai/rate-outfit", upload.single("photo"), async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ message: "No photo uploaded" });
    }

    try {
      const url = `/uploads/${req.file.filename}`;
      const imageBuffer = fs.readFileSync(req.file.path);
      const base64Image = imageBuffer.toString("base64");
      const mimeType = req.file.mimetype || "image/jpeg";

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        max_tokens: 600,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image_url",
                image_url: {
                  url: `data:${mimeType};base64,${base64Image}`,
                  detail: "high",
                },
              },
              {
                type: "text",
                text: `You are a professional fashion stylist. Analyze this outfit photo and respond ONLY with a valid JSON object (no markdown):
{
  "score": integer 1-10 (10 = perfect, 1 = major issues),
  "overallVibe": "2-4 word style label (e.g. Smart Casual, Boho Chic, Athleisure, Classic Elegant)",
  "colorHarmony": "1-2 sentences describing the color combination and whether it works",
  "styleCompatibility": "1-2 sentences on how well the pieces work together stylistically",
  "suggestions": ["specific actionable tip 1", "specific actionable tip 2", "specific actionable tip 3"]
}

Scoring guide:
- 9-10: Exceptional — cohesive, stylish, well-put-together
- 7-8: Good — works well with minor room for improvement
- 5-6: Average — decent but noticeable clashes or missing elements
- 3-4: Needs work — significant style or color issues
- 1-2: Major issues — clashing colors, incompatible styles

Keep suggestions concise, specific and actionable (e.g. "Swap white sneakers for tan loafers" not "Choose better shoes").`,
              },
            ],
          },
        ],
      });

      const raw = response.choices[0]?.message?.content?.trim() || "{}";
      const jsonStr = raw
        .replace(/^```[a-z]*\n?/i, "")
        .replace(/\n?```$/i, "")
        .trim();
      const rating = JSON.parse(jsonStr);

      // Validate and normalize
      const score = Math.min(
        10,
        Math.max(1, Math.round(Number(rating.score) || 5)),
      );
      const suggestions = Array.isArray(rating.suggestions)
        ? rating.suggestions.slice(0, 3).map(String)
        : [
            "Try adding a statement accessory.",
            "Experiment with layering.",
            "Consider your shoe choice.",
          ];

      res.json({
        photoUrl: url,
        score,
        overallVibe: rating.overallVibe || "Casual",
        colorHarmony: rating.colorHarmony || "",
        styleCompatibility: rating.styleCompatibility || "",
        suggestions,
      });
    } catch (err) {
      console.error("Rate Outfit Error:", err);
      res.status(500).json({ message: "Failed to analyze outfit" });
    }
  });

  // --- AI: Virtual Try-On ---
  app.post(
    "/api/ai/virtual-try-on",
    upload.single("userPhoto"),
    async (req, res) => {
      if (!req.file) {
        return res.status(400).json({ message: "No photo uploaded" });
      }

      try {
        // Accept either clothingId (single) or clothingIds (array) for backward compat
        let clothingIds: number[] = [];
        if (req.body.clothingIds) {
          clothingIds = JSON.parse(req.body.clothingIds);
        } else if (req.body.clothingId) {
          clothingIds = [Number(req.body.clothingId)];
        }
        if (!clothingIds.length)
          return res
            .status(400)
            .json({ message: "No clothing items selected" });

        // Fetch all clothing items
        const clothingItems = await Promise.all(
          clothingIds.map((id) => storage.getClothingById(id)),
        );
        const validItems = clothingItems.filter(Boolean) as Awaited<
          ReturnType<typeof storage.getClothingById>
        >[];
        if (!validItems.length)
          return res.status(404).json({ message: "Clothing items not found" });

        // Helper to get base64 for any imageUrl
        const getImageBase64 = async (
          imageUrl: string,
        ): Promise<{ base64: string; mime: string }> => {
          if (imageUrl.startsWith("/uploads/")) {
            const filePath = path.join(
              process.cwd(),
              "uploads",
              path.basename(imageUrl),
            );
            return {
              base64: fs.readFileSync(filePath).toString("base64"),
              mime: "image/jpeg",
            };
          }
          const imgRes = await fetch(imageUrl);
          const buf = Buffer.from(await imgRes.arrayBuffer());
          return {
            base64: buf.toString("base64"),
            mime: imgRes.headers.get("content-type") || "image/jpeg",
          };
        };

        // Read user photo
        const userPhotoBuffer = fs.readFileSync(req.file!.path);
        const userPhotoBase64 = userPhotoBuffer.toString("base64");
        const userPhotoMime = req.file!.mimetype || "image/jpeg";

        // Get all clothing images in parallel
        const clothingImages = await Promise.all(
          validItems.map((item) => getImageBase64(item!.imageUrl)),
        );

        // Step 1: Analyze user photo + all clothing items in one vision call
        const imageContent: any[] = [
          {
            type: "image_url",
            image_url: {
              url: `data:${userPhotoMime};base64,${userPhotoBase64}`,
              detail: "high",
            },
          },
          ...clothingImages.map(({ base64, mime }) => ({
            type: "image_url",
            image_url: { url: `data:${mime};base64,${base64}`, detail: "high" },
          })),
          {
            type: "text",
            text: `You are a fashion AI. Image 1 is a person. Images 2-${validItems.length + 1} are clothing items that will form a complete outfit.
Describe the person and each clothing item, then write a combined outfit description.
Respond ONLY with valid JSON (no markdown):
{
  "personDesc": "physical description: skin tone, hair color & style, body type, face (brief)",
  "items": ["brief description of clothing item 1", "brief description of item 2", ...],
  "outfitDesc": "single flowing description of the complete outfit — all items worn together"
}`,
          },
        ];

        const analysisResponse = await openai.chat.completions.create({
          model: "gpt-4o",
          max_tokens: 400,
          messages: [{ role: "user", content: imageContent }],
        });

        const raw =
          analysisResponse.choices[0]?.message?.content?.trim() || "{}";
        const jsonStr = raw
          .replace(/^```[a-z]*\n?/i, "")
          .replace(/\n?```$/i, "")
          .trim();
        const parsed = JSON.parse(jsonStr);
        const personDesc: string = parsed.personDesc || "a stylish woman";
        const outfitDesc: string =
          parsed.outfitDesc ||
          validItems.map((i) => `${i!.color ?? ""} ${i!.category}`).join(", ");

        // Step 2: Generate full outfit try-on image with DALL-E 3
        const prompt = `A full-body professional fashion photograph of ${personDesc}, wearing ${outfitDesc}. Studio white background, soft editorial lighting, sharp focus, high-fashion editorial photography style. Natural relaxed pose. Show the complete outfit from head to toe.`;

        const imageResponse = await openai.images.generate({
          model: "dall-e-3",
          prompt,
          n: 1,
          size: "1024x1792",
          quality: "standard",
          response_format: "url",
        });

        const imageUrl = imageResponse.data[0]?.url;
        if (!imageUrl) throw new Error("No image returned from generation");

        res.json({ imageUrl, prompt, itemCount: validItems.length });
      } catch (err: any) {
        console.error("Virtual Try-On Error:", err);
        const message = err?.message?.includes("safety")
          ? "The photo could not be processed due to content guidelines."
          : "Failed to generate try-on preview. Please try again.";
        res.status(500).json({ message });
      }
    },
  );

  // --- User Profile ---
  app.get(api.profile.get.path, async (_req, res) => {
    let profile = await storage.getProfile();

    // If profile doesn't exist, create an empty one
    if (!profile) {
      profile = await storage.upsertProfile({
        name: null,
        preferredStyle: null,
        favoriteColors: null,
        topSize: null,
        bottomSize: null,
        dressSize: null,
        shoeSize: null,
      });
    }

    res.json(profile);
  });

  app.put(api.profile.upsert.path, async (req, res) => {
    try {
      const input = api.profile.upsert.input.parse(req.body);

      const profile = await storage.upsertProfile({
        id: 1, // siempre usamos el mismo perfil
        ...input,
      });

      res.json(profile);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error("Profile upsert error:", err);
      res.status(500).json({ message: "Failed to save profile" });
    }
  });
app.get("/api/user/profile", async (_req, res) => {
        try {
          const profile = await storage.getProfile();
          res.json(profile || {});
        } catch (err) {
          res.status(500).json({ message: "Error al cargar perfil" });
        }
      });

      app.patch("/api/user/profile", async (req, res) => {
        try {
          const updatedProfile = await storage.updateProfile(req.body);
          res.json(updatedProfile);
        } catch (err) {
          res.status(500).json({ message: "No se pudo guardar el perfil" });
        }
      });
  
  // Seed database on startup
  seedDatabase().catch(console.error);

  return httpServer;
}
