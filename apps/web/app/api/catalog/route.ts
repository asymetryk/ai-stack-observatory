import { ingestRepository, searchCatalog, ObservatoryError } from "@ai-stack-observatory/core";
import { apiResponse, requestObject } from "@/lib/api-response";

export const dynamic = "force-dynamic";
export const maxDuration = 180;

export async function GET(req: Request) {
  return apiResponse(() => {
    const params = new URL(req.url).searchParams;
    const entries = searchCatalog(params.get("q") ?? undefined, params.get("category") ?? undefined);
    return { entries };
  });
}

export async function POST(req: Request) {
  return apiResponse(async () => {
    const body = await requestObject(req);
    if (typeof body.url !== "string") throw new ObservatoryError("invalid_input", "GitHub URL is required");
    return { entry: await ingestRepository(body.url) };
  });
}
