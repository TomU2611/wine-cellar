"use client";

import { Star } from "lucide-react";

interface StarRatingProps {
  value: number | null;
  onChange: (value: number | null) => void;
}

export function StarRating({ value, onChange }: StarRatingProps) {
  return (
    <div className="flex gap-1" role="group" aria-label="Your rating">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          // Tapping the current rating clears it.
          onClick={() => onChange(value === star ? null : star)}
          aria-label={`${star} star${star > 1 ? "s" : ""}`}
          aria-pressed={value === star}
          className="p-1.5"
        >
          <Star
            className={`h-6 w-6 ${
              value !== null && star <= value
                ? "fill-amber-400 text-amber-400"
                : "text-stone-600"
            }`}
          />
        </button>
      ))}
    </div>
  );
}
