import "server-only";
import { currentUser } from "../auth";
import { getProposal, proposalView } from "../proposals";
import { renderPdfs } from "./pdf";
import { cbaFileName, deckFileName } from "./names";

export async function pdfResponse(req: Request, ref: string, kind: "cba" | "deck"): Promise<Response> {
  const user = await currentUser();
  if (!user) return new Response("Please sign in.", { status: 401 });
  const p = await getProposal(ref, user);
  if (!p) return new Response("Not found.", { status: 404 });
  const view = await proposalView(p);
  const out = await renderPdfs(view, { [kind]: true });
  const pdf = out[kind]!;
  const name = kind === "cba" ? cbaFileName(view) : deckFileName(view);
  const inline = new URL(req.url).searchParams.get("inline") === "1";
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
