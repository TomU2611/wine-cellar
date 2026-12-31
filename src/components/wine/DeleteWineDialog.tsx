"use client";

import { useState } from "react";
import type { Wine } from "@/types/wine";

interface DeleteWineDialogProps {
  wine: Wine;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export function DeleteWineDialog({
  wine,
  onClose,
  onConfirm,
}: DeleteWineDialogProps) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    setDeleting(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete");
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 p-4 sm:items-center">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-wine-title"
        className="w-full max-w-sm space-y-4 rounded-3xl border border-stone-800 bg-stone-900 p-5"
      >
        <div>
          <h2 id="delete-wine-title" className="text-base font-bold">
            Delete this wine?
          </h2>
          <p className="mt-1 text-sm text-stone-300">
            {wine.winery} {wine.cuvee}
          </p>
          <p className="mt-2 text-xs text-stone-400">
            This permanently deletes its photo, your rating and notes, and its
            tasting history. If you just finished the last bottle, use Open
            instead to keep them.
          </p>
        </div>

        {error && <p className="text-xs text-red-300">{error}</p>}

        <div className="flex gap-2.5">
          <button
            type="button"
            autoFocus
            onClick={onClose}
            disabled={deleting}
            className="flex-1 rounded-2xl border border-stone-700 py-3 text-sm font-semibold text-stone-200 disabled:opacity-50"
          >
            Keep
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="flex-1 rounded-2xl bg-red-700 py-3 text-sm font-bold text-white disabled:opacity-50"
          >
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
