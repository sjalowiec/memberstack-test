import { escapeHtml } from "../email/escapeHtml";
import { readResendConfig, resolveContactFromAddress, type ResendConfig } from "../email/resendConfig";

/** Same inbox the contact form notifies. */
export const CONTACT_NOTIFICATION_RECIPIENT = "sue@knititnow.com";

export type ContactNotificationEmail = {
  subject: string;
  text: string;
  html: string;
  replyTo: string;
};

export function buildContactNotificationEmail(input: {
  subject: string;
  text: string;
  replyTo: string;
}): ContactNotificationEmail {
  const html = `<div style="white-space:pre-wrap;">${escapeHtml(input.text)}</div>`;
  return {
    subject: input.subject,
    text: input.text,
    html,
    replyTo: input.replyTo,
  };
}

export async function sendContactNotificationEmail(
  email: ContactNotificationEmail,
  options: {
    fetchImpl?: typeof fetch;
    config?: ResendConfig | null;
  } = {},
): Promise<{ ok: true } | { ok: false; error: string }> {
  const config = options.config === undefined ? readResendConfig() : options.config;
  if (!config) {
    const from = resolveContactFromAddress();
    if (!from.ok) return { ok: false, error: from.reason };
    return { ok: false, error: "RESEND_API_KEY is missing. Notification was not sent." };
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  try {
    const response = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: config.fromAddress,
        to: CONTACT_NOTIFICATION_RECIPIENT,
        subject: email.subject,
        text: email.text,
        html: email.html,
        reply_to: email.replyTo,
      }),
    });
    if (!response.ok) {
      return { ok: false, error: `Resend API error ${response.status}` };
    }
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Resend request failed",
    };
  }
}
