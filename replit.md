# ClosetIQ — AI-Powered Wardrobe Manager

A mobile-first web app that helps users manage their wardrobe and create AI-powered outfits.

## Tech Stack
- **Frontend**: React + TypeScript + Wouter (routing) + TanStack Query + Framer Motion
- **Backend**: Express.js + TypeScript
- **Database**: PostgreSQL via Drizzle ORM
- **AI**: OpenAI (via Replit AI Integrations — gpt-4o-mini) for outfit suggestions, vision analysis, and shopping advice
- **Weather**: Open-Meteo free API (no key needed) for live temperature + condition
- **File Uploads**: Multer, stored in `/uploads` directory (served as static files)
- **Styling**: Tailwind CSS + custom shadcn tokens, DM Sans + Playfair Display fonts

## Features
1. **Digital Wardrobe** — Photo upload + AI vision auto-detects category, color, style, season; category filter chips + search
2. **AI Outfit Suggestions** — Weather-aware, color-theory-driven, wear-history-avoiding outfit generator; server validates top+bottom+shoes rule; auto-adds shoes if missing; returns harmonyType badge
3. **Outfit From Photo** — Upload any clothing photo, AI identifies it and suggests wardrobe pairings
4. **Shopping Assistant** — Warns if user already owns similar items before buying
5. **Outfit Calendar** — Log outfits to dates; Repeat Radar shows recently worn looks
6. **User Profile** — Name, preferred style (casual/elegant/sporty/minimal), favorite colors, clothing size; AI reads profile to personalize outfit recommendations
7. **Rate My Outfit** — Upload outfit photo; AI scores 1–10 with color harmony, style compatibility, and improvement tips; share card generation
8. **Mix & Match** — Select any wardrobe item; AI finds best category-based pairings and explains why
9. **Virtual Try-On** — Upload personal photo + select clothing item; AI generates a DALL-E 3 fashion preview showing the user wearing the item
10. **Pattern Detection** — AI vision auto-detects fabric pattern (solid, stripes, floral, denim, plaid, checkered, graphic, animal) on upload
11. **Mobile-First Design** — Max-width 390px constraint, 5-tab bottom navigation, horizontally scrollable AI Stylist tab bar, polished animations
12. **Multilingual (EN/ES/FR/PT/IT)** — Animated dropdown language selector; all UI text from typed translation objects; preference persisted to localStorage

## Architecture
- `shared/schema.ts` — Drizzle table definitions (clothes, outfits, outfitClothes, calendarEntries, userProfile)
- `shared/routes.ts` — API contract (Zod schemas, buildUrl helper)
- `server/routes.ts` — Express route handlers; category normalizer (shirt→tops, pants→bottoms, jacket→outerwear)
- `server/storage.ts` — DatabaseStorage class + seedDatabase() for initial data
- `server/db.ts` — Drizzle + pg Pool setup
- `client/src/pages/` — wardrobe, add-clothing, outfits, create-outfit, assistant, calendar, profile
- `client/src/components/` — layout (5-tab bottom nav + language dropdown), ui-elements (custom Button/Input/Select/Label)
- `client/src/hooks/` — use-clothes, use-outfits, use-ai, use-upload, use-profile
- `client/src/i18n/` — translations.ts (EN/ES/FR/PT/IT strings), LanguageContext.tsx (React context + useT hook)

## API Endpoints
- `GET /api/clothes` — list wardrobe items
- `POST /api/clothes` — add clothing (requires imageUrl)
- `DELETE /api/clothes/:id` — remove clothing
- `GET /api/outfits` — list outfits with clothes embedded
- `POST /api/outfits` — create outfit (clothingIds array required)
- `DELETE /api/outfits/:id` — remove outfit
- `POST /api/upload` — upload image file (multipart/form-data), returns url + AI-detected fields
- `GET /api/weather?lat=X&lon=Y` — fetch live weather via Open-Meteo
- `POST /api/ai/suggest-outfit` — AI picks 3 outfits; uses weather + profile + wear history + color theory
- `POST /api/ai/outfit-from-photo` — two-step: AI identifies item from photo, then suggests wardrobe pairings
- `POST /api/ai/shopping-assistant` — AI advises whether to buy a similar item
- `GET /api/profile` — get user profile (singleton)
- `PUT /api/profile` — create/update user profile
- `GET /api/calendar` — list calendar entries
- `POST /api/calendar` — upsert calendar entry
- `DELETE /api/calendar/:date` — remove calendar entry
- `POST /api/ai/rate-outfit` — AI rates an outfit photo (score 1-10, color harmony, style tips)
- `POST /api/ai/mix-match` — AI finds best wardrobe pairings for a selected anchor item
- `POST /api/ai/virtual-try-on` — two-step: GPT-4o-mini analyzes user photo + clothing item, then DALL-E 3 generates a try-on preview image

## Key Design Decisions
- Category normalization: `normalizeCategory()` in routes.ts maps legacy/raw names (shirt, pants, jacket) to standard ones (tops, bottoms, outerwear) — wardrobe works regardless of how items were added
- Profile is a singleton (one row, always upserted) — no auth needed
- Outfit validation: server-side checks ensure every outfit has top/dress + bottom + shoes before returning to client
- AI personalization: profile's preferred style and favorite colors are injected into the system prompt
- Custom `ui-elements.tsx` provides Button/Input/Select/Label — DO NOT replace with shadcn equivalents

## Running
- Workflow: `npm run dev` (starts Express + Vite on port 5000)
- DB push: `npm run db:push`
