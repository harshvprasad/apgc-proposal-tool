import "server-only";
import type { ProposalView } from "./view";
import type { SessionUser } from "./auth";

export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY);
}

export function emailFrom() {
  return process.env.EMAIL_FROM || "proposals@vhsindia.com";
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function emailContent(v: ProposalView, agent: SessionUser) {
  const subject = `APGC proposal for ${v.site_name} – Vision Hygiene Systems`;
  const bullets = [
    `Annual saving: ${v.annual_saving_inr} (years 1–2)`,
    `Site payback: ${v.site_payback_display}`,
    `Water saved: ${v.water_saved_display} a year`,
  ];
  const contact = "Vision Hygiene Systems Pvt. Ltd. · info@vhsindia.com · +91 99877 68507";
  const text = [
    `Dear ${v.client_name} team,`,
    "",
    `Thank you for your time. Here is what switching to APGC taps and urinal flushers would mean for ${v.site_name}, based on our field survey of ${v.total_units} fixtures:`,
    "",
    ...bullets.map((b) => `• ${b}`),
    "",
    "The cost-benefit analysis and the proposal deck are attached as PDFs. Figures exclude GST.",
    "",
    "Regards,",
    agent.name,
    contact,
  ].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:#1C2126">
<p>Dear ${esc(v.client_name)} team,</p>
<p>Thank you for your time. Here is what switching to APGC taps and urinal flushers would mean for ${esc(v.site_name)}, based on our field survey of ${esc(v.total_units)} fixtures:</p>
<ul>${bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>
<p>The cost-benefit analysis and the proposal deck are attached as PDFs. Figures exclude GST.</p>
<p>Regards,<br>${esc(agent.name)}<br><span style="color:#6B6F74">${esc(contact)}</span></p></div>`;
  return { subject, text, html };
}

export async function sendProposalEmail(opts: {
  to: string[];
  replyTo: string;
  subject: string;
  text: string;
  html: string;
  attachments: { filename: string; content: Buffer }[];
}): Promise<{ id?: string; error?: string }> {
  const { Resend } = await import("resend");
  const resend = new Resend(process.env.RESEND_API_KEY);
  const { data, error } = await resend.emails.send({
    from: `Vision Hygiene Systems <${emailFrom()}>`,
    to: opts.to,
    replyTo: opts.replyTo,
    subject: opts.subject,
    text: opts.text,
    html: opts.html,
    attachments: opts.attachments.map((a) => ({ filename: a.filename, content: a.content })),
  });
  if (error) return { error: error.message };
  return { id: data?.id };
}
