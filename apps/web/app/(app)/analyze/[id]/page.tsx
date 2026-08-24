import { redirect } from "next/navigation";

export default async function AnalyzeIdPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/analyze?url=https://github.com/example/${id}`);
}
