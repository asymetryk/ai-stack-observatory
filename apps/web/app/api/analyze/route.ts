import { analyzeRepository, ObservatoryError } from "@ai-stack-observatory/core";
import { apiResponse, requestObject } from "@/lib/api-response";

export const maxDuration = 180;

export async function POST(req: Request) {
  return apiResponse(async () => {
    const body = await requestObject(req);
    if (typeof body.url !== "string") throw new ObservatoryError("invalid_input", "GitHub URL is required");
    return { entry: await analyzeRepository(body.url) };
  });
}
