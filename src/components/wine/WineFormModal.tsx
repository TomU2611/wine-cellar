"use client";

import { useRef, useState } from "react";
import {
    Camera,
    FileText,
    ImagePlus,
    Loader2,
    Sparkles,
    X,
} from "lucide-react";
import { compressImageFile } from "@/lib/photos/compress";
import { removeBottlePhoto, uploadBottlePhoto } from "@/lib/photos/storage";
import { createClient } from "@/lib/supabase/client";
import type { ScanResult, Wine, WineStyle } from "@/types/wine";
import { StarRating } from "./StarRating";

interface WineFormModalProps {
    /** The wine to edit. Leave out to add a new one. */
    wine?: Wine;
    userId: string;
    onClose: () => void;
    onSaved: (wine: Wine) => void;
}

const STYLES: WineStyle[] = [
    "Red",
    "White",
    "Rosé",
    "Sparkling",
    "Orange",
    "Dessert",
];

export function WineFormModal({
    wine,
    userId,
    onClose,
    onSaved,
}: WineFormModalProps) {
    const cameraInputRef = useRef<HTMLInputElement>(null);
    const galleryInputRef = useRef<HTMLInputElement>(null);

    const [mode, setMode] = useState<"photo" | "text">("photo");
    const [rawText, setRawText] = useState("");
    const [imageBlob, setImageBlob] = useState<Blob | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(
        wine?.image_url ?? null
    );
    const [personalRating, setPersonalRating] = useState(
        wine?.personal_rating ?? null
    );
    const [personalNotes, setPersonalNotes] = useState(
        wine?.personal_notes ?? ""
    );

    const [scanning, setScanning] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Editable form state populated by Gemini
    const [form, setForm] = useState<{
        winery: string;
        cuvee: string;
        vintage: string;
        style: WineStyle;
        region: string;
        country: string;
        grapes: string;
        abv: string;
        price_paid_nis: string;
        retail_price_nis: string;
        vivino_rating: string;
        quantity: string;
        serving_temp_c: string;
        aeration_minutes: string;
        aroma: string;
        palate: string;
        background: string;
    }>({
        winery: wine?.winery ?? "",
        cuvee: wine?.cuvee ?? "",
        vintage: wine?.vintage?.toString() ?? "",
        style: wine?.style ?? "Red",
        region: wine?.region ?? "",
        country: wine?.country ?? "",
        grapes: wine?.grapes.join(", ") ?? "",
        abv: wine?.abv?.toString() ?? "",
        price_paid_nis: wine?.price_paid_nis.toString() ?? "",
        retail_price_nis: wine?.retail_price_nis?.toString() ?? "",
        vivino_rating: wine?.vivino_rating?.toString() ?? "",
        quantity: wine?.quantity.toString() ?? "1",
        serving_temp_c: wine?.serving_temp_c ?? "16-17",
        aeration_minutes: wine?.aeration_minutes.toString() ?? "0",
        aroma: wine?.aroma.join(", ") ?? "",
        palate: wine?.palate.join(", ") ?? "",
        background: wine?.background ?? "",
    });

    const applyScanData = (data: ScanResult) => {
        setForm((prev) => ({
            ...prev,
            winery: data.winery || "",
            cuvee: data.cuvee || "",
            vintage: data.vintage ? String(data.vintage) : "",
            style: STYLES.includes(data.style) ? data.style : "Red",
            region: data.region || "",
            country: data.country || "",
            grapes: Array.isArray(data.grapes) ? data.grapes.join(", ") : "",
            abv: data.abv ? String(data.abv) : "",
            price_paid_nis: data.price_paid_nis
                ? String(data.price_paid_nis)
                : prev.price_paid_nis,
            retail_price_nis: data.retail_price_nis
                ? String(data.retail_price_nis)
                : prev.retail_price_nis,
            serving_temp_c: data.serving_temp_c || "16-17",
            aeration_minutes: String(data.aeration_minutes ?? 0),
            aroma: Array.isArray(data.aroma) ? data.aroma.join(", ") : "",
            palate: Array.isArray(data.palate) ? data.palate.join(", ") : "",
            background: data.background || "",
        }));
    };

    const handleImagePicked = async (file?: File) => {
        if (!file) return;
        setError(null);
        setScanning(true);

        try {
            const compressed = await compressImageFile(file);
            setImageBlob(compressed.blob);
            setImagePreview(URL.createObjectURL(compressed.blob));

            // When editing, a new photo must not overwrite the saved details.
            if (wine) return;

            const res = await fetch("/api/scan", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    imageBase64: compressed.base64,
                    mimeType: compressed.mimeType,
                }),
            });

            const json = await res.json();
            if (!res.ok) throw new Error(json.error || "Scan failed");
            applyScanData(json.data);
        } catch (err) {
            setError(err instanceof Error ? err.message : wine ? "Could not read that photo" : "Failed to scan bottle");
        } finally {
            setScanning(false);
        }
    };

    const handleTextScan = async () => {
        if (!rawText.trim()) return;
        setError(null);
        setScanning(true);

        try {
            const res = await fetch("/api/scan", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ rawText }),
            });

            const json = await res.json();
            if (!res.ok) throw new Error(json.error || "Text parse failed");
            applyScanData(json.data);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to parse text");
        } finally {
            setScanning(false);
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.winery.trim() || !form.cuvee.trim()) {
            setError("Winery and wine name are required.");
            return;
        }

        setSaving(true);
        setError(null);

        const supabase = createClient();
        let uploadedUrl: string | null = null;

        try {

            if (imageBlob) {
                uploadedUrl = await uploadBottlePhoto(supabase, userId, imageBlob);
            }

            const payload = {
                user_id: userId,
                winery: form.winery.trim(),
                cuvee: form.cuvee.trim(),
                vintage: form.vintage ? Number(form.vintage) : null,
                style: form.style,
                region: form.region.trim(),
                country: form.country.trim(),
                grapes: form.grapes
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                abv: form.abv ? Number(form.abv) : null,
                price_paid_nis: Number(form.price_paid_nis) || 0,
                retail_price_nis: form.retail_price_nis
                    ? Number(form.retail_price_nis)
                    : null,
                vivino_rating: form.vivino_rating ? Number(form.vivino_rating) : null,
                quantity: Math.max(0, Math.floor(Number(form.quantity) || 0)),
                serving_temp_c: form.serving_temp_c.trim(),
                aeration_minutes: Number(form.aeration_minutes) || 0,
                aroma: form.aroma
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                palate: form.palate
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                background: form.background.trim(),
                image_url: uploadedUrl ?? wine?.image_url ?? null,
                personal_rating: personalRating,
                personal_notes: personalNotes.trim(),
            };

            const query = wine
                ? supabase.from("wines").update(payload).eq("id", wine.id)
                : supabase.from("wines").insert(payload);
            const { data: saved, error: saveErr } = await query
                .select("*")
                .single();

            if (saveErr) throw saveErr;

            if (wine && uploadedUrl) {
                await removeBottlePhoto(supabase, wine.image_url);
            }

            onSaved(saved as Wine);
            onClose();
        } catch (err) {
            await removeBottlePhoto(supabase, uploadedUrl);
            setError(err instanceof Error ? err.message : "Failed to save bottle");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex flex-col bg-stone-950/95 backdrop-blur-md">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-stone-800 px-4 py-3.5">
                <h2 className="text-base font-bold">{wine ? "Edit Wine" : "Add Bottle to Cellar"}</h2>
                <button
                    onClick={onClose}
                    disabled={saving}
                    aria-label="Close"
                    className="rounded-xl p-2 text-stone-400 hover:bg-stone-800 disabled:opacity-40"
                >
                    <X className="h-5 w-5" />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 pb-28 space-y-5">
                {/* Input Mode Switcher */}
                {!wine && <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-stone-900 p-1 border border-stone-800">
                    <button
                        type="button"
                        onClick={() => setMode("photo")}
                        className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition ${mode === "photo"
                                ? "bg-stone-800 text-stone-100 shadow"
                                : "text-stone-400"
                            }`}
                    >
                        <Camera className="h-4 w-4" />
                        Photo / Gallery
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode("text")}
                        className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition ${mode === "text"
                                ? "bg-stone-800 text-stone-100 shadow"
                                : "text-stone-400"
                            }`}
                    >
                        <FileText className="h-4 w-4" />
                        Paste Store Text
                    </button>
                </div>}

                {/* Hidden File Inputs */}
                <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => {
                        handleImagePicked(e.target.files?.[0]);
                        // Lets the same photo be picked again after an error.
                        e.target.value = "";
                    }}
                />
                <input
                    ref={galleryInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                        handleImagePicked(e.target.files?.[0]);
                        // Lets the same photo be picked again after an error.
                        e.target.value = "";
                    }}
                />

                {wine ? (
                    <div className="flex items-center gap-3 rounded-2xl border border-stone-800 bg-stone-900/60 p-2.5">
                        {imagePreview && (
                            <img
                                src={imagePreview}
                                alt="Bottle"
                                className="h-16 w-12 rounded-lg object-cover"
                            />
                        )}
                        <button
                            type="button"
                            onClick={() => galleryInputRef.current?.click()}
                            disabled={scanning || saving}
                            className="flex items-center gap-2 rounded-xl border border-stone-700 px-3.5 py-2.5 text-xs font-semibold text-stone-200 disabled:opacity-50"
                        >
                            <ImagePlus className="h-4 w-4" />
                            {imagePreview ? "Change photo" : "Add photo"}
                        </button>
                    </div>
                ) : mode === "photo" ? (
                    <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-2.5">
                            <button
                                type="button"
                                onClick={() => cameraInputRef.current?.click()}
                                disabled={scanning}
                                className="flex items-center justify-center gap-2 rounded-2xl border border-rose-800/60 bg-rose-950/40 py-3.5 text-xs font-semibold text-rose-200 active:scale-[0.98]"
                            >
                                <Camera className="h-4 w-4" />
                                Take Photo
                            </button>
                            <button
                                type="button"
                                onClick={() => galleryInputRef.current?.click()}
                                disabled={scanning}
                                className="flex items-center justify-center gap-2 rounded-2xl border border-stone-700 bg-stone-900 py-3.5 text-xs font-semibold text-stone-200 active:scale-[0.98]"
                            >
                                <ImagePlus className="h-4 w-4" />
                                Choose Gallery
                            </button>
                        </div>

                        {imagePreview && (
                            <div className="flex items-center gap-3 rounded-2xl border border-stone-800 bg-stone-900/60 p-2.5">
                                <img
                                    src={imagePreview}
                                    alt="Bottle preview"
                                    className="h-16 w-12 rounded-lg object-cover"
                                />
                                <div className="text-xs text-stone-400">
                                    Photo compressed &amp; ready for shelf card.
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="space-y-2.5">
                        <textarea
                            rows={4}
                            value={rawText}
                            onChange={(e) => setRawText(e.target.value)}
                            placeholder="Paste wine description or store listing (Hebrew or English, including prices)..."
                            className="w-full rounded-2xl border border-stone-800 bg-stone-900 p-3 text-sm text-stone-100 placeholder:text-stone-500 focus:border-rose-700 focus:outline-none"
                        />
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={handleTextScan}
                                disabled={scanning || !rawText.trim()}
                                className="flex-1 flex items-center justify-center gap-2 rounded-2xl bg-rose-700 py-3 text-xs font-semibold text-white disabled:opacity-50"
                            >
                                <Sparkles className="h-4 w-4" />
                                Parse Text with AI
                            </button>
                            <button
                                type="button"
                                onClick={() => galleryInputRef.current?.click()}
                                className="rounded-2xl border border-stone-700 bg-stone-900 px-3.5 py-3 text-xs font-semibold text-stone-300"
                            >
                                + Photo
                            </button>
                        </div>
                    </div>
                )}

                {scanning && !wine && (
                    <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-rose-800/50 bg-rose-950/30 p-4 text-xs font-medium text-rose-200">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Identifying wine &amp; tasting profile...
                    </div>
                )}

                {error && (
                    <div className="rounded-2xl border border-red-800/70 bg-red-950/40 p-3 text-xs text-red-200">
                        {error}
                    </div>
                )}

                {/* Editable Card Form */}
                <form id="wine-form" onSubmit={handleSave} className="space-y-3.5">
                    <div className="grid grid-cols-3 gap-2.5">
                        <div>
                            <label className="text-[11px] font-medium text-stone-400">
                                Paid (₪) *
                            </label>
                            <input
                                type="number"
                                step="0.1"
                                required
                                value={form.price_paid_nis}
                                onChange={(e) =>
                                    setForm({ ...form, price_paid_nis: e.target.value })
                                }
                                placeholder="49"
                                className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900 px-3 py-2.5 text-sm focus:border-rose-700 focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="text-[11px] font-medium text-stone-400">
                                Retail (₪)
                            </label>
                            <input
                                type="number"
                                step="0.1"
                                value={form.retail_price_nis}
                                onChange={(e) =>
                                    setForm({ ...form, retail_price_nis: e.target.value })
                                }
                                placeholder="85"
                                className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900 px-3 py-2.5 text-sm focus:border-rose-700 focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="text-[11px] font-medium text-stone-400">
                                Qty *
                            </label>
                            <input
                                type="number"
                                min="0"
                                required
                                value={form.quantity}
                                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                                className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900 px-3 py-2.5 text-sm focus:border-rose-700 focus:outline-none"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                        <div>
                            <label className="text-[11px] font-medium text-stone-400">
                                Winery *
                            </label>
                            <input
                                type="text"
                                required
                                value={form.winery}
                                onChange={(e) => setForm({ ...form, winery: e.target.value })}
                                className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900 px-3 py-2.5 text-sm focus:border-rose-700 focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="text-[11px] font-medium text-stone-400">
                                Wine / Cuvée *
                            </label>
                            <input
                                type="text"
                                required
                                value={form.cuvee}
                                onChange={(e) => setForm({ ...form, cuvee: e.target.value })}
                                className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900 px-3 py-2.5 text-sm focus:border-rose-700 focus:outline-none"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                        <div>
                            <label className="text-[11px] font-medium text-stone-400">
                                Style
                            </label>
                            <select
                                value={form.style}
                                onChange={(e) =>
                                    setForm({ ...form, style: e.target.value as WineStyle })
                                }
                                className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900 px-2.5 py-2.5 text-sm focus:border-rose-700 focus:outline-none"
                            >
                                {STYLES.map((s) => (
                                    <option key={s} value={s}>
                                        {s}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="text-[11px] font-medium text-stone-400">
                                Vintage
                            </label>
                            <input
                                type="number"
                                value={form.vintage}
                                onChange={(e) => setForm({ ...form, vintage: e.target.value })}
                                placeholder="2023"
                                className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900 px-3 py-2.5 text-sm focus:border-rose-700 focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="text-[11px] font-medium text-stone-400">
                                Vivino ★
                            </label>
                            <input
                                type="number"
                                step="0.1"
                                min="1"
                                max="5"
                                value={form.vivino_rating}
                                onChange={(e) =>
                                    setForm({ ...form, vivino_rating: e.target.value })
                                }
                                placeholder="4.1"
                                className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900 px-3 py-2.5 text-sm focus:border-rose-700 focus:outline-none"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                        <div>
                            <label className="text-[11px] font-medium text-stone-400">
                                Region
                            </label>
                            <input
                                type="text"
                                value={form.region}
                                onChange={(e) => setForm({ ...form, region: e.target.value })}
                                className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900 px-3 py-2.5 text-sm focus:border-rose-700 focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="text-[11px] font-medium text-stone-400">
                                Country
                            </label>
                            <input
                                type="text"
                                value={form.country}
                                onChange={(e) => setForm({ ...form, country: e.target.value })}
                                className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900 px-3 py-2.5 text-sm focus:border-rose-700 focus:outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="text-[11px] font-medium text-stone-400">
                            Grapes (comma-separated)
                        </label>
                        <input
                            type="text"
                            value={form.grapes}
                            onChange={(e) => setForm({ ...form, grapes: e.target.value })}
                            className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900 px-3 py-2.5 text-sm focus:border-rose-700 focus:outline-none"
                        />
                    </div>

                    <div>
                        <label className="text-[11px] font-medium text-stone-400">
                            Aroma Notes
                        </label>
                        <input
                            type="text"
                            value={form.aroma}
                            onChange={(e) => setForm({ ...form, aroma: e.target.value })}
                            className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900 px-3 py-2.5 text-sm focus:border-rose-700 focus:outline-none"
                        />
                    </div>

                    <div>
                        <label className="text-[11px] font-medium text-stone-400">
                            Palate &amp; Structure
                        </label>
                        <input
                            type="text"
                            value={form.palate}
                            onChange={(e) => setForm({ ...form, palate: e.target.value })}
                            className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900 px-3 py-2.5 text-sm focus:border-rose-700 focus:outline-none"
                        />
                    </div>

                    <div>
                        <label className="text-[11px] font-medium text-stone-400">
                            Background &amp; Story
                        </label>
                        <textarea
                            rows={3}
                            value={form.background}
                            onChange={(e) => setForm({ ...form, background: e.target.value })}
                            className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900 p-3 text-sm focus:border-rose-700 focus:outline-none"
                        />
                    </div>

                    <div>
                        <p className="text-[11px] font-medium text-stone-400">
                            Your Rating
                        </p>
                        <StarRating value={personalRating} onChange={setPersonalRating} />
                    </div>

                    <div>
                        <label
                            htmlFor="personal-notes"
                            className="text-[11px] font-medium text-stone-400"
                        >
                            Your Notes
                        </label>
                        <textarea
                            id="personal-notes"
                            rows={3}
                            value={personalNotes}
                            onChange={(e) => setPersonalNotes(e.target.value)}
                            placeholder="The sommelier takes these into account"
                            className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900 p-3 text-sm placeholder:text-stone-500 focus:border-rose-700 focus:outline-none"
                        />
                    </div>
                </form>
            </div>

            {/* Sticky Save Footer */}
            <div className="border-t border-stone-800 bg-stone-950 p-4">
                <button
                    type="submit"
                    form="wine-form"
                    disabled={saving || scanning}
                    className="w-full rounded-2xl bg-rose-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-rose-950/50 active:scale-[0.99] disabled:opacity-50"
                >
                    {saving ? "Saving..." : wine ? "Save Changes" : "Save Bottle"}
                </button>
            </div>
        </div>
    );
}