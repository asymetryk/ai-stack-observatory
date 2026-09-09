import { AppShell } from "@/components/app-shell";
import { MyStack } from "@/components/observatory-stack";
import { PageHeading } from "@/components/observatory-ui";

export default async function StackPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  return <AppShell current="/stack"><PageHeading title="My Stack">Your persisted inventory, decisions and personal preferences. Current use, previous use and tools under consideration are separate records of intent — never inferred installation.</PageHeading><MyStack initialView={view} /></AppShell>;
}
