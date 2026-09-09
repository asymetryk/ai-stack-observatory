export function extractJsonObject(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const raw = (fenced?.[1] ?? text).trim();
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("LLM response was not JSON");
  return JSON.parse(raw.slice(start, end + 1)) as unknown;
}

export interface OmniRouteConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export function omnirouteConfig(): OmniRouteConfig | null {
  const apiKey = process.env.OMNIROUTE_API_KEY ?? "";
  if (!apiKey) return null;
  return {
    baseUrl: (process.env.OMNIROUTE_BASE_URL ?? "http://192.168.68.51:20129/v1").replace(/\/+$/, ""),
    apiKey,
    model: process.env.OMNIROUTE_MODEL ?? "minimax/MiniMax-M3",
  };
}
