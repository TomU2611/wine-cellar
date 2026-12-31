# Wine Cellar

A phone-friendly app for keeping track of your wine. Scan a label to add a bottle, rate what you drink, and ask an AI sommelier what to open. Each invited person gets their own separate cellar.

## Run it on your computer

1. Install the packages (first time only): `npm install`
2. Copy `.env.example` to `.env.local` and fill in your keys (first time only).
3. Start the app: `npm run dev`
4. Open [localhost:3000](http://localhost:3000)

Pushing to `master` updates the live site through Vercel.

## Where things are

```text
docs/
  links.md               Every site the app uses, and how to invite someone
  architecture.md        How it all works, in detail
public/icons/            App icons
supabase/schema.sql      Database tables and access rules
src/
  app/                   Pages and API. Folder names become web addresses.
    page.tsx               /                the cellar
    login/                 /login           sign-in screen
    auth/callback/         /auth/callback   where Google returns after sign-in
    api/scan/              /api/scan        reads a label or store text
    api/sommelier/         /api/sommelier   picks a bottle
    api/health/            /api/health      keeps the database awake
    layout.tsx, globals.css, manifest.ts    page frame, styles, install settings
  components/            What you see on screen
    CellarDashboard.tsx    Main screen: list, search, filters
    SommelierDrawer.tsx    Ask the sommelier
    wine/                  Wine card, add/edit form, open and delete dialogs
  lib/                   Behind-the-scenes helpers
    gemini.ts              Talks to Google's AI
    allowed-emails.ts      Checks the invite list
    photos/                Shrinks, uploads and deletes photos
    supabase/              Database connections (browser and server)
  types/wine.ts          What a wine record contains
  proxy.ts               Login check that runs before every page
```

`AGENTS.md` holds rules for AI coding assistants. The other files in the main folder are settings that have to stay there.

## Where to change something

| To change | Go to |
|---|---|
| How a wine looks in the list | `src/components/wine/WineCard.tsx` |
| The add and edit form | `src/components/wine/WineFormModal.tsx` |
| What the scan looks for | `src/app/api/scan/route.ts` |
| How the sommelier chooses | `src/app/api/sommelier/route.ts` |
| AI models and time limits | `src/lib/gemini.ts` |
| Who can sign in | `ALLOWED_USER_EMAIL` in `.env.local` and Vercel |
