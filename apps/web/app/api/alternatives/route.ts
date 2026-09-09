import { findAlternatives, ObservatoryError } from "@ai-stack-observatory/core";
import { apiResponse, requestObject } from "@/lib/api-response";

export const dynamic = "force-dynamic";
export const maxDuration = 180;

export async function POST(req: Request) {
  return apiResponse(async () => {
    const body = await requestObject(req);
    if (typeof body.id !== "string" || !body.id) throw new ObservatoryError("invalid_input", "Catalog id is required");
    return { alternatives: await findAlternatives(body.id) };
  });
}
