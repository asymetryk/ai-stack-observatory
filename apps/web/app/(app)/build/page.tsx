import { AppShell } from "@/components/app-shell";
import { BuildStack } from "@/components/observatory-build";
import { PageHeading } from "@/components/observatory-ui";

export default function BuildPage() {
  return <AppShell current="/build"><PageHeading title="Build a stack">Start with the job. Add only what it needs.</PageHeading><BuildStack /></AppShell>;
}
