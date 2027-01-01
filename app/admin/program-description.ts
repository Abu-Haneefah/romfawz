"use server";

import { z } from "zod";
import { requireSuperAdmin } from "@/lib/admin";

const inputSchema = z.object({
  title: z.string().trim().min(4).max(160),
  type: z.enum(["hajj", "umrah", "hotel", "visa", "other"]),
  inclusions: z.string().max(2000),
});

type GeminiModel = { name?: string; supportedGenerationMethods?: string[] };
type GeminiResult = { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };

async function availableFlashModels(key: string) {
  const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000", {
    headers: { "x-goog-api-key": key },
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) return [];
  const data = await response.json() as { models?: GeminiModel[] };
  return (data.models || [])
    .filter((model) => model.supportedGenerationMethods?.includes("generateContent"))
    .map((model) => model.name?.replace(/^models\//, "") || "")
    .filter((name) => /^gemini-[0-9.]+-flash(?:-lite)?$/.test(name))
    .sort((a, b) => Number(b.includes("flash-lite")) - Number(a.includes("flash-lite")) || b.localeCompare(a, undefined, { numeric: true }));
}

export async function generateProgramDescription(input: unknown) {
  await requireSuperAdmin();
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, message: "Enter a program title and type first." };
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return { ok: false as const, message: "Gemini is not configured. Add GEMINI_API_KEY to the server environment." };
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.1-flash-lite";
  if (!/^[a-zA-Z0-9._-]+$/.test(model)) return { ok: false as const, message: "The Gemini model configuration is invalid." };
  try {
    const generate = (modelName: string) => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: `Write a concise, welcoming description for a Romfawz travel program, 60 to 100 words. Use only the supplied facts. Do not invent dates, prices, visa guarantees, hotels or services. Return only the description as plain text. Program details: ${JSON.stringify(parsed.data)}` }] }],
        generationConfig: { maxOutputTokens: 350 },
      }),
      signal: AbortSignal.timeout(30000),
    });
    let response = await generate(model);
    if (response.status === 404) {
      const alternatives = await availableFlashModels(key);
      const alternative = alternatives.find((name) => name !== model);
      if (alternative) response = await generate(alternative);
    }
    if (!response.ok) {
      const messages: Record<number, string> = {
        400: "Gemini rejected the request. Check the API key and model configuration.",
        401: "Gemini could not authenticate the API key.",
        403: "Gemini denied access. Check the API key’s project and model permissions.",
        404: "No available Gemini Flash model could generate content for this key. Check the model list and API project in Google AI Studio.",
        429: "Gemini’s quota or rate limit was reached. Check your quota or try again later.",
        503: "Gemini is temporarily unavailable. Please try again shortly.",
      };
      return { ok: false as const, message: messages[response.status] || `Gemini returned HTTP ${response.status}. Please try again.` };
    }
    const result = await response.json() as GeminiResult;
    const description = result.candidates?.[0]?.content?.parts?.filter((part) => !part.thought).map((part) => part.text || "").join("").trim();
    if (!description || description.length < 20) return { ok: false as const, message: "Gemini returned no usable description. Please try again." };
    return { ok: true as const, description: description.slice(0, 3000) };
  } catch {
    return { ok: false as const, message: "Could not reach Gemini. Please try again." };
  }
}
