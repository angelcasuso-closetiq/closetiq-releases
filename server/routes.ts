import { CloudinaryStorage } from "multer-storage-cloudinary";
import cloudinary from "./cloudinary";
import multer from "multer";
import path from "path";
import express from "express";
import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import OpenAI from "openai";
import { getAuth } from "@clerk/express";

async function getUserPlan(userId: string) {
  const profile = await storage.getProfileByUser(userId);
  if (!profile) {
    await storage.upsertProfile({
      userId,
      plan: "trial",
      trialEndsAt: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
    });
    return { plan: "trial", isActive: true };
  }
  if (profile.plan === "premium") return { plan: "premium", isActive: true };
  if (profile.plan === "trial") {
    if (!profile.trialEndsAt) {
      const trialEndsAt = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000);
      await storage.upsertProfile({ userId: profile.userId!, trialEndsAt });
      return { plan: "trial", isActive: true };
    }
    const trialEndsAt = new Date(profile.trialEndsAt);
    if (trialEndsAt > new Date()) return { plan: "trial", isActive: true };
    return { plan: "free", isActive: false };
  }
  return { plan: "free", isActive: false };
}

async function checkClothesLimit(userId: string): Promise<boolean> {
  const { plan, isActive } = await getUserPlan(userId);
  if (plan === "premium" || (plan === "trial" && isActive)) return true;
  const clothes = await storage.getClothesByUser(userId);
  return clothes.length < 10;
}

async function checkOutfitsLimit(userId: string): Promise<boolean> {
  const { plan, isActive } = await getUserPlan(userId);
  if (plan === "premium" || (plan === "trial" && isActive)) return true;
  const outfits = await storage.getOutfitsByUser(userId);
  return outfits.length < 2;
}

async function requirePremiumOrTrial(userId: string): Promise<boolean> {
  const { plan, isActive } = await getUserPlan(userId);
  return plan === "premium" || (plan === "trial" && isActive);
}

function getUserId(req: any): string {
  // x-user-id primero
  const userId = req.headers["x-user-id"];
  if (userId && typeof userId === "string") return userId;

  // JWT manual como segundo fallback
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];
      const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      const padded = base64 + "==".slice((2 - (base64.length % 4)) % 4);
      const payload = JSON.parse(Buffer.from(padded, "base64").toString());
      if (payload.sub) return payload.sub;
    }
  } catch (e) {}

  throw new Error("Unauthorized");
}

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
  app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

  // --- Clothes ---
  app.get(api.clothes.list.path, async (req, res) => {
    try {
      const userId = getUserId(req);
      const clothes = await storage.getClothesByUser(userId);
      res.json(clothes);
    } catch {
      res.status(401).json({ message: "Unauthorized" });
    }
  });

  app.post(api.clothes.create.path, async (req, res) => {
    try {
      const userId = getUserId(req);
      const canAdd = await checkClothesLimit(userId);
      if (!canAdd) return res.status(403).json({ message: "LIMIT_REACHED", type: "clothes" });
      const input = api.clothes.create.input.parse(req.body);
      const clothing = await storage.createClothing({ ...input, userId });
      res.status(201).json(clothing);
    } catch (err) {
      res.status(400).json({ message: "Error creating clothing" });
    }
  });

  app.delete(api.clothes.delete.path, async (req, res) => {
    const id = parseInt(req.params.id);
    await storage.deleteClothing(id);
    res.status(204).send();
  });

  // --- Outfits ---
  app.get(api.outfits.list.path, async (req, res) => {
    console.log(
      "=== GET OUTFITS HEADERS:",
      JSON.stringify(req.headers["x-user-id"]),
    );
    try {
      const userId = getUserId(req);
      const outfits = await storage.getOutfitsByUser(userId);
      res.json(outfits);
    } catch (err) {
      console.log("=== GET OUTFITS ERROR:", err);
      res.status(401).json({ message: "Unauthorized" });
    }
  });

  app.post(api.outfits.create.path, async (req, res) => {
    try {
      const userId = getUserId(req);
      const canAdd = await checkOutfitsLimit(userId);
      if (!canAdd) return res.status(403).json({ message: "LIMIT_REACHED", type: "outfits" });
      const input = api.outfits.create.input.parse(req.body);
      const { clothingIds, ...outfitData } = input;
      const outfit = await storage.createOutfit(
        { ...outfitData, userId } as any,
        clothingIds,
      );
      res.status(201).json(outfit);
    } catch {
      res.status(401).json({ message: "Unauthorized" });
    }
  });

  app.put('/api/outfits/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { name } = req.body;
      const [updated] = await (await import('./db')).db
        .update((await import('../shared/schema')).outfits)
        .set({ name })
        .where((await import('drizzle-orm')).eq((await import('../shared/schema')).outfits.id, id))
        .returning();
      res.json(updated);
    } catch (err) {
      res.status(500).json({ message: 'Error updating outfit' });
    }
  });

  app.delete('/api/outfits/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteOutfit(id);
      res.status(204).send();
    } catch (err) {
      res.status(500).json({ message: 'Error deleting outfit' });
    }
  });

  // --- Image Upload ---
  app.post(
    api.uploads.uploadImage.path,
    upload.single("image"),
    async (req, res) => {
      if (!req.file) return res.status(400).json({ message: "No file" });

      const cloudinaryUrl = (req.file as any).path;

      try {
        const aiResponse = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "image_url",
                  image_url: { url: cloudinaryUrl },
                },
                {
                  type: "text",
                  text: `Analyze this clothing item and respond ONLY with a JSON object with these exact keys:
{
  "detectedType": "short description of the item (e.g. white lace blouse)",
  "detectedCategory": one of: "polos"|"blusas"|"casacas"|"abrigos"|"pantalones"|"shorts"|"faldas"|"vestidos"|"deportivo"|"lenceria"|"zapatos"|"accesorios"
  "detectedColor": "main color in English (e.g. white, navy blue, black)",
  "detectedStyle": one of: "casual"|"formal"|"sport"|"evening"|"work"|"party",
  "detectedSeason": one of: "all"|"spring"|"summer"|"fall"|"winter",
  "detectedPattern": one of: "solid"|"stripes"|"floral"|"denim"|"plaid"|"checkered"|"graphic"|"animal"
}
Respond with JSON only, no markdown, no explanation.`,
                },
              ],
            },
          ],
          max_tokens: 200,
        });

        const raw = aiResponse.choices[0].message.content ?? "{}";
        const clean = raw.replace(/```json|```/g, "").trim();
        const detected = JSON.parse(clean);

        res.json({ url: cloudinaryUrl, ...detected });
      } catch (err) {
        // Si la IA falla, devuelve la URL igual
        res.json({ url: cloudinaryUrl });
      }
    },
  );

  // --- Weather helper ---
  async function fetchWeather(lat: number, lon: number) {
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&timezone=auto`;
      const response = await fetch(url);
      const data = await response.json();
      return {
        tempC: Math.round(data.current.temperature_2m),
        condition: "Clear",
        emoji: "☀️",
      };
    } catch {
      return null;
    }
  }

  app.get("/api/weather", async (req, res) => {
    const lat = parseFloat(req.query.lat as string);
    const lon = parseFloat(req.query.lon as string);
    const weather = await fetchWeather(lat, lon);
    res.json(weather);
  });

  // --- AI: Suggest Outfits ---
  app.get("/api/ai/suggest-outfits", async (req, res) => {
    try { const uid = getUserId(req); if (!await requirePremiumOrTrial(uid)) return res.status(403).json({ message: "PREMIUM_REQUIRED" }); } catch {}
    try {
      const clothes = await storage.getClothes();
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: "Suggest 3 outfits from these: " + JSON.stringify(clothes),
          },
        ],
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
    try { const uid = getUserId(req); if (!await requirePremiumOrTrial(uid)) return res.status(403).json({ message: "PREMIUM_REQUIRED" }); } catch {}
    try {
      const { clothingId } = req.body;
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [{ role: "user", content: `Match item ${clothingId}` }],
        response_format: { type: "json_object" },
      });
      res.json(JSON.parse(response.choices[0].message.content || "{}"));
    } catch (err) {
      res.status(500).json({ message: "Error" });
    }
  });

  // --- Update Clothing ---
  app.put("/api/clothes/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      console.log("PUT clothes id:", id, "body:", JSON.stringify(req.body));
      const updated = await storage.updateClothing(id, req.body);
      res.json(updated);
    } catch (err) {
      console.error("PUT clothes error:", err);
      res.status(500).json({ message: "Error updating clothing" });
    }
  });

  // --- Calendar ---
  app.get("/api/calendar", async (req, res) => {
    try {
      const userId = getUserId(req);
      const entries = await storage.getCalendarEntriesByUser(userId);
      res.json(entries);
    } catch {
      res.status(401).json({ message: "Unauthorized" });
    }
  });

  app.post("/api/calendar", async (req, res) => {
    try {
      const userId = getUserId(req);
      const entry = await storage.upsertCalendarEntry({ ...req.body, userId });
      res.json(entry);
    } catch {
      res.status(401).json({ message: "Unauthorized" });
    }
  });

  // --- Profile ---
  app.get("/api/profile", async (req, res) => {
    console.log("GET PROFILE userId:", req.headers["x-user-id"]);
    try {
      const userId = getUserId(req);
      const profile = await storage.getProfileByUser(userId);
      res.json(profile || {});
    } catch (err) {
      res.status(401).json({ message: "Unauthorized" });
    }
  });

  app.post("/api/profile", async (req, res) => {
    console.log("POST PROFILE userId:", req.headers["x-user-id"]);
    try {
      console.log("BODY:", req.body);
      console.log("IMAGE URL RECEIVED:", req.body.profileImageUrl);

      const userId = getUserId(req);
      const updated = await storage.upsertProfile({
        userId,
        name: req.body.name ?? null,
        preferredStyle: req.body.preferredStyle ?? null,
        favoriteColors: req.body.favoriteColors ?? null,
        topSize: req.body.topSize ?? null,
        bottomSize: req.body.bottomSize ?? null,
        dressSize: req.body.dressSize ?? null,
        shoeSize: req.body.shoeSize ?? null,
        profileImageUrl: req.body.profileImageUrl ?? null, // ✅ ESTA ES LA CLAVE
      });

      res.json(updated);
    } catch (err) {
      console.error("PROFILE ERROR:", err);

      // 🔥 ESTA LÍNEA FALTABA
      res.status(500).json({
        message: "Error guardando perfil",
        error: String(err),
      });
    }
  });
  // --- Recreate Look ---
  app.post(
    "/api/ai/recreate-look",
    upload.single("photo"),
    async (req, res) => {
      if (!req.file) return res.status(400).json({ message: "No photo" });

      const cloudinaryUrl = (req.file as any).path;
      const clothes = await storage.getClothes();

      const wardrobeDesc = clothes
        .map(
          (c) =>
            `ID:${c.id} | ${c.detectedType || c.category} | Color: ${c.color || "?"} | Estilo: ${c.style || "?"} | Patrón: ${c.pattern || "?"}`,
        )
        .join("\n");

      try {
        const aiResponse = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "image_url",
                  image_url: { url: cloudinaryUrl },
                },
                {
                  type: "text",
                  text: `Eres un estilista experto. Analiza el outfit de esta imagen y encuentra las mejores combinaciones usando el armario de la usuaria.

ARMARIO DISPONIBLE:
${wardrobeDesc}

Responde SOLO con este JSON:
{
  "outfitDescription": "descripción del outfit de la imagen en español",
  "outfitStyle": "estilo del outfit (casual/formal/sport/evening/party)",
  "matches": [
    {
      "clothingIds": [1, 2, 3],
      "matchScore": 85,
      "reasoning": "Por qué esta combinación recrea el look",
      "missingPieces": ["prenda que falta 1", "prenda que falta 2"]
    }
  ],
  "shoppingRecommendations": [
    {
      "item": "nombre de la prenda que falta",
      "description": "descripción detallada",
      "searchQuery": "términos para buscar en Google/Zara/H&M"
    }
  ]
}
Responde con JSON solamente, sin markdown.`,
                },
              ],
            },
          ],
          max_tokens: 1000,
        });

        const raw = aiResponse.choices[0].message.content ?? "{}";
        const clean = raw.replace(/```json|```/g, "").trim();
        const result = JSON.parse(clean);
        res.json({ photoUrl: cloudinaryUrl, clothes, ...result });
      } catch (err) {
        console.error("Recreate look error:", err);
        res.status(500).json({ message: "Error analyzing look" });
      }
    },
  );

  // --- Plan ---
  app.get('/api/plan', async (req, res) => {
    try {
      const userId = getUserId(req);
      console.log('PLAN userId:', userId);
      const dbProfile = await storage.getProfileByUser(userId);
      console.log('PLAN profile found:', JSON.stringify(dbProfile));
      const { plan, isActive } = await getUserPlan(userId);
      const profile = await storage.getProfileByUser(userId);
      res.json({
        plan,
        isActive,
        trialEndsAt: profile?.trialEndsAt || null,
      });
    } catch {
      res.status(401).json({ message: 'Unauthorized' });
    }
  });



  // --- Mercado Pago Checkout ---
  app.post('/api/subscribe', async (req, res) => {
    try {
      const userId = getUserId(req);
      const email = req.body.email || 'cliente@closetiq.online';
      const plan = req.body.plan || 'monthly';
      const isTest = process.env.NODE_ENV !== 'production';
      const accessToken = isTest
        ? process.env.MP_ACCESS_TOKEN_TEST
        : process.env.MP_ACCESS_TOKEN_PROD;

      const price = plan === 'annual' ? 59.90 : 6.99;
      const frequency = plan === 'annual' ? 12 : 1;
      const planName = plan === 'annual' ? 'ClosetIQ Pro Anual' : 'ClosetIQ Pro Mensual';

      const planRes = await fetch('https://api.mercadopago.com/preapproval_plan', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + accessToken, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason: planName,
          auto_recurring: { frequency, frequency_type: 'months', transaction_amount: price, currency_id: 'PEN' },
          back_url: 'https://closetiq.online/plans?success=true',
        }),
      });
      const planData = await planRes.json();
      if (!planData.id) {
        console.error('MP plan error:', JSON.stringify(planData));
        return res.status(500).json({ message: 'Error creando plan' });
      }

      const subRes = await fetch('https://api.mercadopago.com/preapproval', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + accessToken, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          preapproval_plan_id: planData.id,
          reason: planName,
          payer_email: email,
          external_reference: userId,
          back_url: 'https://closetiq.online/plans?success=true',
          auto_recurring: { frequency, frequency_type: 'months', transaction_amount: price, currency_id: 'PEN' },
        }),
      });
      const subData = await subRes.json();
      const checkoutUrl = subData.init_point || subData.sandbox_init_point;
      if (!checkoutUrl) {
        console.error('MP subscription error:', JSON.stringify(subData));
        return res.status(500).json({ message: 'Error creando suscripcion' });
      }
      res.json({ url: checkoutUrl });
    } catch (err) {
      console.error('Subscribe error:', err);
      res.status(500).json({ message: 'Error' });
    }
  });

  // --- Mercado Pago Webhook ---
  app.post('/api/webhooks/mercadopago', express.json(), async (req, res) => {
    try {
      const { type, data } = req.body;
      if (type !== 'subscription_preapproval') return res.status(200).json({ ok: true });

      const accessToken = process.env.MP_ACCESS_TOKEN_PROD || process.env.MP_ACCESS_TOKEN_TEST;
      const subRes = await fetch('https://api.mercadopago.com/preapproval/' + data.id, {
        headers: { 'Authorization': 'Bearer ' + accessToken },
      });
      const sub = await subRes.json();
      const userId = sub.external_reference;
      const status = sub.status;

      if (!userId) return res.status(200).json({ ok: true });

      if (status === 'authorized') {
        await storage.upsertProfile({ userId, plan: 'premium', trialEndsAt: null });
        console.log('Usuario升级 a premium:', userId);
      } else if (status === 'cancelled' || status === 'paused') {
        await storage.upsertProfile({ userId, plan: 'free', trialEndsAt: null });
        console.log('Usuario bajado a free:', userId);
      }

      res.status(200).json({ ok: true });
    } catch (err) {
      console.error('MP Webhook error:', err);
      res.status(500).json({ message: 'Error' });
    }
  });

  // --- Admin stats ---
  app.get('/api/admin/stats', async (req, res) => {
    try {
      const userId = getUserId(req);
      const ADMIN_IDS = ['user_3EF4vwxLSEiT5V8TCWA4D9xyHgm'];
      if (!ADMIN_IDS.includes(userId)) {
        return res.status(403).json({ message: 'No autorizado' });
      }
      const { getAdminStats } = await import("./storage");
      const stats = await getAdminStats();
      res.json(stats);
    } catch (err) {
      console.error('Admin stats error:', err);
      res.status(500).json({ message: 'Error' });
    }
  });

  // --- Admin cleanup ---
  app.post('/api/admin/cleanup', async (req, res) => {
    try {
      const userId = getUserId(req);
      const ADMIN_IDS = ['user_3EF4vwxLSEiT5V8TCWA4D9xyHgm'];
      if (!ADMIN_IDS.includes(userId)) return res.status(403).json({ message: 'No autorizado' });
      const { Pool } = await import('pg');
      const pool = new Pool({ connectionString: process.env.DATABASE_URL });
      const result = await pool.query("DELETE FROM user_profile WHERE user_id IS NULL OR user_id IN ('user_test_123', 'test123', 'cleanup')");
      await pool.end();
      res.json({ deleted: result.rowCount });
    } catch (err) {
      res.status(500).json({ message: 'Error' });
    }
  });

  // --- Admin delete user ---
  app.post('/api/admin/delete-user', async (req, res) => {
    try {
      const userId = getUserId(req);
      const ADMIN_IDS = ['user_3EF4vwxLSEiT5V8TCWA4D9xyHgm'];
      if (!ADMIN_IDS.includes(userId)) return res.status(403).json({ message: 'No autorizado' });
      const { targetUserId } = req.body;
      const { Pool } = await import('pg');
      const pool = new Pool({ connectionString: process.env.DATABASE_URL });
      const result = await pool.query('DELETE FROM user_profile WHERE user_id = $1', [targetUserId]);
      await pool.end();
      res.json({ deleted: result.rowCount });
    } catch (err) {
      res.status(500).json({ message: 'Error' });
    }
  });

  // --- Admin change plan ---
  app.post('/api/admin/change-plan', async (req, res) => {
    try {
      const userId = getUserId(req);
      const ADMIN_IDS = ['user_3EF4vwxLSEiT5V8TCWA4D9xyHgm'];
      if (!ADMIN_IDS.includes(userId)) return res.status(403).json({ message: 'No autorizado' });
      const { targetUserId, plan } = req.body;
      const { Pool } = await import('pg');
      const pool = new Pool({ connectionString: process.env.DATABASE_URL });
      const trialEndsAt = plan === 'trial' 
        ? new Date(Date.now() + 15 * 24 * 60 * 60 * 1000) 
        : null;
      await pool.query(
        'UPDATE user_profile SET plan = $1, trial_ends_at = $2 WHERE user_id = $3',
        [plan, trialEndsAt, targetUserId]
      );
      await pool.end();
      res.json({ ok: true, plan, targetUserId });
    } catch (err) {
      res.status(500).json({ message: 'Error' });
    }
  });

  // --- Admin cleanup outfits ---
  app.post('/api/admin/cleanup-outfits', async (req, res) => {
    try {
      const userId = getUserId(req);
      const ADMIN_IDS = ['user_3EF4vwxLSEiT5V8TCWA4D9xyHgm'];
      if (!ADMIN_IDS.includes(userId)) return res.status(403).json({ message: 'No autorizado' });
      const { Pool } = await import('pg');
      const pool = new Pool({ connectionString: process.env.DATABASE_URL });
      const result = await pool.query("DELETE FROM outfits WHERE user_id IS NULL OR user_id = ''");
      await pool.end();
      res.json({ deleted: result.rowCount });
    } catch (err) {
      res.status(500).json({ message: 'Error' });
    }
  });

  // --- Admin temporal ---
  app.post('/api/admin/reset-trial', async (req, res) => {
    try {
      const { userId } = req.body;
      const trialEndsAt = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000);
      await storage.upsertProfile({ userId, plan: "trial", trialEndsAt });
      res.json({ ok: true, trialEndsAt });
    } catch (err) {
      res.status(500).json({ message: "Error" });
    }
  });

  // --- Inspiration Photos ---
  app.get('/api/inspiration', async (req, res) => {
    try {
      const userId = getUserId(req);
      const { getInspirationByUser } = await import('./storage');
      const photos = await getInspirationByUser(userId);
      res.json(photos);
    } catch { res.status(401).json({ message: 'Unauthorized' }); }
  });

  app.post('/api/inspiration', upload.single('image'), async (req, res) => {
    try {
      const userId = getUserId(req);
      const { addInspirationPhoto } = await import('./storage');
      const imageUrl = (req.file as any).path;
      const title = req.body.title || null;
      const photo = await addInspirationPhoto(userId, imageUrl, title);
      res.status(201).json(photo);
    } catch (err) { res.status(500).json({ message: 'Error' }); }
  });

  app.delete('/api/inspiration/:id', async (req, res) => {
    try {
      const { deleteInspirationPhoto } = await import('./storage');
      await deleteInspirationPhoto(parseInt(req.params.id));
      res.status(204).send();
    } catch { res.status(500).json({ message: 'Error' }); }
  });

  // --- Profile Image Upload ---
  app.post("/api/upload", upload.single("image"), async (req, res) => {
    if (!req.file) return res.status(400).json({ message: "No file" });
    const url = (req.file as any).path;
    res.json({ url });
  });

  return httpServer;
}
// Mon May 25 04:28:05 AM UTC 2026
