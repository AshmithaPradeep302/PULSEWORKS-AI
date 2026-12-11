import { GoogleGenAI } from "@google/genai";

export async function analyzeContent(content) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY must be configured");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: content
  });
  return response.text;
}
