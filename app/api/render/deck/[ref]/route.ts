import { pdfResponse } from "@/lib/render/route";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ ref: string }> }) {
  return pdfResponse(req, (await params).ref, "deck");
}
