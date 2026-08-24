import { DEFAULT_WEIGHTS } from "@ai-stack-observatory/core";
import { AppShell } from "@/components/app-shell";

export default function SettingsPage() {
  return (
    <AppShell current="/settings">
      <h1 className="text-xl font-semibold">Settings</h1>
      <section className="mt-6 max-w-xl rounded-lg border border-line bg-panel p-4 text-sm">
        <h2 className="font-semibold">API keys</h2>
        <p className="mt-2 text-muted">
          Generate a key for MCP and the <code>observatory</code> CLI. Demo mode accepts{" "}
          <code>aso_demo</code>.
        </p>
        <input
          readOnly
          value="aso_demo"
          className="mt-3 h-10 w-full rounded-md border border-line bg-bg px-3"
        />
      </section>
      <section className="mt-4 max-w-xl rounded-lg border border-line bg-panel p-4 text-sm">
        <h2 className="font-semibold">Scoring weights</h2>
        <ul className="mt-3 space-y-1 text-muted">
          {Object.entries(DEFAULT_WEIGHTS).map(([k, v]) => (
            <li key={k} className="flex justify-between">
              <span>{k}</span>
              <span>{v}</span>
            </li>
          ))}
        </ul>
      </section>
    </AppShell>
  );
}
