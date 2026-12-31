"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function GoogleLoginButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    const { error: authError } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        // Always offer the account list, so a rejected account can be switched.
        queryParams: { prompt: "select_account" },
      },
    });
    if (authError) {
      setError(authError.message);
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={handleGoogleLogin}
        disabled={loading}
        className="mt-8 w-full flex items-center justify-center gap-3 rounded-2xl bg-stone-100 px-5 py-3.5 text-sm font-semibold text-stone-950 transition active:scale-[0.98] disabled:opacity-60"
      >
        {loading ? "Redirecting to Google..." : "Continue with Google"}
      </button>
      {error && <p className="mt-3 text-xs text-red-300">{error}</p>}
    </>
  );
}
