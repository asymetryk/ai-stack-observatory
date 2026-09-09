import { getRepository } from "@ai-stack-observatory/core";
import { apiResponse, requestObject, toolResponse } from "@/lib/api-response";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function GET() {
  return apiResponse(() => ({ plans: getRepository().getPlans() }));
}

export async function POST(req: Request) {
  return apiResponse(async () => toolResponse("build_stack", await requestObject(req)));
}
