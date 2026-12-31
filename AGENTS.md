# Wine Cellar: rules for AI assistants

Mobile-first web app for a personal wine cellar with an AI sommelier. Next.js, Supabase and Gemini, hosted on Vercel. See `README.md` for the folder map and `docs/architecture.md` for the details.

1. **Invited Users Only:** Access is limited to the comma-separated emails in `ALLOWED_USER_EMAIL` via `src/proxy.ts` (a missing value lets nobody in). Each user has a separate cellar, enforced by Postgres RLS policies.
2. **Client Image Compression:** Always compress camera/gallery photos via `src/lib/photos/compress.ts` (max 1024px, JPEG ~150KB) before sending to `/api/scan` or uploading to Supabase Storage.
3. **Full-Cellar Sommelier Context:** Collection size is 10–60 bottles. `/api/sommelier` fetches all rows `WHERE quantity > 0` and passes the serialized shelf directly to Gemini (no vector DB/RAG).
4. **Language:** UI, tasting cards, and sommelier outputs are strictly English, even when scanning Hebrew wine labels or Israeli online store copy.
5. **Vercel Free Tier:** Render Supabase Storage CDN image URLs using standard `<img>` tags rather than `next/image` to avoid Vercel Image Optimization quotas.
6. **Gemini Calls:** Always go through `generateJson` in `src/lib/gemini.ts`, which adds time limits and backup models. Don't use the Google Search tool, because it needs a paid tier.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
