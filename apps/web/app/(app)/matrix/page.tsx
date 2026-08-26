import { CATALOG } from "@ai-stack-observatory/core";
import { AppShell } from "@/components/app-shell";

const DEFAULT_IDS = ["cursor", "codex", "opencode", "antigravity"] as const;
const CAPS = [
  "coding-agent",
  "mcp",
  "local-models",
  "background-agents",
  "cli",
  "ide",
  "multi-model",
  "memory",
  "api",
] as const;

function cell(value: string | undefined) {
  if (value === "yes") return "✓";
  if (value === "partial") return "Partial";
  return "—";
}

export default async function MatrixPage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  const params = await searchParams;
  const requested = (params.ids ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  const ids = requested.length ? requested : [...DEFAULT_IDS];
  const cols = ids
    .map((id) => CATALOG.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));
  const harnessSlice = cols.every((c) => c.categories.includes("coding-harness"));

  return (
    <AppShell current="/matrix">
      <h1 className="text-xl font-semibold">Capability Matrix</h1>
      <p className="mt-1 text-sm text-muted">
        {harnessSlice
          ? "Differences over similarities. Coding / work harness slice — not agentic runtimes."
          : `Comparison for ${cols.map((c) => c.name).join(", ") || "selected tools"}.`}
      </p>
      {cols.length === 0 ? (
        <p className="mt-6 text-sm text-muted">No catalog items matched those ids.</p>
      ) : (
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
      )}
    </AppShell>
  );
}
