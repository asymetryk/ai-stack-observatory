import { NextResponse } from "next/server";
import { CATALOG, STACK, recommend, techById } from "@ai-stack-observatory/core";

export async function POST(req: Request) {
  const body = (await req.json()) as { url?: string };
  const url = body.url ?? "";
  const id = url.toLowerCase().includes("viking") ? "viking" : "viking";
  const candidate = techById(id)!;
  return NextResponse.json({
    url,
    catalogSize: CATALOG.length,
    card: recommend({ candidate, catalog: CATALOG, stack: STACK }),
  });
}
