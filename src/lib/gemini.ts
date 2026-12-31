import { GoogleGenAI, type GenerateContentParameters } from "@google/genai";

// Tried in order. The timeouts must add up to less than the routes' maxDuration (60s).
const MODELS = [
  { model: process.env.GEMINI_MODEL || "gemini-3.8-flash", timeout: 20_000 },
  { model: "gemini-3.5-flash-lite", timeout: 14_000 },
  { model: "gemini-3.1-flash-lite", timeout: 14_000 },
].filter(
  (entry, index, all) =>
    all.findIndex((other) => other.model === entry.model) === index
);

const BUSY_MESSAGE =
  "Google's AI is overloaded or your free limit is used up. Please try again in a few minutes.";

function isTemporary(error: unknown): boolean {
  const status = (error as { status?: unknown } | null)?.status;
  // No HTTP status means a timeout or a network failure.
  if (typeof status !== "number") return true;
  return status === 404 || status === 408 || status === 429 || status >= 500;
}

/** Requests JSON from Gemini, moving to a backup model when one is unavailable. */
export async function generateJson<T>(
  params: Omit<GenerateContentParameters, "model">
): Promise<T> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

  for (const { model, timeout } of MODELS) {
    try {
      const response = await ai.models.generateContent({
        ...params,
        model,
        config: {
          ...params.config,
          responseMimeType: "application/json",
          // The SDK otherwise retries an overloaded model for a long time.
          httpOptions: { timeout, retryOptions: { attempts: 1 } },
        },
      });
      if (!response.text) throw new Error("Empty response");
      return JSON.parse(response.text) as T;
    } catch (error) {
      if (!isTemporary(error)) throw error;
      console.warn(
        `Gemini model ${model} unavailable:`,
        error instanceof Error ? error.message : error
      );
    }
  }

  throw new Error(BUSY_MESSAGE);
}
