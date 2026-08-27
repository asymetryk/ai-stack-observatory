import { DEFAULT_WEIGHTS, MCP_TOOL_SPECS } from "@ai-stack-observatory/core";
import { AppShell } from "@/components/app-shell";

const HTTP_SNIPPET = `{
  "mcpServers": {
    "ai-stack-observatory": {
      "url": "https://aos.tail21f530.ts.net/observatory/mcp",
      "headers": {
        "Authorization": "Bearer aso_demo"
      }
    }
  }
}`;

const STDIO_SNIPPET = `{
  "mcpServers": {
    "ai-stack-observatory": {
      "command": "pnpm",
      "args": ["observatory", "mcp"]
    }
  }
}`;

export default function SettingsPage() {
  return (
    <AppShell current="/settings">
      <h1 className="text-balance text-xl font-semibold">Settings</h1>
      <section className="mt-6 max-w-2xl rounded-lg border border-line bg-panel p-4 text-sm">
        <h2 className="font-semibold">MCP server</h2>
        <p className="mt-2 text-pretty text-muted">
          Streamable HTTP at this app’s <code>/mcp</code> route (includes{" "}
          <code>/observatory</code> in UAT). Cursor and Claude can add it as a
          remote MCP server. Demo auth is{" "}
          <code>Authorization: Bearer aso_demo</code>.
        </p>
        <label className="mt-3 block text-xs text-muted" htmlFor="mcp-demo-key">
          Demo API key
        </label>
        <input
          id="mcp-demo-key"
          readOnly
          value="aso_demo"
          className="mt-1 h-10 w-full rounded-md border border-line bg-bg px-3"
        />
        <label className="mt-4 block text-xs text-muted" htmlFor="mcp-http-snippet">
          Cursor remote URL (aos)
        </label>
        <textarea
          id="mcp-http-snippet"
          readOnly
          rows={12}
          value={HTTP_SNIPPET}
          className="mt-1 w-full resize-y rounded-md border border-line bg-bg px-3 py-2 font-mono text-xs leading-5"
        />
        <label className="mt-4 block text-xs text-muted" htmlFor="mcp-stdio-snippet">
          Local stdio
        </label>
        <textarea
          id="mcp-stdio-snippet"
          readOnly
          rows={9}
          value={STDIO_SNIPPET}
          className="mt-1 w-full resize-y rounded-md border border-line bg-bg px-3 py-2 font-mono text-xs leading-5"
        />
        <ul className="mt-4 space-y-1 text-muted">
          {MCP_TOOL_SPECS.map((tool) => (
            <li key={tool.name}>
              <span className="font-mono text-white">{tool.name}</span>
              <span className="text-muted"> — {tool.description}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-4 max-w-2xl rounded-lg border border-line bg-panel p-4 text-sm">
        <h2 className="font-semibold">Scoring weights</h2>
        <p className="mt-2 text-muted">Read-only overlay. Analyze uses these weights.</p>
        <ul className="mt-3 space-y-1 text-muted">
          {Object.entries(DEFAULT_WEIGHTS).map(([k, v]) => (
            <li key={k} className="flex justify-between tabular-nums">
              <span>{k}</span>
              <span>{v}</span>
            </li>
          ))}
        </ul>
      </section>
    </AppShell>
  );
}
