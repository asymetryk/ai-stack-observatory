import { getRepository, getWatchlist } from "@ai-stack-observatory/core";
import { apiResponse, requestObject, toolResponse } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET() {
  return apiResponse(() => {
    const repository = getRepository();
    return { stack: repository.getStack(), entries: repository.listEntries(), decisions: repository.getDecisions(), watchlist: getWatchlist() };
  });
}

export async function PATCH(req: Request) {
  return apiResponse(async () => toolResponse("set_stack_item", await requestObject(req)));
}
