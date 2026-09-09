import { getRepository, ObservatoryError } from "@ai-stack-observatory/core";
import { apiResponse } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, context: { params: Promise<{ id: string }> }) {
  return apiResponse(async () => {
    const { id } = await context.params;
    const repository = getRepository();
    const entry = repository.getEntry(id);
    if (!entry) throw new ObservatoryError("not_found", "Catalog entry not found", 404);
    const decision = repository.getDecisions().find(item => item.technologyId === id) ?? null;
    return { entry, history: repository.getHistory(id), decision, needsReevaluation: !!decision && decision.basedOnRevision !== entry.revision };
  });
}
