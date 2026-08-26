import {
  handleMcpDelete,
  handleMcpGet,
  handleMcpOptions,
  handleMcpPost,
} from "@/lib/mcp-http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS() {
  return handleMcpOptions();
}

export function GET(req: Request) {
  return handleMcpGet(req);
}

export function POST(req: Request) {
  return handleMcpPost(req);
}

export function DELETE(req: Request) {
  return handleMcpDelete(req);
}
