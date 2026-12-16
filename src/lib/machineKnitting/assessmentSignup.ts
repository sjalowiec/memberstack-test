/**
 * Optional Fit to Stitch results signup.
 * The server rebuilds the four replies, emails them with Resend, then records
 * the Knit It Now list opt-in and the machine-knitting-assessment tag.
 * Unsubscribed, bounced, and unconfirmed contacts are not subscribed again
 * and do not receive the assessment tag. This does not apply the weekly-tips
 * tag or the member welcome tag, and it does not start an automation.
 */

import {
  createActiveCampaignClient,
  getActiveCampaignConfig,
  getActiveCampaignKinListId,
  type ActiveCampaignClient,
  type ActiveCampaignListStatus,
} from "../activecampaign/client";
import {
  checkActiveCampaignSignupHostname,
  EMAIL_LIST_SIGNUP_EXPECTED_HOST,
} from "../email/emailListSignup";
import {
  EMAIL_LIST_SIGNUP_MAX_EMAIL,
  EMAIL_LIST_SIGNUP_MAX_FIRST_NAME,
} from "../email/emailListSignupShared";
import { readResendConfig, type ResendConfig } from "../email/resendConfig";
import {
  isValidEmailAddress,
  normalizeEmailAddress,
} from "../email/validateEmailAddress";
import {
  checkIpRateLimit,
  type IpRateLimitStore,
} from "../security/ipRateLimit";
import {
  assessmentChecklistUrl,
  assessmentQuestions,
  buildAssessmentResultsMessage,
  type AssessmentAnswers,
  type Q1,
  type Q2,
  type Q3,
  type Q4,
} from "./assessmentEmail";

export const ASSESSMENT_SIGNUP_TAG = "machine-knitting-assessment";

const CONSENT_PROTECTED_STATUSES: ReadonlySet<ActiveCampaignListStatus> = new Set([
  "unsubscribed",
  "bounced",
  "unconfirmed",
  "unknown",
]);

export const ASSESSMENT_SIGNUP_MESSAGES = {
  sent: "Check your email for these results and the checklist.",
  genericFailure: "We couldn’t send your results right now. Please try again in a moment.",
  missingFirstName: "Please enter your first name.",
  invalidEmail: "Please enter a valid email address.",
  fieldTooLong: "Please shorten your entries and try again.",
  invalidAnswers: "Choose an answer to each question.",
} as const;

export type AssessmentSignupBody = {
  firstName?: unknown;
  email?: unknown;
  q1?: unknown;
  q2?: unknown;
  q3?: unknown;
  q4?: unknown;
  "bot-field"?: unknown;
  botField?: unknown;
};

export type AssessmentSignupResult =
  | { ok: true; status: 200; message: string }
  | { ok: false; status: 400 | 429 | 500 | 502; error: string };

type HandlerOptions = {
  env?: NodeJS.ProcessEnv;
  origin?: string;
  createClient?: (config: { baseUrl: string; apiKey: string }) => ActiveCampaignClient;
  listId?: string | null;
  rateLimitStore?: IpRateLimitStore;
  clientIp?: string;
  now?: number;
  fetchImpl?: typeof fetch;
  resend?: ResendConfig | null;
};

function failure(status: 400 | 429 | 500 | 502, error: string): AssessmentSignupResult {
  return { ok: false, status, error };
}

function normalizeFirstName(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function readHoneypot(body: AssessmentSignupBody): string {
  const raw = body["bot-field"] ?? body.botField ?? "";
  return typeof raw === "string" ? raw.trim() : "";
}

function firstNameToSave(entered: string, stored: string | null | undefined): string | undefined {
  if (!entered) return undefined;
  if (stored?.trim()) return undefined;
  return entered;
}

function choiceAllowed(name: "q1" | "q2" | "q3" | "q4", value: unknown): boolean {
  if (typeof value !== "string") return false;
  const question = assessmentQuestions.find((item) => item.name === name);
  return question?.choices.some((choice) => choice.value === value) ?? false;
}

function parseAnswers(body: AssessmentSignupBody): AssessmentAnswers | null {
  if (
    !choiceAllowed("q1", body.q1) ||
    !choiceAllowed("q2", body.q2) ||
    !choiceAllowed("q3", body.q3) ||
    !choiceAllowed("q4", body.q4)
  ) {
    return null;
  }
  return {
    q1: body.q1 as Q1,
    q2: body.q2 as Q2,
    q3: body.q3 as Q3,
    q4: body.q4 as Q4,
  };
}

async function ensureAssessmentTag(ac: ActiveCampaignClient, contactId: string): Promise<void> {
  const tagId = await ac.resolveTagId(ASSESSMENT_SIGNUP_TAG, { create: true });
  if (!tagId) throw new Error("ActiveCampaign assessment tag resolve failed");
  if (!(await ac.contactHasTag(contactId, tagId))) {
    await ac.addTag(contactId, tagId);
  }
}

async function recordOptIn(input: {
  ac: ActiveCampaignClient;
  listId: string;
  email: string;
  firstName: string;
}): Promise<void> {
  const { ac, listId, email, firstName } = input;
  const existing = await ac.findContactByEmail(email);

  if (!existing) {
    const synced = await ac.syncContact({
      email,
      firstName: firstNameToSave(firstName, null),
    });
    const listStatus = await ac.getListStatus(synced.id, listId);
    if (CONSENT_PROTECTED_STATUSES.has(listStatus)) return;
    if (listStatus === "not_on_list") await ac.subscribeToList(synced.id, listId);
    await ensureAssessmentTag(ac, synced.id);
    return;
  }

  const name = firstNameToSave(firstName, existing.firstName);
  const listStatus = await ac.getListStatus(existing.id, listId);
  if (CONSENT_PROTECTED_STATUSES.has(listStatus)) {
    await ac.syncContact({ email, firstName: name });
    return;
  }

  await ac.syncContact({ email, firstName: name });
  if (listStatus === "not_on_list") await ac.subscribeToList(existing.id, listId);
  await ensureAssessmentTag(ac, existing.id);
}

async function sendResultsEmail(input: {
  config: ResendConfig;
  to: string;
  answers: AssessmentAnswers;
  checklistUrl: string;
  firstName: string;
  fetchImpl: typeof fetch;
}): Promise<{ ok: true; id: string | null } | { ok: false }> {
  const message = buildAssessmentResultsMessage(input.answers, input.checklistUrl, input.firstName);
  const response = await input.fetchImpl("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: input.config.fromAddress,
      to: [input.to],
      subject: message.subject,
      text: message.text,
      html: message.html,
    }),
  });
  if (!response.ok) {
    console.error("[assessment-signup] Resend rejected the results email", {
      httpStatus: response.status,
    });
    return { ok: false };
  }
  let id: string | null = null;
  try {
    const payload = (await response.json()) as { id?: string };
    id = payload.id ?? null;
  } catch {
    id = null;
  }
  console.info("[assessment-signup] Resend accepted the results email", { id });
  return { ok: true, id };
}

export async function handleAssessmentSignupRequest(
  body: AssessmentSignupBody,
  options: HandlerOptions = {},
): Promise<AssessmentSignupResult> {
  const env = options.env ?? process.env;
  const origin = options.origin ?? "https://kin-dev.netlify.app";

  if (readHoneypot(body)) {
    console.info("[assessment-signup] Honeypot triggered");
    return { ok: true, status: 200, message: ASSESSMENT_SIGNUP_MESSAGES.sent };
  }

  const rateCheck = checkIpRateLimit({
    ip: options.clientIp ?? "unknown",
    store: options.rateLimitStore,
    now: options.now,
  });
  if (!rateCheck.allowed) {
    console.warn("[assessment-signup] Rate limit exceeded");
    return failure(429, ASSESSMENT_SIGNUP_MESSAGES.genericFailure);
  }

  const firstName = normalizeFirstName(body.firstName);
  const email = normalizeEmailAddress(body.email);
  if (
    firstName.length > EMAIL_LIST_SIGNUP_MAX_FIRST_NAME ||
    email.length > EMAIL_LIST_SIGNUP_MAX_EMAIL
  ) {
    return failure(400, ASSESSMENT_SIGNUP_MESSAGES.fieldTooLong);
  }
  if (!firstName) return failure(400, ASSESSMENT_SIGNUP_MESSAGES.missingFirstName);
  if (!isValidEmailAddress(email)) return failure(400, ASSESSMENT_SIGNUP_MESSAGES.invalidEmail);

  const answers = parseAnswers(body);
  if (!answers) return failure(400, ASSESSMENT_SIGNUP_MESSAGES.invalidAnswers);

  const resend = options.resend === undefined ? readResendConfig() : options.resend;
  const config = getActiveCampaignConfig(env);
  const listId = options.listId === undefined ? getActiveCampaignKinListId(env) : options.listId;
  if (!resend || !config || !listId) {
    console.error("[assessment-signup] Missing Resend or ActiveCampaign configuration");
    return failure(500, ASSESSMENT_SIGNUP_MESSAGES.genericFailure);
  }

  const hostnameCheck = checkActiveCampaignSignupHostname(config.baseUrl);
  if (!hostnameCheck.ok) {
    console.error("[assessment-signup] ActiveCampaign hostname is not compatible", {
      reason: hostnameCheck.reason,
      hostname: hostnameCheck.hostname,
      expected: EMAIL_LIST_SIGNUP_EXPECTED_HOST,
    });
    return failure(500, ASSESSMENT_SIGNUP_MESSAGES.genericFailure);
  }

  const ac = (options.createClient ?? createActiveCampaignClient)(config);
  try {
    const listOk = await ac.listExists(listId);
    if (!listOk) {
      console.error("[assessment-signup] Configured KIN list id was not found");
      return failure(500, ASSESSMENT_SIGNUP_MESSAGES.genericFailure);
    }
  } catch (error) {
    const raw = error instanceof Error ? error.message : "";
    const httpMatch = raw.match(/HTTP\s+(\d+)/i);
    console.error("[assessment-signup] ActiveCampaign list check failed", {
      httpStatus: httpMatch?.[1] ?? null,
    });
    return failure(502, ASSESSMENT_SIGNUP_MESSAGES.genericFailure);
  }

  const checklistUrl = assessmentChecklistUrl(origin);
  const fetchImpl = options.fetchImpl ?? fetch;
  try {
    const sent = await sendResultsEmail({
      config: resend,
      to: email,
      answers,
      checklistUrl,
      firstName,
      fetchImpl,
    });
    if (!sent.ok) return failure(502, ASSESSMENT_SIGNUP_MESSAGES.genericFailure);
  } catch (error) {
    console.error("[assessment-signup] Resend request failed", {
      message: error instanceof Error ? error.message : "request failed",
    });
    return failure(502, ASSESSMENT_SIGNUP_MESSAGES.genericFailure);
  }

  try {
    await recordOptIn({ ac, listId, email, firstName });
  } catch (error) {
    const raw = error instanceof Error ? error.message : "";
    const httpMatch = raw.match(/HTTP\s+(\d+)/i);
    console.error("[assessment-signup] ActiveCampaign opt-in failed", {
      httpStatus: httpMatch?.[1] ?? null,
    });
    return failure(502, ASSESSMENT_SIGNUP_MESSAGES.genericFailure);
  }

  return { ok: true, status: 200, message: ASSESSMENT_SIGNUP_MESSAGES.sent };
}

export function toPublicAssessmentSignupResponse(
  result: AssessmentSignupResult,
): { ok: true; message: string } | { ok: false; error: string } {
  if (result.ok) return { ok: true, message: result.message };
  return { ok: false, error: result.error };
}
