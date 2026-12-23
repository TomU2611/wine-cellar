"use client";

import { useState } from "react";
import { Wine as WineIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
  };

  return (
    <main className="min-h-dvh bg-stone-950 text-stone-100 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-3xl border border-stone-800 bg-stone-900/80 p-8 text-center shadow-2xl">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-950/70 border border-rose-800/50 text-rose-400">
          <WineIcon className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Wine Cellar</h1>
        <p className="mt-2 text-sm text-stone-400">
          Personal cellar inventory &amp; AI sommelier.
        </p>

        <button
          onClick={handleGoogleLogin}
          disabled={loading}
          className="mt-8 w-full flex items-center justify-center gap-3 rounded-2xl bg-stone-100 px-5 py-3.5 text-sm font-semibold text-stone-950 transition active:scale-[0.98] disabled:opacity-60"
        >
          {loading ? "Redirecting to Google..." : "Continue with Google"}
        </button>
      </div>
    </main>
  );
}