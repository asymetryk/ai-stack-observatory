import { compareCatalog, ObservatoryError } from "@ai-stack-observatory/core";
import { apiResponse } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return apiResponse(() => {
    const ids = new URL(req.url).searchParams.get("ids")?.split(",").map(id => id.trim()).filter(Boolean) ?? [];
    if (ids.length < 2 || ids.length > 6) throw new ObservatoryError("invalid_input", "Select between two and six catalog entries");
    return compareCatalog(ids);
  });
}
