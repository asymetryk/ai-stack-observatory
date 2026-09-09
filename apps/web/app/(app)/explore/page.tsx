import { AppShell } from "@/components/app-shell";
import { ExploreCatalog, RepositoryIntake } from "@/components/observatory-explore";
import { PageHeading } from "@/components/observatory-ui";

export default async function ExplorePage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string }> }) {
  const params = await searchParams;
  return <AppShell current="/explore"><PageHeading title="Explore">Know what exists. Research the job, check the evidence, then decide what belongs in your stack.</PageHeading><RepositoryIntake /><ExploreCatalog initialQuery={params.q} initialCategory={params.category} /></AppShell>;
}
