import { GoogleGenerativeAI } from "@google/generative-ai";

export const DEFAULT_MODEL =
  process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";

/**
 * Built per request rather than at module scope so an empty `GEMINI_API_KEY`
 * never breaks `next build`.
 * @returns {GoogleGenerativeAI|null} `null` when the key is not configured.
 */
export function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  return new GoogleGenerativeAI(apiKey);
}

/**
 * Creates a generative model with system instruction + JSON response mode.
 * @param {GoogleGenerativeAI} client
 * @param {{ systemInstruction: string, temperature?: number }} options
 */
export function createPlanModel(client, { systemInstruction, temperature = 0.3 }) {
  return client.getGenerativeModel({
    model: DEFAULT_MODEL,
    systemInstruction,
    generationConfig: {
      temperature,
      responseMimeType: "application/json",
    },
  });
}
