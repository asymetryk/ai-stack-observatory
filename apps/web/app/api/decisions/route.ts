import { getRepository } from "@ai-stack-observatory/core";
import { apiResponse, requestObject, toolResponse } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET() {
  return apiResponse(() => ({ decisions: getRepository().getDecisions() }));
}

export async function POST(req: Request) {
  return apiResponse(async () => toolResponse("save_decision", await requestObject(req)));
}
