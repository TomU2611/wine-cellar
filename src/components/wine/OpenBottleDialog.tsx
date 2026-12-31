"use client";

import { useState } from "react";
import type { Wine } from "@/types/wine";
import { StarRating } from "./StarRating";

interface OpenBottleDialogProps {
  wine: Wine;
  onClose: () => void;
  onConfirm: (rating: number | null, notes: string) => Promise<void>;
}

export function OpenBottleDialog({
  wine,
  onClose,
  onConfirm,
}: OpenBottleDialogProps) {
  const [rating, setRating] = useState(wine.personal_rating);
  const [notes, setNotes] = useState(wine.personal_notes);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onConfirm(rating, notes.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 p-4 sm:items-center">
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="open-bottle-title"
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-4 rounded-3xl border border-stone-800 bg-stone-900 p-5"
      >
        <div>
          <h2 id="open-bottle-title" className="text-base font-bold">
            Open a bottle
          </h2>
          <p className="mt-1 text-xs text-stone-400">
            {wine.winery} {wine.cuvee}. {wine.quantity - 1} will be left.
          </p>
        </div>

        <div>
          <p className="text-xs font-medium text-stone-400">
            Your rating (optional)
          </p>
          <StarRating value={rating} onChange={setRating} />
        </div>

        <label className="block text-xs font-medium text-stone-400">
          Your notes (optional)
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="What did you think? You can also add this later."
            className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-950 p-3 text-sm text-stone-100 placeholder:text-stone-500 focus:border-rose-700 focus:outline-none"
          />
        </label>

        {error && <p className="text-xs text-red-300">{error}</p>}

        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="flex-1 rounded-2xl border border-stone-700 py-3 text-sm font-semibold text-stone-200 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 rounded-2xl bg-rose-600 py-3 text-sm font-bold text-white disabled:opacity-50"
          >
            {saving ? "Saving..." : "Open bottle"}
          </button>
        </div>
      </form>
    </div>
  );
}
