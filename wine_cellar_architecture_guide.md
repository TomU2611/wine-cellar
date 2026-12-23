# Wine Cellar — System Architecture & Technical Reference

> **Purpose of this document:** This file serves as a complete architectural and operational blueprint for AI coding assistants (Gemini CLI, Gemini Code Assist, Cursor, etc.) and human developers working on the **Wine Cellar** repository. Verified against the live repository snapshot.

## 1. Product Overview & Constraints

**Wine Cellar** is a mobile-first Progressive Web App (PWA) designed for a single user to manage a personal wine inventory (typically **10–60 bottles**) and query an AI sommelier for context-aware meal pairings.

### Core Design Constraints

* **Target Form Factor:** Mobile portrait viewport (`min-h-dvh`), installable to iOS Safari / Android Chrome home screens via `src/app/manifest.ts` and Apple Web App metadata in `src/app/layout.tsx`.
* **Single-Tenant Lock:** Built strictly for one owner (`ALLOWED_USER_EMAIL`). Multi-tenant onboarding, billing, and social sharing are intentionally omitted.
* **Language Policy:** All UI copy, generated tasting profiles, winery histories, and sommelier recommendations are strictly **English**, even when ingesting Hebrew labels or Israeli online store descriptions (e.g., Bakbookim listings priced in NIS `₪`).
* **Zero-Cost Hosting Footprint:** Engineered to run 100% within the free tiers of **Vercel**, **Supabase**, **Google AI Studio**, and **cron-job.org**.

## 2. Verified Tech Stack (`package.json`)

| Layer | Technology & Version | Role |
| :--- | :--- | :--- |
| **Framework** | `next@16.5.3` (App Router, Turbopack), `react@19.3.1`, `typescript@^5` | Full-stack React UI + Backend-for-Frontend (BFF) API routes |
| **Styling** | `tailwindcss@4.3.3` (`@tailwindcss/turbopack`), `lucide-react@^1.94.0` | Dark-mode-first mobile UI (`stone-950` / `rose-600` palette) |
| **Auth** | `@supabase/ssr@^0.12.7`, `@supabase/supabase-js@^2.120.1` | Google OAuth 2.0 PKCE flow with HTTP-only session cookies |
| **Database** | Supabase PostgreSQL | Relational storage (`wines`, `tasting_logs`) + Row-Level Security (RLS) |
| **Object Storage** | Supabase Storage (`bottle-photos` public bucket) | S3-compatible bucket storing client-compressed JPEG bottle thumbnails |
| **AI / Vision / Search** | `@google/genai@^3.12.0` (`gemini-3.8-flash`) | Multimodal label OCR, store-text parsing, Google Search Vivino grounding, and structured sommelier pairing |
| **CI/CD & Hosting** | GitHub (`master` branch) -> Vercel | Automatic builds and serverless function deployment on `git push` |
| **Keep-Alive** | `cron-job.org` -> `/api/health` | External HTTP ping every 5 days to prevent Supabase's 7-day free-tier auto-pause |

## 3. Repository Structure

```text
wine-cellar/
├── .vscode/
│   ├── extensions.json             # Recommended VS Code extensions (Tailwind, ESLint, Prettier, Gemini Code Assist)
│   └── settings.json               # Format-on-save & Tailwind class regex
├── public/
│   └── icon.svg                    # Vector PWA app icon
├── supabase/
│   └── schema.sql                  # Full Postgres DDL, triggers, RLS policies, and storage bucket setup
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── health/route.ts     # Cron keep-alive endpoint (uses SUPABASE_SERVICE_ROLE_KEY)
│   │   │   ├── scan/route.ts       # Multimodal label/text ingestion + Google Search Vivino lookup
│   │   │   └── sommelier/route.ts  # Full-cellar pairing engine (NOTE: currently spelled `somelier` in repo)
│   │   ├── auth/
│   │   │   └── callback/route.ts   # OAuth PKCE code-for-session exchange
│   │   ├── login/
│   │   │   └── page.tsx            # Google OAuth login screen
│   │   ├── globals.css             # Tailwind v4 `@import "tailwindcss";` & theme tokens
│   │   ├── layout.tsx              # Root layout, forced `dark` class, iOS PWA meta tags
│   │   ├── manifest.ts             # Dynamic Web App Manifest
│   │   └── page.tsx                # Server Component entry: verifies user & fetches initial cellar
│   ├── components/
│   │   ├── AddWineModal.tsx        # Camera / Gallery / Paste-Text ingestion modal & editable review form
│   │   ├── CellarDashboard.tsx     # Main client state: search, style filter pills, stock updates, drawers
│   │   ├── SommelierDrawer.tsx     # Conversational pairing drawer with quick prompts & "-1 Stock" action
│   │   └── WineCard.tsx            # Expandable bottle card with discount badge & quantity stepper
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts           # Browser Supabase client (`createBrowserClient`)
│   │   │   └── server.ts           # Server Component / Route Handler client (`createServerClient` + `cookies()`)
│   │   └── image-compress.ts       # HTML5 Canvas client-side downsampler (max 1024px, JPEG 0.82 quality)
│   ├── types/
│   │   └── wine.ts                 # Shared TypeScript interfaces (`Wine`, `ScanResult`, `SommelierResponse`)
│   └── middleware.ts               # Edge/Server request guard enforcing Google session & ALLOWED_USER_EMAIL
├── AGENTS.md                       # Auto-generated Next.js 16 agent rules
├── ARCHITECTURE.md                 # This file
├── GEMINI.md                       # Concise rulebook loaded by Gemini CLI / Code Assist
├── next.config.ts                  # Sets `images: { unoptimized: true }` to bypass Vercel image quotas
├── package.json
└── tsconfig.json                   # Maps `@/*` -> `./src/*`
```

## 4. End-to-End Data Flows

### A. Authentication & Single-User Authorization Flow

1. Unauthenticated requests hit `src/middleware.ts`, which refreshes the Supabase session via `@supabase/ssr` (`supabase.auth.getUser()`).
2. Any path other than `/login`, `/auth/callback`, `/api/health`, or `/manifest.webmanifest` requires:
   * A valid Supabase `user.email`.
   * Exact case-insensitive match against `process.env.ALLOWED_USER_EMAIL`.
3. Clicking **Continue with Google** on `/login` initiates `supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: "${window.location.origin}/auth/callback" } })` -> Google Consent Screen -> Supabase `/auth/v1/callback` -> Next.js `/auth/callback` (`exchangeCodeForSession`) -> redirects to `/`.
4. **Defense in Depth:** Even if middleware were bypassed, every query on `public.wines` and `public.tasting_logs` is protected by Postgres RLS policies (`auth.uid() = user_id`), and Storage uploads are scoped to `${userId}/${uuid}.jpg`.

### B. Bottle Ingestion Flow (`AddWineModal` -> `/api/scan` -> Supabase)

1. **Input Modes (`src/components/AddWineModal.tsx`):**
   * **Take Photo** (`<input accept="image/*" capture="environment">`) or **Choose Gallery** (`<input accept="image/*">`).
   * **Paste Store Text** (raw Hebrew or English e-commerce product blurb).
2. **Client-Side Image Compression (`src/lib/image-compress.ts`):**
   * Uses `createImageBitmap` + `<canvas>` to resize the longest edge to `1024px` and encode as `image/jpeg` at `0.82` quality (~120–180 KB).
   * Produces both a `base64` string (for Gemini Vision) and a `Blob` (for Supabase Storage).
3. **AI Extraction (`POST /api/scan` in `src/app/api/scan/route.ts`):**
   * Sends the image `inlineData` and/or `rawText` to `gemini-3.8-flash` (`temperature: 0.2`) with `tools: [{ googleSearch: {} }]` enabled.
   * Instructs Gemini to parse winery, cuvée, vintage, style, region, country, grapes, ABV, NIS prices (`price_paid_nis` vs `retail_price_nis`), aroma, palate, serving cues, winery background, and look up the real **Vivino community rating** via Google Search (returning `null` rather than hallucinating if unavailable).
   * *Implementation Note:* Because Gemini API does not allow combining `responseMimeType: "application/json"` with `googleSearch` grounding in the same request, `/api/scan` enforces JSON via prompt instructions and strips markdown fences safely via `extractJsonObject()`.
4. **User Review & Persistence:**
   * Results populate the editable form in `AddWineModal.tsx` so the user can adjust price paid, quantity, or any field before saving.
   * On submit, the compressed JPEG is uploaded directly from the client to `bottle-photos/${userId}/${crypto.randomUUID()}.jpg` and the row is inserted into `public.wines`.

### C. Sommelier Pairing Flow (`SommelierDrawer` -> `/api/sommelier`)

1. **Why No Vector DB / RAG:** With a maximum cellar size of ~60 bottles, serializing all active bottles (`WHERE quantity > 0`) into compact JSON consumes only ~8k–12k tokens. Passing the entire active shelf directly into Gemini's context window (`temperature: 0.3`) yields deterministic recall, zero embedding infrastructure, and flexible reasoning over soft constraints (e.g., *"around 50 ₪"* can surface a 52 ₪ bottle if VFM is exceptional).
2. **Structured Output Contract:**
   * `/api/sommelier` uses `responseMimeType: "application/json"` with a strict `Type.OBJECT` `responseSchema` returning:
     * `headline`: One-line summary.
     * `picks[]`: 1–2 recommended bottles mapped by exact `wine_id`, `rank`, `match_badge`, food-chemistry `reasoning`, and `serving_cue` (chilling/decanting instructions).
     * `skips[]`: 1–2 bottles in stock that would clash with the dish/weather and why.
     * `fallback_advice`: Optional guidance when stock is limited.
3. **One-Tap Consumption:** Tapping **Open This Bottle (-1 Stock)** inside `SommelierDrawer` calls `CellarDashboard.handleQuantityChange(bottle, -1)`, decrementing `wines.quantity` by 1 and inserting an audit entry into `public.tasting_logs`.

## 5. Database Schema (`supabase/schema.sql`)

### `public.wines`

| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | `uuid` (PK) | `gen_random_uuid()` |
| `user_id` | `uuid` (FK) | References `auth.users(id)` (`ON DELETE CASCADE`) |
| `winery` | `text` | Producer name (English) |
| `cuvee` | `text` | Wine label / bottling name (English) |
| `vintage` | `integer` | Nullable (supports NV / sparkling / fortified) |
| `style` | `text` | Check constraint: `'Red' | 'White' | 'Rosé' | 'Sparkling' | 'Orange' | 'Dessert'` |
| `region` / `country` | `text` | Appellation & country in English |
| `grapes` | `text[]` | Native Postgres array of grape varieties |
| `abv` | `numeric(4,1)` | Alcohol by volume percentage |
| `price_paid_nis` | `numeric(10,2)` | Actual purchase price in NIS (`₪`) |
| `retail_price_nis` | `numeric(10,2)` | Nullable shelf/list price in NIS (used by `WineCard.tsx` to compute `%` discount & by Sommelier for VFM) |
| `vivino_rating` | `numeric(2,1)` | Nullable 1.0–5.0 community score |
| `quantity` | `integer` | Current bottles in storage (`>= 0`; `0` moves bottle to the `Empty` filter tab) |
| `serving_temp_c` | `text` | Recommended serving temperature range (e.g., `"16-17"`) |
| `aeration_minutes` | `integer` | Recommended decanting/breathing time in minutes |
| `aroma` / `palate` | `text[]` | Arrays of tasting descriptors |
| `background` | `text` | Concise winery, terroir, and winemaking summary |
| `personal_rating` | `integer` | Nullable `1–5` user rating |
| `personal_notes` | `text` | User's own tasting notes (fed back into future sommelier prompts) |
| `image_url` | `text` | Public CDN URL from Supabase Storage `bottle-photos` bucket |
| `created_at` / `updated_at` | `timestamptz` | Managed via `trg_wines_updated_at` trigger |

### `public.tasting_logs`

Logs historical bottle openings (`id`, `user_id`, `wine_id`, `rating`, `notes`, `opened_at`) whenever `quantity` is decremented via `CellarDashboard.tsx`.

## 6. Environment Variables

All 7 variables must exist in `.env.local` (for local development) and in **Vercel -> Settings -> Environment Variables** (for Production/Preview):

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<legacy-anon-jwt>
SUPABASE_SERVICE_ROLE_KEY=<legacy-service-role-jwt>
GEMINI_API_KEY=<google-ai-studio-key>
GEMINI_MODEL=gemini-3.8-flash
ALLOWED_USER_EMAIL=<owner-gmail-address>
HEALTH_CHECK_SECRET=<random-secret-string>
```

## 7. Known Repo Issues & Operational Rules for Future AI Edits

1. **Active Bug in Snapshot (`somelier` vs `sommelier`):** In the current repository snapshot, the route file is located at `src/app/api/somelier/route.ts` (one `m`), whereas `src/components/SommelierDrawer.tsx` fetches `POST /api/sommelier` (two `m`s). Rename the directory to `src/app/api/sommelier/route.ts` so pairing requests do not 404.
2. **Always Use `<img>`, Never `next/image`:** `next.config.ts` sets `images: { unoptimized: true }`. Keep using standard HTML `<img>` elements (`WineCard.tsx`, `SommelierDrawer.tsx`, `AddWineModal.tsx`) for Supabase Storage URLs so Vercel's Hobby image optimization quota is never triggered.
3. **Never Combine `responseSchema` with `googleSearch` in `/api/scan`:** The Gemini API rejects requests that enable both JSON schema enforcement and Search grounding simultaneously. Keep `/api/scan` using prompt-guided JSON + `extractJsonObject()`, while `/api/sommelier` (which does not use Search) uses strict `responseSchema`.
4. **Database Keep-Alive & Postgres Grants:** `src/app/api/health/route.ts` uses `SUPABASE_SERVICE_ROLE_KEY` (Legacy `service_role` JWT) to query `SELECT id FROM wines LIMIT 1`. `cron-job.org` hits `GET /api/health?secret=<HEALTH_CHECK_SECRET>` every 5 days so Supabase never pauses the database.
5. **Next.js 16 Middleware Notice:** `next@16.5.3` logs a non-fatal deprecation warning suggesting `proxy.ts` instead of `middleware.ts`. `src/middleware.ts` works properly on Vercel, though it can be migrated to `src/proxy.ts` if desired.
6. **Deployment Branch:** Vercel is connected to the **`master`** branch (`git push origin master` triggers production builds). Any edits to Vercel Environment Variables require a manual **Redeploy** in Vercel to take effect.