"use client";

import { AppShell } from "@/components/app-shell";
import { CopilotChat } from "@/components/copilot-chat";

export default function CopilotPage() {
  return (
    <AppShell current="/copilot">
      <div className="flex min-h-0 flex-1 flex-col">
        <h1 className="text-balance text-xl font-semibold">AI Copilot</h1>
        <p className="mt-1 max-w-3xl text-pretty text-sm text-muted">
          Grounded in the operator overlay and your notes. Ask a question, or add / edit / remove notes and stack statuses from here.
        </p>
        <div className="mt-4 flex min-h-0 flex-1 flex-col">
          <CopilotChat context={{ path: "/copilot" }} variant="page" inputId="copilot-q" />
        </div>
      </div>
    </AppShell>
  );
}
