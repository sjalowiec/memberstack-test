import {
  customerEmailLookupKeys,
  emailsMatchForLegacyLink,
  isCompleteCustomerEmail,
  resolveLegacyLinkByMemberstackEmail,
  type LegacyEmailLinkResult,
} from "./customerIdentifier";
import {
  loadCustomerMemberstackMember,
  type CustomerMemberstackLoadResult,
} from "./customerMemberstack";
import { formatMemberDisplayName } from "./memberSearch";
import type { MemberstackMember, PlanConnection } from "../membership/membershipSummary";
import { isCanceledConnectionStatus } from "../membership/membershipSummary";
import { DAK_QUICK_START_PLAN_ID, sendDakOrderDeliveryEmail } from "./dakOrderEmail";
import {
  createDakFulfillmentStore,
  ensureDakCustomerLicenseSchema,
  type DakFulfillmentStore,
  type DakStoredLicense,
} from "./dakOrderFulfillmentStore";
import { queryWatson } from "./db";

export interface DakLicenseSummary {
  licenseNumber: string;
  dakVersion: string;
  firstName: string;
  planStatus: DakStoredLicense["planStatus"];
  planConfirmedAt: string | null;
  planError: string | null;
  emailStatus: DakStoredLicense["emailStatus"];
  emailSentAt: string | null;
  emailError: string | null;
}

export interface DakMatchedCustomer {
  legacyMemberid: string;
  memberstackId: string;
  customerName: string;
  firstName: string | null;
  recipientEmail: string;
  licenses: DakLicenseSummary[];
}

export type DakMatchResult =
  | { ok: true; customer: DakMatchedCustomer }
  | { ok: false; attention: string };

export interface DakStepReport {
  state: string;
  message: string;
}

export interface DakFulfillmentResult {
  ok: boolean;
  attention: string | null;
  license: DakStepReport;
  plan: DakStepReport;
  email: DakStepReport & { sentAt: string | null };
  customer: DakMatchedCustomer | null;
}

function trimmed(value: unknown, max: number): string {
  return String(value ?? "").trim().slice(0, max);
}

function planConnectionId(connection: PlanConnection | null | undefined): string | null {
  if (!connection) return null;
  if (typeof connection.planId === "string" && connection.planId.trim()) {
    return connection.planId.trim();
  }
  const nested = (connection as PlanConnection & { plan?: { id?: string } }).plan?.id;
  return typeof nested === "string" && nested.trim() ? nested.trim() : null;
}

export function memberHasDakQuickStartPlan(member: {
  planConnections?: Array<PlanConnection | null> | null;
}): boolean {
  return (member.planConnections ?? []).some((connection) => {
    if (planConnectionId(connection) !== DAK_QUICK_START_PLAN_ID) return false;
    const status = connection?.status ?? "";
    return !isCanceledConnectionStatus(status);
  });
}

export function memberDakQuickStartPlanIsActive(member: {
  planConnections?: Array<PlanConnection | null> | null;
}): boolean {
  return (member.planConnections ?? []).some((connection) => {
    if (planConnectionId(connection) !== DAK_QUICK_START_PLAN_ID) return false;
    if (isCanceledConnectionStatus(connection?.status ?? "")) return false;
    if (connection?.active === true) return true;
    return String(connection?.status ?? "").toUpperCase() === "ACTIVE";
  });
}

function toSummary(row: DakStoredLicense): DakLicenseSummary {
  return {
    licenseNumber: row.licenseNumber,
    dakVersion: row.dakVersion,
    firstName: row.firstName,
    planStatus: row.planStatus,
    planConfirmedAt: row.planConfirmedAt,
    planError: row.planError,
    emailStatus: row.emailStatus,
    emailSentAt: row.emailSentAt,
    emailError: row.emailError,
  };
}

function skipped(message: string): DakStepReport {
  return { state: "skipped", message };
}

export async function resolveDakMemberstackAccount(
  email: string,
  loadMember: (lookupValue: string) => Promise<CustomerMemberstackLoadResult> = (lookupValue) =>
    loadCustomerMemberstackMember({ lookupValue }),
): Promise<{ ok: true; member: MemberstackMember } | { ok: false; attention: string }> {
  const keys = customerEmailLookupKeys(email);
  if (keys.length === 0) {
    return { ok: false, attention: "Enter the customer's order email." };
  }

  const found = new Map<string, MemberstackMember>();
  for (const key of keys) {
    const result = await loadMember(key);
    if (result.ok) {
      found.set(result.member.id, result.member);
      continue;
    }
    if (result.status === "load_error") {
      return {
        ok: false,
        attention: `Memberstack lookup needs attention: ${result.error}`,
      };
    }
  }

  if (found.size === 0) {
    return {
      ok: false,
      attention: "No Memberstack account has this order email. Sending stays blocked until that login exists.",
    };
  }
  if (found.size > 1) {
    return {
      ok: false,
      attention: `More than one Memberstack account matches this order email (${[...found.keys()].join(", ")}). Sending stays blocked until the match is one account.`,
    };
  }
  return { ok: true, member: [...found.values()][0] };
}

export async function matchDakOrderCustomer(
  email: string,
  deps: {
    resolveLegacy?: (email: string) => Promise<LegacyEmailLinkResult>;
    resolveMemberstack?: (
      email: string,
    ) => Promise<{ ok: true; member: MemberstackMember } | { ok: false; attention: string }>;
    listLicenses?: (legacyMemberid: string) => Promise<DakStoredLicense[]>;
  } = {},
): Promise<DakMatchResult> {
  const orderEmail = trimmed(email, 320);
  if (!isCompleteCustomerEmail(orderEmail)) {
    return { ok: false, attention: "Enter the full order email address." };
  }

  const resolveLegacy = deps.resolveLegacy ?? resolveLegacyLinkByMemberstackEmail;
  const resolveMemberstack = deps.resolveMemberstack ?? resolveDakMemberstackAccount;
  const legacy = await resolveLegacy(orderEmail);
  if (legacy.status === "none") {
    return {
      ok: false,
      attention: "No Watson customer has this order email. Sending stays blocked until one customer matches.",
    };
  }
  if (legacy.status === "ambiguous") {
    const ids = legacy.members.map((member) => member.memberid).join(", ");
    return {
      ok: false,
      attention: `More than one Watson customer uses this order email (${ids}). Sending stays blocked until the match is one customer.`,
    };
  }

  const memberstack = await resolveMemberstack(orderEmail);
  if (!memberstack.ok) return memberstack;

  const watsonEmail = legacy.member.email?.trim() || "";
  const loginEmail = memberstack.member.auth?.email?.trim() || "";
  if (!watsonEmail) {
    return {
      ok: false,
      attention: "This Watson customer has no email address. Sending stays blocked until the record has one.",
    };
  }
  if (!loginEmail || !emailsMatchForLegacyLink(orderEmail, loginEmail) || !emailsMatchForLegacyLink(watsonEmail, loginEmail)) {
    return {
      ok: false,
      attention:
        "The Watson customer email and the Memberstack login email are not the same mailbox. Sending stays blocked until they match.",
    };
  }

  const listLicenses = deps.listLicenses;
  const licenses = listLicenses ? await listLicenses(legacy.member.memberid) : [];
  const firstName = trimmed(legacy.member.fristname, 80);
  const customerName = formatMemberDisplayName(legacy.member) || legacy.member.memberid;

  return {
    ok: true,
    customer: {
      legacyMemberid: legacy.member.memberid,
      memberstackId: memberstack.member.id,
      customerName,
      firstName: firstName || null,
      recipientEmail: loginEmail,
      licenses: licenses.map(toSummary),
    },
  };
}

function failedResult(
  attention: string | null,
  license: DakStepReport,
  plan: DakStepReport,
  email: DakStepReport & { sentAt: string | null },
  customer: DakMatchedCustomer | null,
): DakFulfillmentResult {
  return { ok: false, attention, license, plan, email, customer };
}

export async function fulfillDakOrder(
  input: {
    orderEmail: unknown;
    firstName?: unknown;
    version?: unknown;
    licenseNumber?: unknown;
    emailSubject?: unknown;
    emailBody?: unknown;
  },
  deps: {
    matchCustomer?: (email: string) => Promise<DakMatchResult>;
    store?: DakFulfillmentStore;
    memberHasPlan?: (memberstackId: string) => Promise<boolean>;
    memberPlanIsActive?: (memberstackId: string) => Promise<boolean>;
    addPlan?: (memberstackId: string) => Promise<void>;
    sendEmail?: (input: {
      to: string;
      subject: string;
      text: string;
    }) => Promise<{ ok: true; providerId: string | null } | { ok: false; error: string }>;
  } = {},
): Promise<DakFulfillmentResult> {
  const store = deps.store ?? createDakFulfillmentStore(queryWatson);
  if (!deps.store) {
    await ensureDakCustomerLicenseSchema();
  }

  const orderEmail = trimmed(input.orderEmail, 320);
  const matchCustomer =
    deps.matchCustomer ??
    ((email: string) =>
      matchDakOrderCustomer(email, {
        listLicenses: (memberid) => store.listForMember(memberid),
      }));
  const match = await matchCustomer(orderEmail);
  if (!match.ok) {
    return failedResult(
      match.attention,
      skipped("Waiting for one Watson customer."),
      skipped("Waiting for a confirmed Memberstack account."),
      { ...skipped("Email stays unsent until the match is one customer and one login."), sentAt: null },
      null,
    );
  }

  const watsonFirstName = match.customer.firstName;
  const firstName = watsonFirstName || trimmed(input.firstName, 80);
  const version = trimmed(input.version, 120);
  const licenseNumber = trimmed(input.licenseNumber, 200);
  if (!firstName) {
    return failedResult(
      "This Watson customer has no first name. Enter one before sending.",
      skipped("License not saved."),
      skipped("Plan not checked."),
      { ...skipped("Email stays unsent."), sentAt: null },
      match.customer,
    );
  }
  if (!version || !licenseNumber) {
    return failedResult(
      "Enter the DesignaKnit version and the license number.",
      skipped("License not saved."),
      skipped("Plan not checked."),
      { ...skipped("Email stays unsent."), sentAt: null },
      match.customer,
    );
  }
  const emailSubject = trimmed(input.emailSubject, 200);
  const emailBody = trimmed(input.emailBody, 20000);
  if (!emailSubject || !emailBody) {
    return failedResult(
      "Enter the email subject and message before sending.",
      skipped("License not saved."),
      skipped("Plan not checked."),
      { ...skipped("Email stays unsent until the subject and message are ready."), sentAt: null },
      match.customer,
    );
  }

  const saved = await store.saveLicense({
    legacyMemberid: match.customer.legacyMemberid,
    memberstackId: match.customer.memberstackId,
    customerEmail: match.customer.recipientEmail,
    customerName: match.customer.customerName,
    firstName,
    dakVersion: version,
    licenseNumber,
  });
  let row = saved.row;
  const licenseReport: DakStepReport = saved.created
    ? { state: "saved", message: "License number saved on the Watson customer." }
    : {
        state: "already_saved",
        message: "This license number is already on the Watson customer. Earlier license numbers were kept.",
      };

  const memberHasPlan = deps.memberHasPlan ?? liveMemberHasDakPlan;
  const memberPlanIsActive = deps.memberPlanIsActive ?? deps.memberHasPlan ?? liveMemberDakPlanIsActive;
  const addPlan = deps.addPlan ?? liveAddDakPlan;
  if (!row.planConfirmedAt) {
    const claim = await store.claimPlan(row.id);
    if (claim === "busy") {
      return failedResult(
        null,
        licenseReport,
        { state: "in_progress", message: "The plan step is already running." },
        { ...skipped("Email stays unsent until the plan step finishes."), sentAt: null },
        await refreshCustomer(match.customer, store),
      );
    }
    if (claim === "confirmed") {
      const current = (await store.listForMember(match.customer.legacyMemberid)).find(
        (license) => license.id === row.id,
      );
      if (current) row = current;
    }
    if (claim === "claimed") {
      try {
        const alreadyAssigned = await memberHasPlan(match.customer.memberstackId);
        if (!alreadyAssigned) {
          await addPlan(match.customer.memberstackId);
          const verified = await memberPlanIsActive(match.customer.memberstackId);
          if (!verified) {
            const message = "DesignaKnit Demystified was not active on the Memberstack account after it was added.";
            row = await store.finishPlan(row.id, "failed", message);
            return failedResult(
              null,
              licenseReport,
              { state: "failed", message },
              { ...skipped("Email stays unsent because the plan step did not finish."), sentAt: null },
              await refreshCustomer(match.customer, store),
            );
          }
        }
        row = await store.finishPlan(
          row.id,
          alreadyAssigned ? "already_assigned" : "added",
          null,
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : "The Memberstack plan could not be saved.";
        row = await store.finishPlan(row.id, "failed", message);
        return failedResult(
          null,
          licenseReport,
          { state: "failed", message },
          { ...skipped("Email stays unsent because the plan step did not finish."), sentAt: null },
          await refreshCustomer(match.customer, store),
        );
      }
    }
  } else {
    try {
      const stillAssigned = await memberHasPlan(match.customer.memberstackId);
      if (!stillAssigned) {
        await addPlan(match.customer.memberstackId);
        const verified = await memberPlanIsActive(match.customer.memberstackId);
        if (!verified) {
          const message = "DesignaKnit Demystified was not active on the Memberstack account after it was added.";
          row = await store.finishPlan(row.id, "failed", message);
          return failedResult(
            null,
            licenseReport,
            { state: "failed", message },
            { ...skipped("Email stays unsent because the plan step did not finish."), sentAt: null },
            await refreshCustomer(match.customer, store),
          );
        }
        row = await store.finishPlan(row.id, "added", null);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "The Memberstack plan could not be checked.";
      row = await store.finishPlan(row.id, "failed", message);
      return failedResult(
        null,
        licenseReport,
        { state: "failed", message },
        { ...skipped("Email stays unsent because the plan step did not finish."), sentAt: null },
        await refreshCustomer(match.customer, store),
      );
    }
  }

  const planReport: DakStepReport =
    row.planStatus === "added"
      ? { state: "added", message: "DesignaKnit Demystified was added. Existing plans were left in place." }
      : {
          state: "already_assigned",
          message: "DesignaKnit Demystified is already on the Memberstack account.",
        };

  if (!row.planConfirmedAt) {
    return failedResult(
      null,
      licenseReport,
      { state: "failed", message: row.planError || "The plan step did not finish." },
      { ...skipped("Email stays unsent because the plan step did not finish."), sentAt: null },
      await refreshCustomer(match.customer, store),
    );
  }

  if (row.emailSentAt) {
    const customer = await refreshCustomer(match.customer, store);
    return {
      ok: true,
      attention: null,
      license: licenseReport,
      plan: planReport,
      email: {
        state: "already_sent",
        message: `The delivery email was already sent ${row.emailSentAt}.`,
        sentAt: row.emailSentAt,
      },
      customer,
    };
  }

  const sendEmail =
    deps.sendEmail ??
    ((payload) => sendDakOrderDeliveryEmail(payload));
  const emailClaim = await store.claimEmail(row.id);
  if (emailClaim === "sent" || row.emailSentAt) {
    return {
      ok: true,
      attention: null,
      license: licenseReport,
      plan: planReport,
      email: {
        state: "already_sent",
        message: `The delivery email was already sent ${row.emailSentAt}.`,
        sentAt: row.emailSentAt,
      },
      customer: await refreshCustomer(match.customer, store),
    };
  }
  if (emailClaim === "busy") {
    return failedResult(
      null,
      licenseReport,
      planReport,
      { state: "in_progress", message: "The delivery email is already being sent.", sentAt: null },
      await refreshCustomer(match.customer, store),
    );
  }
  if (emailClaim === "not_ready") {
    return failedResult(
      null,
      licenseReport,
      planReport,
      { state: "skipped", message: "Email stays unsent until the plan is confirmed.", sentAt: null },
      await refreshCustomer(match.customer, store),
    );
  }

  const delivery = await sendEmail({
    to: row.customerEmail,
    subject: emailSubject,
    text: emailBody,
  });
  if (!delivery.ok) {
    row = await store.finishEmail(row.id, "failed", null, delivery.error);
    return failedResult(
      null,
      licenseReport,
      planReport,
      { state: "failed", message: delivery.error, sentAt: null },
      await refreshCustomer(match.customer, store),
    );
  }

  row = await store.finishEmail(row.id, "sent", delivery.providerId, null);
  return {
    ok: true,
    attention: null,
    license: licenseReport,
    plan: planReport,
    email: {
      state: "sent",
      message: "Delivery email sent.",
      sentAt: row.emailSentAt,
    },
    customer: await refreshCustomer(match.customer, store),
  };
}

async function liveMemberstackClient(): Promise<{
  getMember: (id: string) => Promise<Record<string, unknown> | null>;
  addPlan: (memberId: string, planId: string) => Promise<unknown>;
}> {
  const { getMemberstackAdminClient } = await import(
    "../../../netlify/functions/lib/memberstack-admin.js"
  );
  const client = getMemberstackAdminClient();
  if (!client?.getMember || !client?.addPlan) {
    throw new Error("Memberstack admin API is not configured.");
  }
  return client;
}

async function liveMemberHasDakPlan(memberstackId: string): Promise<boolean> {
  const client = await liveMemberstackClient();
  const member = await client.getMember(memberstackId);
  if (!member) {
    throw new Error("The Memberstack account could not be reloaded.");
  }
  return memberHasDakQuickStartPlan(member as MemberstackMember);
}

async function liveMemberDakPlanIsActive(memberstackId: string): Promise<boolean> {
  const client = await liveMemberstackClient();
  const member = await client.getMember(memberstackId);
  if (!member) {
    throw new Error("The Memberstack account could not be reloaded.");
  }
  return memberDakQuickStartPlanIsActive(member as MemberstackMember);
}

async function liveAddDakPlan(memberstackId: string): Promise<void> {
  const client = await liveMemberstackClient();
  await client.addPlan(memberstackId, DAK_QUICK_START_PLAN_ID);
}

async function refreshCustomer(
  customer: DakMatchedCustomer,
  store: DakFulfillmentStore,
): Promise<DakMatchedCustomer> {
  const licenses = await store.listForMember(customer.legacyMemberid);
  return { ...customer, licenses: licenses.map(toSummary) };
}
