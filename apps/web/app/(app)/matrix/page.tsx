import { AppShell } from "@/components/app-shell";
import { CatalogComparison } from "@/components/observatory-compare";
import { PageHeading } from "@/components/observatory-ui";

export default async function MatrixPage({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const { ids } = await searchParams;
  const selected = [...new Set((ids ?? "").split(",").map((id) => id.trim()).filter(Boolean))];
  return <AppShell current="/matrix"><PageHeading title="Compare tools">Differences over similarities. Relevant criteria, source-backed facts and visible unknowns — not a stars leaderboard.</PageHeading><CatalogComparison key={selected.join(",")} ids={selected} /></AppShell>;
}
