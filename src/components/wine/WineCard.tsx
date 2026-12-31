"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Minus,
  Pencil,
  Plus,
  Star,
  Thermometer,
  Trash2,
  Wind,
  Wine as WineIcon,
} from "lucide-react";
import type { Wine } from "@/types/wine";

const STYLE_COLORS: Record<string, string> = {
  Red: "bg-rose-950/90 text-rose-300 border-rose-800/60",
  White: "bg-amber-950/90 text-amber-200 border-amber-700/60",
  Rosé: "bg-pink-950/90 text-pink-300 border-pink-800/60",
  Sparkling: "bg-yellow-950/90 text-yellow-200 border-yellow-700/60",
  Orange: "bg-orange-950/90 text-orange-300 border-orange-700/60",
  Dessert: "bg-purple-950/90 text-purple-300 border-purple-700/60",
};

interface WineCardProps {
  wine: Wine;
  onQuantityChange: (wine: Wine, delta: number) => Promise<void>;
  onOpenBottle: (wine: Wine) => void;
  onEdit: (wine: Wine) => void;
  onDelete: (wine: Wine) => void;
}

export function WineCard({
  wine,
  onQuantityChange,
  onOpenBottle,
  onEdit,
  onDelete,
}: WineCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [updating, setUpdating] = useState(false);

  const discountPct =
    wine.retail_price_nis && wine.retail_price_nis > wine.price_paid_nis
      ? Math.round(
          ((wine.retail_price_nis - wine.price_paid_nis) /
            wine.retail_price_nis) *
            100
        )
      : null;

  const adjustQty = async (delta: number) => {
    if (updating) return;
    if (wine.quantity + delta < 0) return;
    setUpdating(true);
    try {
      await onQuantityChange(wine, delta);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <article
      className={`rounded-2xl border border-stone-800/90 bg-stone-900/70 overflow-hidden transition ${
        wine.quantity === 0 ? "opacity-55" : ""
      }`}
    >
      <div className="flex gap-3.5 p-3.5">
        {/* Bottle Thumbnail */}
        <div className="relative h-28 w-20 shrink-0 overflow-hidden rounded-xl bg-stone-800 border border-stone-700/60 flex items-center justify-center">
          {wine.image_url ? (
            <img
              src={wine.image_url}
              alt={`${wine.winery} ${wine.cuvee}`}
              className="h-full w-full object-cover"
            />
          ) : (
            <WineIcon className="h-8 w-8 text-stone-600" />
          )}
          <span
            className={`absolute top-1.5 left-1.5 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${
              STYLE_COLORS[wine.style] || "bg-stone-800 text-stone-200"
            }`}
          >
            {wine.style}
          </span>
        </div>

        {/* Primary Info */}
        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-medium text-stone-400 truncate">
                {wine.winery}
              </p>
              {wine.vivino_rating && (
                <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-stone-800 px-1.5 py-0.5 text-[11px] font-semibold text-amber-300">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  {wine.vivino_rating.toFixed(1)}
                </span>
              )}
            </div>

            <h3 className="mt-0.5 text-base font-semibold leading-snug text-stone-100 line-clamp-2">
              {wine.cuvee} {wine.vintage ? `(${wine.vintage})` : ""}
            </h3>

            <p className="mt-0.5 text-xs text-stone-400 truncate">
              {[wine.region, wine.country].filter(Boolean).join(", ")}
            </p>
          </div>

          {/* Price + Stock Stepper */}
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-sm font-bold text-emerald-400">
                ₪{Number(wine.price_paid_nis).toFixed(0)}
              </span>
              {wine.retail_price_nis && (
                <span className="text-xs text-stone-500 line-through">
                  ₪{Number(wine.retail_price_nis).toFixed(0)}
                </span>
              )}
              {discountPct && discountPct > 0 && (
                <span className="rounded bg-emerald-950/80 px-1 py-0.5 text-[10px] font-semibold text-emerald-300">
                  -{discountPct}%
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 rounded-xl bg-stone-950 border border-stone-800 p-1">
              <button
                onClick={() => adjustQty(-1)}
                disabled={updating || wine.quantity === 0}
                aria-label="Correct count: one fewer"
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-stone-900 text-stone-300 active:bg-stone-800 disabled:opacity-30"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[1.5rem] text-center text-xs font-bold tabular-nums">
                {wine.quantity}
              </span>
              <button
                onClick={() => adjustQty(1)}
                disabled={updating}
                aria-label="Correct count: one more"
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-stone-900 text-stone-300 active:bg-stone-800 disabled:opacity-30"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Expand Toggle + Open Bottle */}
      <div className="flex border-t border-stone-800/80 bg-stone-950/40 text-xs">
        <button
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="flex min-w-0 flex-1 items-center justify-between gap-2 px-3.5 py-2.5 text-stone-400 active:bg-stone-800/40"
        >
          <span className="truncate">
            {wine.grapes.length > 0 ? wine.grapes.join(" · ") : "Tasting notes & details"}
          </span>
          {expanded ? (
            <ChevronUp className="h-4 w-4 shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0" />
          )}
        </button>
        {wine.quantity > 0 && (
          <button
            onClick={() => onOpenBottle(wine)}
            className="flex shrink-0 items-center gap-1.5 border-l border-stone-800/80 px-3.5 py-2.5 font-semibold text-rose-300 active:bg-stone-800/40"
          >
            <WineIcon className="h-3.5 w-3.5" />
            Open bottle
          </button>
        )}
      </div>

      {/* Expanded Tasting Profile */}
      {expanded && (
        <div className="space-y-3 border-t border-stone-800/80 bg-stone-950/60 p-3.5 text-xs text-stone-300">
          {wine.background && (
            <p className="leading-relaxed text-stone-300">{wine.background}</p>
          )}

          <div className="flex flex-wrap gap-3 text-stone-400">
            {wine.serving_temp_c && (
              <span className="inline-flex items-center gap-1">
                <Thermometer className="h-3.5 w-3.5 text-sky-400" />
                {wine.serving_temp_c}°C
              </span>
            )}
            {wine.aeration_minutes > 0 && (
              <span className="inline-flex items-center gap-1">
                <Wind className="h-3.5 w-3.5 text-amber-400" />
                Decant {wine.aeration_minutes}m
              </span>
            )}
            {wine.abv && <span>{wine.abv}% ABV</span>}
          </div>

          {wine.aroma.length > 0 && (
            <div>
              <span className="font-semibold text-stone-200">Aroma: </span>
              <span className="text-stone-400">{wine.aroma.join(", ")}</span>
            </div>
          )}

          {wine.palate.length > 0 && (
            <div>
              <span className="font-semibold text-stone-200">Palate: </span>
              <span className="text-stone-400">{wine.palate.join(", ")}</span>
            </div>
          )}

          {(wine.personal_notes || wine.personal_rating) && (
            <div className="rounded-xl border border-rose-900/40 bg-rose-950/20 p-2.5 text-rose-200">
              <span className="font-semibold">
                {wine.personal_rating
                  ? `Your rating: ${wine.personal_rating}/5★ `
                  : "Your note: "}
              </span>
              {wine.personal_notes}
            </div>
          )}

          <div className="pt-1 flex justify-between">
            <button
              onClick={() => onEdit(wine)}
              className="inline-flex items-center gap-1 py-1 font-semibold text-stone-200"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              onClick={() => onDelete(wine)}
              className="inline-flex items-center gap-1 py-1 text-rose-400/80 hover:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        </div>
      )}
    </article>
  );
}