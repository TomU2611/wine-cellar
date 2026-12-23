"use client";

import { useState } from "react";
import { Loader2, Send, Sparkles, Star, Wine as WineIcon, X } from "lucide-react";
import type { SommelierResponse, Wine } from "@/types/wine";

interface SommelierDrawerProps {
  open: boolean;
  wines: Wine[];
  onClose: () => void;
  onOpenBottle: (wine: Wine) => Promise<void>;
}

const QUICK_PROMPTS = [
  "Goat cheese platter on a hot day, max ~50 ₪",
  "Grilled ribeye steak tonight, best bottle on my shelf",
  "Casual mid-week pasta under 45 ₪",
  "Grilled sea bass with lemon & olive oil",
];

export function SommelierDrawer({
  open,
  wines,
  onClose,
  onOpenBottle,
}: SommelierDrawerProps) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SommelierResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const askSommelier = async (promptText?: string) => {
    const activeQuery = (promptText ?? query).trim();
    if (!activeQuery) return;
    if (promptText) setQuery(promptText);

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/sommelier", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: activeQuery }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to get recommendation");
      setResult(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const wineMap = new Map(wines.map((w) => [w.id, w]));

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-stone-950/95 backdrop-blur-md">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-stone-800 px-4 py-3.5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-rose-400" />
          <h2 className="text-base font-bold">Pocket Sommelier</h2>
        </div>
        <button
          onClick={onClose}
          className="rounded-xl p-2 text-stone-400 hover:bg-stone-800"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Results Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {!result && !loading && (
          <div className="space-y-3">
            <p className="text-xs text-stone-400">
              Describe what you&apos;re eating, the weather, or your budget:
            </p>
            <div className="flex flex-wrap gap-2">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  onClick={() => askSommelier(qp)}
                  className="rounded-xl border border-stone-800 bg-stone-900/90 px-3 py-2 text-left text-xs text-stone-300 active:bg-stone-800"
                >
                  {qp}
                </button>
              ))}
            </div>
          </div>
        )}

        {loading && (
          <div className="flex flex-col items-center justify-center py-16 text-center text-stone-400">
            <Loader2 className="h-7 w-7 animate-spin text-rose-400" />
            <p className="mt-3 text-xs">
              Checking your {wines.filter((w) => w.quantity > 0).length} active
              labels...
            </p>
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-red-800 bg-red-950/40 p-3.5 text-xs text-red-200">
            {error}
          </div>
        )}

        {result && !loading && (
          <div className="space-y-4">
            <p className="text-sm font-semibold text-stone-100">
              {result.headline}
            </p>

            {result.picks.map((pick) => {
              const bottle = wineMap.get(pick.wine_id);
              return (
                <div
                  key={pick.wine_id}
                  className="rounded-2xl border border-rose-800/50 bg-stone-900/90 p-3.5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-rose-950 px-2 py-0.5 text-[11px] font-bold text-rose-300 border border-rose-800/60">
                      #{pick.rank} · {pick.match_badge}
                    </span>
                    {bottle?.vivino_rating && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {bottle.vivino_rating.toFixed(1)}
                      </span>
                    )}
                  </div>

                  {bottle && (
                    <div className="flex gap-3 items-center">
                      <div className="h-16 w-12 shrink-0 overflow-hidden rounded-lg bg-stone-800 flex items-center justify-center">
                        {bottle.image_url ? (
                          <img
                            src={bottle.image_url}
                            alt={bottle.cuvee}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <WineIcon className="h-5 w-5 text-stone-600" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-stone-400 truncate">
                          {bottle.winery}
                        </p>
                        <h3 className="text-sm font-bold text-stone-100 truncate">
                          {bottle.cuvee}{" "}
                          {bottle.vintage ? `(${bottle.vintage})` : ""}
                        </h3>
                        <p className="mt-0.5 text-xs text-emerald-400 font-semibold">
                          Paid ₪{Number(bottle.price_paid_nis).toFixed(0)} ·{" "}
                          {bottle.quantity} in stock
                        </p>
                      </div>
                    </div>
                  )}

                  <p className="text-xs leading-relaxed text-stone-300">
                    {pick.reasoning}
                  </p>

                  <div className="rounded-xl bg-stone-950/80 border border-stone-800 px-3 py-2 text-xs text-sky-300">
                    <span className="font-semibold">Serving: </span>
                    {pick.serving_cue}
                  </div>

                  {bottle && bottle.quantity > 0 && (
                    <button
                      onClick={() => onOpenBottle(bottle)}
                      className="w-full rounded-xl bg-rose-700/90 py-2.5 text-xs font-bold text-white active:scale-[0.99]"
                    >
                      Open This Bottle (-1 Stock)
                    </button>
                  )}
                </div>
              );
            })}

            {result.skips.length > 0 && (
              <div className="rounded-2xl border border-stone-800 bg-stone-900/50 p-3.5 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-stone-400">
                  Skip Today
                </h4>
                {result.skips.map((skip, idx) => (
                  <div key={idx} className="text-xs text-stone-400">
                    <span className="font-semibold text-stone-200">
                      {skip.wine_name}:{" "}
                    </span>
                    {skip.reason}
                  </div>
                ))}
              </div>
            )}

            {result.fallback_advice && (
              <p className="text-xs text-stone-400">{result.fallback_advice}</p>
            )}
          </div>
        )}
      </div>

      {/* Bottom Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          askSommelier();
        }}
        className="border-t border-stone-800 bg-stone-950 p-3 flex gap-2"
      >
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g., Goat cheese platter on a hot day, ~50 ₪"
          className="flex-1 rounded-2xl border border-stone-800 bg-stone-900 px-3.5 py-3 text-sm text-stone-100 placeholder:text-stone-500 focus:border-rose-700 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-600 text-white disabled:opacity-40"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}