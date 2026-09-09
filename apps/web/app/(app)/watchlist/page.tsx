import { AppShell } from "@/components/app-shell";
import { MyStack } from "@/components/observatory-stack";
import { PageHeading } from "@/components/observatory-ui";

export default function WatchlistPage() {
  return <AppShell current="/watchlist"><PageHeading title="Watchlist">Keep open questions and conditions to revisit. Meaningful assessment changes flag saved decisions for review; refreshing a tool does not silently overwrite your decision.</PageHeading><MyStack watchlist /></AppShell>;
}
