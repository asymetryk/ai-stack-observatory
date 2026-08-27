import { RELATIONSHIPS, TECHNOLOGIES } from "@ai-stack-observatory/core";
import { StackMap } from "@/components/stack-map";
import { loadLiveStack } from "@/lib/notes-store";

export const dynamic = "force-dynamic";

export default async function MapPage() {
  const stack = await loadLiveStack();
  return <StackMap stack={stack} catalog={TECHNOLOGIES} relationships={RELATIONSHIPS} />;
}
