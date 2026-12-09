import { getWatsonPool, queryWatson } from "./db";
import {
  applySchemaStatements,
  getWatsonDakCustomerLicenseSchemaStatements,
} from "./schema";
import type { WatsonQueryFn } from "./memberSearch";
import { DAK_QUICK_START_PLAN_ID } from "./dakOrderEmail";

export type DakPlanStatus = "pending" | "confirming" | "added" | "already_assigned" | "failed";
export type DakEmailStatus = "pending" | "sending" | "sent" | "failed";

export interface DakStoredLicense {
  id: string;
  legacyMemberid: string;
  memberstackId: string;
  customerEmail: string;
  customerName: string | null;
  firstName: string;
  dakVersion: string;
  licenseNumber: string;
  licenseSavedAt: string;
  planId: string;
  planStatus: DakPlanStatus;
  planConfirmedAt: string | null;
  planError: string | null;
  emailStatus: DakEmailStatus;
  emailSentAt: string | null;
  emailProviderId: string | null;
  emailError: string | null;
}

export interface DakLicenseNote {
  dakVersion: string;
  licenseNumber: string;
}

const LIST_DAK_LICENSE_NOTES_SQL = `SELECT dak_version, license_number
     FROM watson_dak_customer_licenses
     WHERE legacy_memberid = $1
     ORDER BY license_saved_at ASC, id ASC`;

export async function listDakLicenseNotes(
  legacyMemberid: string,
  queryFn: WatsonQueryFn = queryWatson,
): Promise<DakLicenseNote[]> {
  const id = legacyMemberid.trim();
  if (!id) return [];
  try {
    const rows = await queryFn<{ dak_version: string; license_number: string }>(
      LIST_DAK_LICENSE_NOTES_SQL,
      [id],
    );
    return rows
      .map((row) => ({
        dakVersion: String(row.dak_version ?? "").trim(),
        licenseNumber: String(row.license_number ?? "").trim(),
      }))
      .filter((row) => row.dakVersion && row.licenseNumber);
  } catch (error) {
    const code = typeof error === "object" && error && "code" in error
      ? String((error as { code: unknown }).code)
      : "";
    if (code === "42P01") return [];
    throw error;
  }
}

export interface SaveDakLicenseInput {
  legacyMemberid: string;
  memberstackId: string;
  customerEmail: string;
  customerName: string | null;
  firstName: string;
  dakVersion: string;
  licenseNumber: string;
}

interface LicenseRow {
  id: string;
  legacy_memberid: string;
  memberstack_id: string;
  customer_email: string;
  customer_name: string | null;
  first_name: string;
  dak_version: string;
  license_number: string;
  license_saved_at: Date | string;
  plan_id: string;
  plan_status: string;
  plan_confirmed_at: Date | string | null;
  plan_error: string | null;
  email_status: string;
  email_sent_at: Date | string | null;
  email_provider_id: string | null;
  email_error: string | null;
}

const PLAN_STATUSES = new Set<DakPlanStatus>([
  "pending",
  "confirming",
  "added",
  "already_assigned",
  "failed",
]);
const EMAIL_STATUSES = new Set<DakEmailStatus>(["pending", "sending", "sent", "failed"]);

function iso(value: Date | string | null): string | null {
  if (value == null) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

function mapRow(row: LicenseRow): DakStoredLicense {
  return {
    id: row.id,
    legacyMemberid: row.legacy_memberid,
    memberstackId: row.memberstack_id,
    customerEmail: row.customer_email,
    customerName: row.customer_name,
    firstName: row.first_name,
    dakVersion: row.dak_version,
    licenseNumber: row.license_number,
    licenseSavedAt: iso(row.license_saved_at) ?? new Date(0).toISOString(),
    planId: row.plan_id,
    planStatus: PLAN_STATUSES.has(row.plan_status as DakPlanStatus)
      ? (row.plan_status as DakPlanStatus)
      : "pending",
    planConfirmedAt: iso(row.plan_confirmed_at),
    planError: row.plan_error,
    emailStatus: EMAIL_STATUSES.has(row.email_status as DakEmailStatus)
      ? (row.email_status as DakEmailStatus)
      : "pending",
    emailSentAt: iso(row.email_sent_at),
    emailProviderId: row.email_provider_id,
    emailError: row.email_error,
  };
}

const RETURNING = `
  id, legacy_memberid, memberstack_id, customer_email, customer_name, first_name,
  dak_version, license_number, license_saved_at, plan_id, plan_status, plan_confirmed_at,
  plan_error, email_status, email_sent_at, email_provider_id, email_error
`;

export const INSERT_DAK_CUSTOMER_LICENSE_SQL = `
INSERT INTO watson_dak_customer_licenses (
  legacy_memberid, memberstack_id, customer_email, customer_name, first_name,
  dak_version, license_number, plan_id
) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
ON CONFLICT (legacy_memberid, license_number) DO NOTHING
RETURNING ${RETURNING}
`;

let schemaPromise: Promise<void> | null = null;

export function ensureDakCustomerLicenseSchema(): Promise<void> {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      const pool = await getWatsonPool();
      await applySchemaStatements(pool, getWatsonDakCustomerLicenseSchemaStatements());
    })().catch((error) => {
      schemaPromise = null;
      throw error;
    });
  }
  return schemaPromise;
}

export function createDakFulfillmentStore(queryFn: WatsonQueryFn) {
  async function byId(id: string): Promise<DakStoredLicense | null> {
    const rows = await queryFn<LicenseRow>(
      `SELECT ${RETURNING} FROM watson_dak_customer_licenses WHERE id = $1`,
      [id],
    );
    return rows[0] ? mapRow(rows[0]) : null;
  }

  return {
    async listForMember(legacyMemberid: string): Promise<DakStoredLicense[]> {
      const rows = await queryFn<LicenseRow>(
        `SELECT ${RETURNING}
         FROM watson_dak_customer_licenses
         WHERE legacy_memberid = $1
         ORDER BY license_saved_at ASC, id ASC`,
        [legacyMemberid],
      );
      return rows.map(mapRow);
    },

    async saveLicense(input: SaveDakLicenseInput): Promise<{ created: boolean; row: DakStoredLicense }> {
      const inserted = await queryFn<LicenseRow>(INSERT_DAK_CUSTOMER_LICENSE_SQL, [
        input.legacyMemberid,
        input.memberstackId,
        input.customerEmail,
        input.customerName,
        input.firstName,
        input.dakVersion,
        input.licenseNumber,
        DAK_QUICK_START_PLAN_ID,
      ]);
      if (inserted[0]) {
        return { created: true, row: mapRow(inserted[0]) };
      }

      const existing = await queryFn<LicenseRow>(
        `SELECT ${RETURNING}
         FROM watson_dak_customer_licenses
         WHERE legacy_memberid = $1 AND license_number = $2
         LIMIT 1`,
        [input.legacyMemberid, input.licenseNumber],
      );
      const current = existing[0];
      if (!current) {
        throw new Error("The license row could not be saved.");
      }
      if (current.email_sent_at) {
        return { created: false, row: mapRow(current) };
      }

      const updated = await queryFn<LicenseRow>(
        `UPDATE watson_dak_customer_licenses
         SET memberstack_id = $2,
             customer_email = $3,
             customer_name = $4,
             first_name = $5,
             dak_version = $6,
             updated_at = NOW()
         WHERE id = $1 AND email_sent_at IS NULL
         RETURNING ${RETURNING}`,
        [
          current.id,
          input.memberstackId,
          input.customerEmail,
          input.customerName,
          input.firstName,
          input.dakVersion,
        ],
      );
      return { created: false, row: mapRow(updated[0] ?? current) };
    },

    async claimPlan(id: string): Promise<"claimed" | "confirmed" | "busy"> {
      const claimed = await queryFn<{ id: string }>(
        `UPDATE watson_dak_customer_licenses
         SET plan_status = 'confirming', plan_error = NULL, updated_at = NOW()
         WHERE id = $1 AND plan_confirmed_at IS NULL AND plan_status <> 'confirming'
         RETURNING id`,
        [id],
      );
      if (claimed[0]) return "claimed";
      const row = await byId(id);
      if (row?.planConfirmedAt) return "confirmed";
      return "busy";
    },

    async finishPlan(
      id: string,
      outcome: "added" | "already_assigned" | "failed",
      error: string | null,
    ): Promise<DakStoredLicense> {
      const confirmed = outcome === "failed" ? null : new Date().toISOString();
      const rows = await queryFn<LicenseRow>(
        `UPDATE watson_dak_customer_licenses
         SET plan_status = $2,
             plan_confirmed_at = COALESCE(plan_confirmed_at, $3::timestamptz),
             plan_error = $4,
             updated_at = NOW()
         WHERE id = $1
         RETURNING ${RETURNING}`,
        [id, outcome, confirmed, error],
      );
      const row = rows[0];
      if (!row) throw new Error("The plan step could not be recorded.");
      return mapRow(row);
    },

    async claimEmail(id: string): Promise<"claimed" | "sent" | "busy" | "not_ready"> {
      const claimed = await queryFn<{ id: string }>(
        `UPDATE watson_dak_customer_licenses
         SET email_status = 'sending', email_error = NULL, updated_at = NOW()
         WHERE id = $1
           AND plan_confirmed_at IS NOT NULL
           AND email_sent_at IS NULL
           AND email_status <> 'sending'
         RETURNING id`,
        [id],
      );
      if (claimed[0]) return "claimed";
      const row = await byId(id);
      if (!row) return "not_ready";
      if (row.emailSentAt) return "sent";
      if (!row.planConfirmedAt) return "not_ready";
      return "busy";
    },

    async finishEmail(
      id: string,
      outcome: "sent" | "failed",
      providerId: string | null,
      error: string | null,
    ): Promise<DakStoredLicense> {
      const rows = await queryFn<LicenseRow>(
        `UPDATE watson_dak_customer_licenses
         SET email_status = $2,
             email_sent_at = CASE WHEN $2 = 'sent' THEN COALESCE(email_sent_at, NOW()) ELSE email_sent_at END,
             email_provider_id = COALESCE($3, email_provider_id),
             email_error = $4,
             updated_at = NOW()
         WHERE id = $1
         RETURNING ${RETURNING}`,
        [id, outcome, providerId, error],
      );
      const row = rows[0];
      if (!row) throw new Error("The email step could not be recorded.");
      return mapRow(row);
    },
  };
}

export type DakFulfillmentStore = ReturnType<typeof createDakFulfillmentStore>;
