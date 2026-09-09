import { MCP_TOOL_SPECS } from "@ai-stack-observatory/core";
import { AppShell } from "@/components/app-shell";
import { headers } from "next/headers";
import { withBasePath } from "@/lib/base-path";


const STDIO_SNIPPET = `{
  "mcpServers": {
    "ai-stack-observatory": {
      "command": "pnpm",
      "args": ["observatory", "mcp"]
    }
  }
}`;

export default async function SettingsPage() {
  const incoming = await headers();
  const protocol = incoming.get("x-forwarded-proto") === "https" ? "https" : "http";
  const host = incoming.get("x-forwarded-host") ?? incoming.get("host");
  const endpoint = host ? `${protocol}://${host}${withBasePath("/mcp")}` : withBasePath("/mcp");
  const httpSnippet = JSON.stringify({ mcpServers: { "ai-stack-observatory": { url: endpoint, headers: { Authorization: "Bearer aso_demo" } } } }, null, 2);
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
          Remote URL (this instance)
        </label>
        <textarea
          id="mcp-http-snippet"
          readOnly
          rows={12}
          value={httpSnippet}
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
        <h2 className="font-semibold">Evidence & decision policy</h2>
        <p className="mt-2 leading-6 text-muted">Catalog facts distinguish documented claims, measured findings, inference and unknown. Unknown does not mean unsupported. Source URLs and check dates remain attached to assessments; shared protocols do not prove drop-in compatibility.</p>
        <p className="mt-3 leading-6 text-muted">My Stack stores explicit usage, operator notes and personal preferences. Recommendations and conditions to revisit are separate saved decisions, tied to a catalog revision. No confidence, overlap or performance percentages are fabricated.</p>
        <p className="mt-3 leading-6 text-muted">The website, MCP and CLI use the same persistent catalog and stack records. Greenfield planning requires the configured intelligence backend; an unavailable backend produces a visible error, not a fallback plan.</p>
      </section>
    </AppShell>
  );
}
