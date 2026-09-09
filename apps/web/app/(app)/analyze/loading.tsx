import { AppShell } from "@/components/app-shell";

export default function AnalyzeLoading() {
  return (
    <AppShell current="/analyze">
      <h1 className="text-xl font-semibold">Analyze a repository</h1>
      <p className="mt-4 text-sm text-muted" role="status">
        Loading the repository workspace…
      </p>
    </AppShell>
  );
}
