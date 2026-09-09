import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { ToolDetail } from "@/components/observatory-detail";

export default async function AnalyzeIdPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let catalogId: string;
  try {
    catalogId = decodeURIComponent(id);
  } catch {
    notFound();
  }
  return <AppShell current="/explore"><ToolDetail key={catalogId} id={catalogId} /></AppShell>;
}
