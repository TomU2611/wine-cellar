import { NextResponse } from "next/server";
import { Type } from "@google/genai";
import { generateJson } from "@/lib/gemini";
import { createClient } from "@/lib/supabase/server";
import type { ScanResult } from "@/types/wine";

export const maxDuration = 60;

const scanSchema = {
  type: Type.OBJECT,
  properties: {
    winery: { type: Type.STRING },
    cuvee: { type: Type.STRING },
    vintage: { type: Type.INTEGER, nullable: true },
    style: {
      type: Type.STRING,
      enum: ["Red", "White", "Rosé", "Sparkling", "Orange", "Dessert"],
    },
    region: { type: Type.STRING },
    country: { type: Type.STRING },
    grapes: { type: Type.ARRAY, items: { type: Type.STRING } },
    abv: { type: Type.NUMBER, nullable: true },
    price_paid_nis: { type: Type.NUMBER, nullable: true },
    retail_price_nis: { type: Type.NUMBER, nullable: true },
    serving_temp_c: { type: Type.STRING },
    aeration_minutes: { type: Type.INTEGER },
    aroma: { type: Type.ARRAY, items: { type: Type.STRING } },
    palate: { type: Type.ARRAY, items: { type: Type.STRING } },
    background: { type: Type.STRING },
  },
  required: [
    "winery",
    "cuvee",
    "vintage",
    "style",
    "region",
    "country",
    "grapes",
    "abv",
    "price_paid_nis",
    "retail_price_nis",
    "serving_temp_c",
    "aeration_minutes",
    "aroma",
    "palate",
    "background",
  ],
};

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
Read winery, cuvee, vintage, ABV and prices only from the image or text. If one is not visible, use null (or an empty string for winery and cuvee)—never guess.
For style, region, country, grapes, serving advice, tasting notes and background, you may also use your knowledge of the wine, winery and grape. Leave out anything you are not confident about.

All output text MUST be written in clear, natural English.
If store text includes Israeli prices in NIS (₪), extract "price_paid_nis" (the discounted/sale price) and "retail_price_nis" (the shelf/original price); otherwise set them to null.

Field formats:
- winery: producer name in English
- cuvee: wine name, cuvée or varietal label in English
- region: appellation or sub-region (e.g., Judean Hills, Upper Galilee, Douro DOC)
- abv: percentage as a number (e.g., 13.5)
- serving_temp_c: Celsius range without a unit (e.g., "16-17")
- aeration_minutes: 0 if no decanting is needed
- aroma: about 4 short notes
- palate: about 3 short descriptors of body, acidity, tannin and flavor
- background: concise 2-3 sentence summary of the winery, terroir and winemaking style`;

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

    const parsed = await generateJson<ScanResult>({
      contents,
      config: {
        temperature: 0.2,
        responseSchema: scanSchema,
      },
    });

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