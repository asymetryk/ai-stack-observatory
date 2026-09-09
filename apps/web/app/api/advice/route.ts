import { apiResponse, requestObject, toolResponse } from "@/lib/api-response";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: Request) {
  return apiResponse(async () => toolResponse("get_recommendation", await requestObject(req)));
}
