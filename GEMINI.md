# Wine Cellar PWA — Project Context

## Stack
- **Framework:** Next.js (App Router, TypeScript, Tailwind CSS)
- **Backend:** Supabase (Google OAuth via `@supabase/ssr`, PostgreSQL with RLS, Storage bucket `bottle-photos`)
- **AI:** `@google/genai` SDK calling `gemini-3.8-flash` (configurable via `GEMINI_MODEL`)
- **Hosting:** Vercel Hobby + 5-day keep-alive cron hitting `/api/health`

## Architecture Rules
1. **Single-User Lock:** All access is restricted to `ALLOWED_USER_EMAIL` via `src/middleware.ts`, API route checks, and Postgres RLS policies.
2. **Client Image Compression:** Always compress camera/gallery photos via `src/lib/image-compress.ts` (max 1024px, JPEG ~150KB) before sending to `/api/scan` or uploading to Supabase Storage.
3. **Full-Cellar Sommelier Context:** Collection size is 10–60 bottles. `/api/sommelier` fetches all rows `WHERE quantity > 0` and passes the serialized shelf directly to Gemini (no vector DB/RAG).
4. **Language:** UI, tasting cards, and sommelier outputs are strictly English, even when scanning Hebrew wine labels or Israeli online store copy.
5. **Vercel Free Tier:** Render Supabase Storage CDN image URLs using standard `<img>` tags rather than `next/image` to avoid Vercel Image Optimization quotas.