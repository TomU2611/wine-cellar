"use client";

import { useMemo, useState } from "react";
import {
  LogOut,
  Plus,
  Search,
  Sparkles,
  Wine as WineIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Wine } from "@/types/wine";
import { removeBottlePhoto } from "@/lib/photos/storage";
import { DeleteWineDialog } from "./wine/DeleteWineDialog";
import { OpenBottleDialog } from "./wine/OpenBottleDialog";
import { SommelierDrawer } from "./SommelierDrawer";
import { WineCard } from "./wine/WineCard";
import { WineFormModal } from "./wine/WineFormModal";

interface CellarDashboardProps {
  initialWines: Wine[];
  userId: string;
  loadFailed: boolean;
}

const FILTER_TABS = ["All", "Red", "White", "Rosé", "Sparkling", "Orange", "Dessert", "Empty"];

export function CellarDashboard({
  initialWines,
  userId,
  loadFailed,
}: CellarDashboardProps) {
  const [wines, setWines] = useState<Wine[]>(initialWines);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("All");
  const [addOpen, setAddOpen] = useState(false);
  const [sommelierOpen, setSommelierOpen] = useState(false);
  const [editing, setEditing] = useState<Wine | null>(null);
  const [opening, setOpening] = useState<Wine | null>(null);
  const [deleting, setDeleting] = useState<Wine | null>(null);
  const [error, setError] = useState<string | null>(
    loadFailed ? "Couldn't load your cellar. Refresh the page to try again." : null
  );

  const stats = useMemo(() => {
    const inStock = wines.filter((w) => w.quantity > 0);
    const totalBottles = inStock.reduce((acc, w) => acc + w.quantity, 0);
    const totalValue = inStock.reduce(
      (acc, w) => acc + Number(w.price_paid_nis) * w.quantity,
      0
    );
    return { totalBottles, totalValue };
  }, [wines]);

  const filteredWines = useMemo(() => {
    return wines.filter((w) => {
      if (activeTab === "Empty") {
        if (w.quantity > 0) return false;
      } else {
        if (w.quantity === 0) return false;
        if (activeTab !== "All" && w.style !== activeTab) return false;
      }

      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        w.winery.toLowerCase().includes(q) ||
        w.cuvee.toLowerCase().includes(q) ||
        w.region.toLowerCase().includes(q) ||
        w.country.toLowerCase().includes(q) ||
        w.grapes.some((g) => g.toLowerCase().includes(q))
      );
    });
  }, [wines, activeTab, search]);

  const replaceWine = (updated: Wine) =>
    setWines((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );

  // Corrects the count only. Drinking a bottle goes through handleOpenBottle.
  const handleQuantityChange = async (wine: Wine, delta: number) => {
    setError(null);
    const { data, error: updateError } = await createClient()
      .from("wines")
      .update({ quantity: Math.max(0, wine.quantity + delta) })
      .eq("id", wine.id)
      .select("*")
      .single();

    if (updateError) {
      setError("Couldn't update the count. Please try again.");
      return;
    }
    replaceWine(data as Wine);
  };

  const handleOpenBottle = async (
    wine: Wine,
    rating: number | null,
    notes: string
  ) => {
    setError(null);
    const supabase = createClient();
    const { data, error: updateError } = await supabase
      .from("wines")
      .update({
        quantity: Math.max(0, wine.quantity - 1),
        personal_rating: rating,
        personal_notes: notes,
      })
      .eq("id", wine.id)
      .select("*")
      .single();
    if (updateError) throw new Error("Couldn't save. Please try again.");

    replaceWine(data as Wine);
    setOpening(null);
    setSommelierOpen(false);

    const { error: logError } = await supabase
      .from("tasting_logs")
      .insert({ user_id: userId, wine_id: wine.id, rating, notes });
    if (logError) {
      setError(
        "The bottle was opened, but it couldn't be added to your tasting history."
      );
    }
  };

  const handleDelete = async (wine: Wine) => {
    setError(null);
    const supabase = createClient();
    const { error: deleteError } = await supabase
      .from("wines")
      .delete()
      .eq("id", wine.id);
    if (deleteError) throw new Error("Couldn't delete. Please try again.");

    setWines((prev) => prev.filter((item) => item.id !== wine.id));
    setDeleting(null);
    await removeBottlePhoto(supabase, wine.image_url);
  };

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/login";
  };

  return (
    <div className="min-h-dvh pb-28">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-stone-800/80 bg-stone-950/90 backdrop-blur-md px-4 pt-4 pb-3 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-950/80 border border-rose-800/50 text-rose-400">
              <WineIcon className="h-5 w-5" />
            </div>
           <div>
              <h1 className="text-base font-bold leading-none">Wine Cellar</h1>
              <p className="mt-1 text-xs text-stone-400">
                {stats.totalBottles} bottles · ₪{stats.totalValue.toFixed(0)} value
              </p>
            </div>
          </div>

          <button
            onClick={handleSignOut}
            aria-label="Sign out"
            className="rounded-xl p-2 text-stone-400 hover:bg-stone-900"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search winery, grape, region..."
            className="w-full rounded-xl border border-stone-800 bg-stone-900/90 py-2 pl-9 pr-3 text-xs text-stone-100 placeholder:text-stone-500 focus:border-rose-700 focus:outline-none"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === tab
                  ? "bg-rose-700 text-white"
                  : "bg-stone-900 text-stone-400 border border-stone-800"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </header>

      {/* Cellar List */}
      <main className="mx-auto max-w-lg p-4 space-y-3">
        {error && (
          <p
            role="alert"
            className="rounded-2xl border border-red-800/70 bg-red-950/40 p-3 text-xs text-red-200"
          >
            {error}
          </p>
        )}
        {filteredWines.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-stone-800 p-10 text-center">
            <p className="text-sm font-medium text-stone-300">
              No bottles match this view
            </p>
            <p className="mt-1 text-xs text-stone-500">
              Tap &ldquo;Add Bottle&rdquo; below to scan a label or paste store text.
            </p>
          </div>
        ) : (
          filteredWines.map((wine) => (
            <WineCard
              key={wine.id}
              wine={wine}
              onQuantityChange={handleQuantityChange}
              onOpenBottle={setOpening}
              onEdit={setEditing}
              onDelete={setDeleting}
            />
          ))
        )}
      </main>

      {/* Bottom Floating Action Bar */}
      <div className="fixed bottom-0 inset-x-0 z-30 border-t border-stone-800/80 bg-stone-950/95 backdrop-blur-md p-3.5">
        <div className="mx-auto flex max-w-lg gap-2.5">
          <button
            onClick={() => setSommelierOpen(true)}
            className="flex-1 flex items-center justify-center gap-2 rounded-2xl border border-rose-700/60 bg-rose-950/50 py-3.5 text-xs font-bold text-rose-200 active:scale-[0.98]"
          >
            <Sparkles className="h-4 w-4 text-rose-400" />
            Ask Sommelier
          </button>

          <button
            onClick={() => setAddOpen(true)}
            className="flex-1 flex items-center justify-center gap-2 rounded-2xl bg-rose-600 py-3.5 text-xs font-bold text-white shadow-lg shadow-rose-950/60 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            Add Bottle
          </button>
        </div>
      </div>

      {/* Mounted only while open so every bottle starts with a blank form */}
      {addOpen && (
        <WineFormModal
          userId={userId}
          onClose={() => setAddOpen(false)}
          onSaved={(newWine) => setWines((prev) => [newWine, ...prev])}
        />
      )}

      <SommelierDrawer
        open={sommelierOpen}
        wines={wines}
        onClose={() => setSommelierOpen(false)}
        onOpenBottle={setOpening}
      />

      {editing && (
        <WineFormModal
          wine={editing}
          userId={userId}
          onClose={() => setEditing(null)}
          onSaved={replaceWine}
        />
      )}

      {opening && (
        <OpenBottleDialog
          wine={opening}
          onClose={() => setOpening(null)}
          onConfirm={(rating, notes) => handleOpenBottle(opening, rating, notes)}
        />
      )}

      {deleting && (
        <DeleteWineDialog
          wine={deleting}
          onClose={() => setDeleting(null)}
          onConfirm={() => handleDelete(deleting)}
        />
      )}
    </div>
  );
}