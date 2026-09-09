import { getRepository } from "@ai-stack-observatory/core";
import { StackMap } from "@/components/stack-map";

export const dynamic = "force-dynamic";

export default function MapPage() {
  const repository = getRepository();
  const relationships = new Map(repository.getPlans().flatMap((plan) => plan.connections).map((relation) => [`${relation.fromId}:${relation.kind}:${relation.toId}`, relation]));
  return <StackMap stack={repository.getStack()} catalog={repository.listEntries()} relationships={[...relationships.values()]} />;
}
