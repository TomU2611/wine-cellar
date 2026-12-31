# Wine Cellar links

Everything used to run the app, and when you need it. Don't put passwords or keys in this file, because it gets pushed to GitHub.

## The app

| Site | What it's for |
|---|---|
| [localhost:3000](http://localhost:3000) | The app on your own computer. Only works while `npm run dev` is running. |
| **Live site:** _paste your Vercel address here_ | The public version, for your phone, family and friends. Find the address in Vercel under your project's **Domains**. |

## Code and hosting

| Site | What it's for |
|---|---|
| [GitHub repo](https://github.com/TomU2611/wine-cellar) | Stores the code and its history. |
| [Vercel](https://vercel.com/login) | Hosts the live site. Open your project, then **Deployments** to see if an update worked, or **Settings → Environment Variables** to change settings such as the invited emails. Redeploy after changing one. |

## Database and login

If a Supabase link asks, pick the wine project.

| Site | What it's for |
|---|---|
| [Supabase tables](https://supabase.com/dashboard/project/_/editor) | See the saved wines (`wines`) and opened bottles (`tasting_logs`). Edits here change the real data. |
| [Supabase photos](https://supabase.com/dashboard/project/_/storage/buckets) | The bottle photos, in `bottle-photos`. |
| [Supabase users](https://supabase.com/dashboard/project/_/auth/users) | Everyone who has signed in. |
| [Supabase login addresses](https://supabase.com/dashboard/project/_/auth/url-configuration) | Addresses that login may return to. Needs `http://localhost:3000/auth/callback` and the same path on your live site. |
| [Supabase API keys](https://supabase.com/dashboard/project/_/settings/api-keys) | The Supabase keys used in `.env.local` and Vercel. |
| [Supabase database settings](https://supabase.com/dashboard/project/_/database/settings) | Reset the database password. |
| [Google Cloud: Audience](https://console.cloud.google.com/auth/audience) | Who Google lets sign in: test users, or everyone once published. |
| [Google Cloud: Clients](https://console.cloud.google.com/auth/clients) | The "Continue with Google" setup, including the Supabase callback address. |

## AI (scanning and sommelier)

| Site | What it's for |
|---|---|
| [Gemini API keys](https://aistudio.google.com/apikey) | Create or replace `GEMINI_API_KEY`. |
| [Gemini usage](https://aistudio.google.com/usage) | How much of the limit you've used. Check here if scans keep failing. |
| [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing) | What's free and what costs money. |
| [Google AI Studio status](https://aistudio.google.com/status) | Whether Gemini is having problems. |

## Keeping the database awake

| Site | What it's for |
|---|---|
| [cron-job.org](https://console.cron-job.org) | Should visit `/api/health?secret=...` on the live site every 5 days, so free Supabase doesn't pause the database for inactivity. |

## Inviting someone

1. Add their email to `ALLOWED_USER_EMAIL` in Vercel, separated by commas, and redeploy. Do the same in `.env.local` if they'll use your local version.
2. If Google Cloud's Audience page says **Testing**, add them there as a test user too.
3. Send them the live site address.
