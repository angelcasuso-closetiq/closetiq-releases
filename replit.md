# ClosetIQ — AI-Powered Wardrobe Manager

A mobile-first web app that helps users manage their wardrobe and create AI-powered outfits.

## Tech Stack
- **Frontend**: React + TypeScript + Wouter (routing) + TanStack Query + Framer Motion
- **Backend**: Express.js + TypeScript
- **Database**: PostgreSQL via Drizzle ORM
- **AI**: OpenAI (via Replit AI Integrations — gpt-4o-mini) for outfit suggestions and shopping advice
- **File Uploads**: Multer, stored in `/uploads` directory (served as static files)
- **Styling**: Tailwind CSS + custom shadcn tokens, DM Sans + Playfair Display fonts

## Features
1. **Digital Wardrobe** — Photo upload + category, color, brand, season, style metadata
2. **Outfit Generator** — Save outfit combinations from existing wardrobe items
3. **AI Outfit Suggestions** — POST /api/ai/suggest-outfit uses GPT to pick a combination from the wardrobe
4. **Shopping Assistant** — POST /api/ai/shopping-assistant warns if user already owns similar items
5. **Mobile-First Design** — Max-width 390px constraint, bottom navigation, polished animations
6. **Multilingual (EN/ES)** — EN|ES pill toggle in every page header; all UI text served from typed JSON-like translation objects; preference persisted to localStorage

## Architecture
- `shared/schema.ts` — Drizzle table definitions (clothes, outfits, outfitClothes)
- `shared/routes.ts` — API contract (Zod schemas, buildUrl helper)
- `server/routes.ts` — Express route handlers
- `server/storage.ts` — DatabaseStorage class + seedDatabase() for initial data
- `server/db.ts` — Drizzle + pg Pool setup
- `client/src/pages/` — wardrobe, add-clothing, outfits, create-outfit, assistant
- `client/src/components/` — layout (with bottom nav + language toggle), clothing-card, ui-elements
- `client/src/hooks/` — use-clothes, use-outfits, use-ai, use-upload
- `client/src/i18n/` — translations.ts (EN + ES strings), LanguageContext.tsx (React context + useT hook)

## API Endpoints
- `GET /api/clothes` — list all wardrobe items
- `POST /api/clothes` — add clothing item (requires imageUrl)
- `DELETE /api/clothes/:id` — remove clothing item
- `GET /api/outfits` — list outfits with clothes embedded
- `POST /api/outfits` — create outfit (clothingIds array required)
- `DELETE /api/outfits/:id` — remove outfit
- `POST /api/upload` — upload image file (multipart/form-data, field: "image"), returns { url }
- `POST /api/ai/suggest-outfit` — AI picks an outfit from the wardrobe
- `POST /api/ai/shopping-assistant` — AI advises whether to buy a similar item

## Running
- Workflow: `npm run dev` (starts Express + Vite on port 5000)
- DB push: `npm run db:push`
