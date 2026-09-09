import { AppShell } from "@/components/app-shell";
import { ExploreCatalog, RepositoryIntake } from "@/components/observatory-explore";
import { PageHeading } from "@/components/observatory-ui";

export default async function AnalyzePage({ searchParams }: { searchParams: Promise<{ url?: string }> }) {
  const { url } = await searchParams;
  return <AppShell current="/analyze"><PageHeading title="Analyze a repository">Fetch primary documentation and save a reusable assessment. General evidence stays separate from personalized advice.</PageHeading><RepositoryIntake initialUrl={url} /><ExploreCatalog /></AppShell>;
}
