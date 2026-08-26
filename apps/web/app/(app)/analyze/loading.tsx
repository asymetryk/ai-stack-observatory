import { AppShell } from "@/components/app-shell";

export default function AnalyzeLoading() {
  return (
    <AppShell current="/analyze">
      <h1 className="text-xl font-semibold">Should I care?</h1>
      <p className="mt-4 text-sm text-muted" role="status">
        Reading the GitHub repo and comparing it to your stack…
      </p>
    </AppShell>
  );
}
