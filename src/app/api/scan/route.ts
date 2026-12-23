import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@/lib/supabase/server";
import type { ScanResult } from "@/types/wine";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

function extractJsonObject(raw: string): ScanResult {
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error("Model did not return a JSON object");
  }
  return JSON.parse(cleaned.slice(start, end + 1)) as ScanResult;
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { imageBase64, mimeType, rawText } = body as {
      imageBase64?: string;
      mimeType?: string;
      rawText?: string;
    };

    if (!imageBase64 && !rawText?.trim()) {
      return NextResponse.json(
        { error: "Provide either a bottle image or wine description text." },
        { status: 400 }
      );
    }

    const prompt = `You are a Master Sommelier and wine data parser.
Analyze the provided wine bottle image OR online store listing text (which may be in Hebrew or English, including Israeli wines).
Use Google Search to verify the exact wine details and find its real Vivino community rating (on a 1.0–5.0 scale). If no reliable Vivino score is found, set "vivino_rating" to null—never guess or fabricate a score.

All output text MUST be written in clear, natural English.
If store text includes Israeli prices in NIS (₪), extract "price_paid_nis" (the discounted/sale price) and "retail_price_nis" (the shelf/original price); otherwise set them to null.

Return ONLY a valid JSON object (no markdown fences, no commentary) matching this exact schema:
{
  "winery": "Producer / Winery name in English",
  "cuvee": "Wine name / Cuvée / Varietal label in English",
  "vintage": 2022,
  "style": "Red | White | Rosé | Sparkling | Orange | Dessert",
  "region": "Appellation / Sub-region (e.g., Judean Hills, Upper Galilee, Douro DOC)",
  "country": "Country in English",
  "grapes": ["Grape 1", "Grape 2"],
  "abv": 13.5,
  "price_paid_nis": null,
  "retail_price_nis": null,
  "vivino_rating": 4.1,
  "serving_temp_c": "16-17",
  "aeration_minutes": 30,
  "aroma": ["note 1", "note 2", "note 3", "note 4"],
  "palate": ["body/acidity/tannin/flavor descriptor 1", "descriptor 2", "descriptor 3"],
  "background": "Concise 2-3 sentence summary of the winery, terroir, and winemaking style."
}`;

    const contents: Array<
      string | { inlineData: { data: string; mimeType: string } }
    > = [prompt];

    if (imageBase64 && mimeType) {
      contents.push({
        inlineData: {
          data: imageBase64,
          mimeType,
        },
      });
    }

    if (rawText?.trim()) {
      contents.push(`Store / Bottle Text:\n${rawText.trim()}`);
    }

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
      contents,
      config: {
        tools: [{ googleSearch: {} }],
        temperature: 0.2,
      },
    });

    if (!response.text) {
      throw new Error("Empty response from Gemini");
    }

    const parsed = extractJsonObject(response.text);
    return NextResponse.json({ data: parsed });
  } catch (error) {
    console.error("Scan error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to analyze wine",
      },
      { status: 500 }
    );
  }
}