import { slugify } from "../format";
import type { ProposalView } from "../view";

export function cbaFileName(v: ProposalView) {
  return `Vision-APGC-CBA-${slugify(v.client_name)}-${slugify(v.site_name)}-${v.meeting_date_iso}.pdf`;
}
export function deckFileName(v: ProposalView) {
  return `Vision-APGC-Proposal-${slugify(v.client_name)}-${slugify(v.site_name)}-${v.meeting_date_iso}.pdf`;
}
