import { RELATIONSHIPS, STACK, TECHNOLOGIES } from "@ai-stack-observatory/core";
import { StackMap } from "@/components/stack-map";

export default function MapPage() {
  return <StackMap stack={STACK} catalog={TECHNOLOGIES} relationships={RELATIONSHIPS} />;
}
