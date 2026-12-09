import { escapeHtml } from "../email/escapeHtml";
import {
  isResendTestingSender,
  readResendConfig,
  resendConfigError,
  RESEND_TESTING_FROM_MESSAGE,
  type ResendConfig,
} from "../email/resendConfig";

export const DAK_QUICK_START_PLAN_ID = "pln_dak-quick-start-vp4e0are";
export const DAK_ORDER_EMAIL_SUBJECT = "Your DesignaKnit download and license number";
export const DAK_DOWNLOAD_URL = "https://softbyte.co.uk/_dk9webinst/MiniSetup_D9_US.exe";
export const DAK_COURSE_URL = "https://learndesignaknit.com/courses/8/designaknit-quick-start";

export interface DakOrderEmailInput {
  firstName: string;
  version: string;
  licenseNumber: string;
}

export function buildDakOrderEmailText(input: DakOrderEmailInput): string {
  return [
    `Hello ${input.firstName}`,
    "",
    `Thank you for your order for ${input.version}`,
    "",
    "Here is the download link.",
    "",
    DAK_DOWNLOAD_URL,
    "",
    "If you have any questions about the download, please contact tech support at knitcraft@knitcraft.com",
    "",
    "An official proof of ownership certificate will be mailed to you. This certificate will also have the link address for your download. Please do not lose or dispose of this certificate. You will need to complete the bottom portion and return to Knitcraft Inc. in order to register your software. Any unregistered licenses will not qualify for future upgrade prices.",
    "",
    "License Number:",
    "",
    `  ${input.licenseNumber}`,
    "",
    'I\'ve added our Course "DAK Quick Start" to your library at LearnDesignaKnit',
    "",
    DAK_COURSE_URL,
    "",
    "Use your knit it now login to access the course",
    "",
    "The course will give you a good overview of what DAK can do for your knitting.",
    "",
    "Please let me know if you have any questions.",
  ].join("\n");
}

export function dakOrderEmailHtml(text: string): string {
  const html = escapeHtml(text).replace(/https?:\/\/[^\s<]+/g, (url) => `<a href="${url}">${url}</a>`);
  return `<div>${html.replaceAll("\n", "<br>\n")}</div>`;
}

export function buildDakOrderEmail(input: DakOrderEmailInput): {
  subject: string;
  text: string;
  html: string;
} {
  const text = buildDakOrderEmailText(input);
  return {
    subject: DAK_ORDER_EMAIL_SUBJECT,
    text,
    html: dakOrderEmailHtml(text),
  };
}

export type SendDakOrderEmailResult =
  | { ok: true; providerId: string | null }
  | { ok: false; error: string };

type SendOptions = {
  fetchImpl?: typeof fetch;
  config?: ResendConfig | null;
};

export async function sendDakOrderDeliveryEmail(
  input: { to: string; subject: string; text: string },
  options: SendOptions = {},
): Promise<SendDakOrderEmailResult> {
  const config = options.config === undefined ? readResendConfig() : options.config;
  if (!config || isResendTestingSender(config.fromAddress)) {
    const error = !config
      ? options.config === undefined
        ? (resendConfigError() ?? "Email service is not configured. The delivery email was not sent.")
        : "Email service is not configured. The delivery email was not sent."
      : RESEND_TESTING_FROM_MESSAGE;
    return { ok: false, error };
  }

  const subject = input.subject.trim();
  const text = input.text.trim();
  if (!input.to.trim() || !subject || !text) {
    return { ok: false, error: "The email subject and message are required. The delivery email was not sent." };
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
        to: input.to,
        subject,
        text,
        html: dakOrderEmailHtml(text),
      }),
    });
    if (!response.ok) {
      const errText = await response.text();
      return {
        ok: false,
        error: `Email service returned ${response.status}. ${errText}`.slice(0, 500),
      };
    }
    let providerId: string | null = null;
    try {
      const body = (await response.json()) as { id?: unknown };
      providerId = typeof body.id === "string" ? body.id : null;
    } catch {
      providerId = null;
    }
    return { ok: true, providerId };
  } catch (error) {
    const messageText = error instanceof Error ? error.message : String(error);
    return { ok: false, error: messageText };
  }
}
