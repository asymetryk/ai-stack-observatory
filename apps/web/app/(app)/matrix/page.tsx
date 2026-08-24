import { CATALOG } from "@ai-stack-observatory/core";
import { AppShell } from "@/components/app-shell";

const IDS = ["cursor", "codex", "opencode", "antigravity"] as const;
const CAPS = [
  "coding-agent",
  "mcp",
  "local-models",
  "background-agents",
  "cli",
  "ide",
  "multi-model",
] as const;

function cell(value: string | undefined) {
  if (value === "yes") return "✓";
  if (value === "partial") return "Partial";
  return "—";
}

export default function MatrixPage() {
  const cols = IDS.map((id) => CATALOG.find((t) => t.id === id)!);
  return (
    <AppShell current="/matrix">
      <h1 className="text-xl font-semibold">Capability Matrix</h1>
      <p className="mt-1 text-sm text-muted">Differences over similarities. Coding harness slice.</p>
      <table className="mt-6 w-full text-sm">
        <thead>
          <tr className="text-left text-muted">
            <th className="pb-3">Capability</th>
            {cols.map((c) => (
              <th key={c.id}>{c.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {CAPS.map((cap) => (
            <tr key={cap} className="border-t border-line">
              <td className="py-3 capitalize">{cap.replace(/-/g, " ")}</td>
              {cols.map((c) => (
                <td key={c.id} className="py-3">
                  {cell(c.capabilities[cap])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </AppShell>
  );
}
