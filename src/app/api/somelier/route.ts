import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { createClient } from "@/lib/supabase/server";
import type { SommelierResponse, Wine } from "@/types/wine";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { query } = (await request.json()) as { query?: string };
    if (!query?.trim()) {
      return NextResponse.json(
        { error: "Tell me what you're eating or craving." },
        { status: 400 }
      );
    }

    const { data: wines, error: dbError } = await supabase
      .from("wines")
      .select("*")
      .eq("user_id", user.id)
      .gt("quantity", 0)
      .order("created_at", { ascending: false });

    if (dbError) throw dbError;

    if (!wines || wines.length === 0) {
      return NextResponse.json({
        data: {
          headline: "Your cellar is currently empty.",
          picks: [],
          skips: [],
          fallback_advice:
            "Add a few bottles to your Wine Cellar first so I can pair from your shelf.",
        } satisfies SommelierResponse,
      });
    }

    const compactCellar = (wines as Wine[]).map((w) => ({
      id: w.id,
      name: `${w.winery} – ${w.cuvee}${w.vintage ? ` (${w.vintage})` : ""}`,
      style: w.style,
      region: `${w.region}, ${w.country}`,
      grapes: w.grapes,
      abv: w.abv,
      price_paid_nis: w.price_paid_nis,
      retail_price_nis: w.retail_price_nis,
      vivino_rating: w.vivino_rating,
      quantity: w.quantity,
      serving_temp_c: w.serving_temp_c,
      aeration_minutes: w.aeration_minutes,
      aroma: w.aroma,
      palate: w.palate,
      background: w.background,
      user_personal_rating: w.personal_rating,
      user_personal_notes: w.personal_notes,
    }));

    const prompt = `You are a sharp, candid personal sommelier advising the user exclusively from the bottles currently in stock in their cellar JSON below.

User Request: "${query.trim()}"

Cellar Inventory (ONLY recommend wine_ids from this list):
${JSON.stringify(compactCellar)}

Rules:
1. Evaluate food chemistry (acidity, fat, salt, spice, weight), ambient weather/temperature if mentioned, soft budget constraints (treat "around 50 nis" flexibly, e.g., up to ~55-60 NIS if VFM is exceptional, while noting exact price paid), Vivino rating, VFM (price_paid_nis vs retail_price_nis), and any past user_personal_rating / notes.
2. Pick the top 1 to 2 best matching bottles in "picks" using their exact "id" as "wine_id".
3. In "reasoning", explain concisely why the wine's acidity, tannins, body, and flavor profile fit the meal/occasion (and mention price paid / VFM).
4. In "serving_cue", give concrete prep instructions (e.g., "Chill in the fridge for 25 mins to 9°C" or "Open 30 mins before dinner").
5. In "skips", list 1 to 2 tempting bottles in their cellar that would clash with this meal/weather and briefly explain why.
6. If zero bottles fit well, still pick the closest option or explain clearly in "fallback_advice".
7. Respond strictly in English.`;

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
      contents: prompt,
      config: {
        temperature: 0.3,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING },
            picks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  wine_id: { type: Type.STRING },
                  rank: { type: Type.INTEGER },
                  match_badge: { type: Type.STRING },
                  reasoning: { type: Type.STRING },
                  serving_cue: { type: Type.STRING },
                },
                required: [
                  "wine_id",
                  "rank",
                  "match_badge",
                  "reasoning",
                  "serving_cue",
                ],
              },
            },
            skips: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  wine_id: { type: Type.STRING },
                  wine_name: { type: Type.STRING },
                  reason: { type: Type.STRING },
                },
                required: ["wine_id", "wine_name", "reason"],
              },
            },
            fallback_advice: { type: Type.STRING },
          },
          required: ["headline", "picks", "skips"],
        },
      },
    });

    if (!response.text) {
      throw new Error("Empty response from sommelier");
    }

    const parsed = JSON.parse(response.text) as SommelierResponse;
    return NextResponse.json({ data: parsed });
  } catch (error) {
    console.error("Sommelier error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to get pairing",
      },
      { status: 500 }
    );
  }
}