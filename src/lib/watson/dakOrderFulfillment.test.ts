import { describe, expect, it, vi } from "vitest";

import { DAK_COURSE_URL, DAK_DOWNLOAD_URL, DAK_ORDER_EMAIL_SUBJECT, DAK_QUICK_START_PLAN_ID, buildDakOrderEmail, dakOrderEmailHtml } from "./dakOrderEmail";
import { fulfillDakOrder, matchDakOrderCustomer, memberDakQuickStartPlanIsActive, memberHasDakQuickStartPlan } from "./dakOrderFulfillment";
import { INSERT_DAK_CUSTOMER_LICENSE_SQL, listDakLicenseNotes, type DakFulfillmentStore, type DakStoredLicense } from "./dakOrderFulfillmentStore";
import type { LegacyEmailLinkResult } from "./customerIdentifier";
import type { MemberstackMember } from "../membership/membershipSummary";

function legacy(memberid: string, first = "Pat", email = "pat@example.com"): LegacyEmailLinkResult {
  return {
    status: "unique",
    member: {
      memberid,
      fristname: first,
      lastname: "Knitter",
      email,
      address: null,
      address2: null,
      city: null,
      state: null,
      postalcode: null,
      country: null,
      birthdayinfo: null,
      datejoined: null,
      subscriptionexpiring: null,
      active: 1,
      betaactive: 0,
      currentsubscriber: 1,
    },
  };
}

const editedEmail = {
  emailSubject: "Custom subject",
  emailBody: "Hello Pat\n\nPlease use this edited message.",
};

const sentEmail = {
  to: "pat@example.com",
  subject: editedEmail.emailSubject,
  text: editedEmail.emailBody,
};

function member(id = "mem_pat", email = "pat@example.com", plans: string[] = []): MemberstackMember {
  return {
    id,
    auth: { email, firstName: "Pat" },
    planConnections: plans.map((planId) => ({ planId, status: "ACTIVE" })),
  };
}

function memoryStore(seed: DakStoredLicense[] = []): DakFulfillmentStore & { rows: DakStoredLicense[] } {
  const rows = seed.map((row) => ({ ...row }));
  let seq = rows.length;

  function blank(input: {
    legacyMemberid: string;
    memberstackId: string;
    customerEmail: string;
    customerName: string | null;
    firstName: string;
    dakVersion: string;
    licenseNumber: string;
  }): DakStoredLicense {
    seq += 1;
    return {
      id: `lic-${seq}`,
      legacyMemberid: input.legacyMemberid,
      memberstackId: input.memberstackId,
      customerEmail: input.customerEmail,
      customerName: input.customerName,
      firstName: input.firstName,
      dakVersion: input.dakVersion,
      licenseNumber: input.licenseNumber,
      licenseSavedAt: "2026-12-09T12:00:00.000Z",
      planId: DAK_QUICK_START_PLAN_ID,
      planStatus: "pending",
      planConfirmedAt: null,
      planError: null,
      emailStatus: "pending",
      emailSentAt: null,
      emailProviderId: null,
      emailError: null,
    };
  }

  return {
    rows,
    async listForMember(legacyMemberid) {
      return rows.filter((row) => row.legacyMemberid === legacyMemberid);
    },
    async saveLicense(input) {
      const existing = rows.find(
        (row) => row.legacyMemberid === input.legacyMemberid && row.licenseNumber === input.licenseNumber,
      );
      if (!existing) {
        const row = blank(input);
        rows.push(row);
        return { created: true, row };
      }
      if (!existing.emailSentAt) {
        existing.memberstackId = input.memberstackId;
        existing.customerEmail = input.customerEmail;
        existing.customerName = input.customerName;
        existing.firstName = input.firstName;
        existing.dakVersion = input.dakVersion;
      }
      return { created: false, row: existing };
    },
    async claimPlan(id) {
      const row = rows.find((item) => item.id === id);
      if (!row) return "busy";
      if (row.planConfirmedAt) return "confirmed";
      if (row.planStatus === "confirming") return "busy";
      row.planStatus = "confirming";
      return "claimed";
    },
    async finishPlan(id, outcome, error) {
      const row = rows.find((item) => item.id === id);
      if (!row) throw new Error("missing");
      row.planStatus = outcome;
      row.planError = error;
      if (outcome !== "failed") row.planConfirmedAt = "2026-12-09T12:01:00.000Z";
      return row;
    },
    async claimEmail(id) {
      const row = rows.find((item) => item.id === id);
      if (!row || !row.planConfirmedAt) return "not_ready";
      if (row.emailSentAt) return "sent";
      if (row.emailStatus === "sending") return "busy";
      row.emailStatus = "sending";
      return "claimed";
    },
    async finishEmail(id, outcome, providerId, error) {
      const row = rows.find((item) => item.id === id);
      if (!row) throw new Error("missing");
      row.emailStatus = outcome;
      row.emailError = error;
      row.emailProviderId = providerId;
      if (outcome === "sent") row.emailSentAt = "2026-12-09T12:02:00.000Z";
      return row;
    },
  };
}

describe("DAK order email", () => {
  it("fills the delivery email with the first name, version, license, and links", () => {
    const email = buildDakOrderEmail({
      firstName: "Pat",
      version: "DesignaKnit 9",
      licenseNumber: "DK-100",
    });
    expect(email.subject).toBe(DAK_ORDER_EMAIL_SUBJECT);
    expect(email.text).toContain("Hello Pat");
    expect(email.text).toContain("Thank you for your order for DesignaKnit 9");
    expect(email.text).toContain(DAK_DOWNLOAD_URL);
    expect(email.text).toContain("  DK-100");
    expect(email.text).toContain(DAK_COURSE_URL);
    expect(email.text).toContain('Course "DAK Quick Start"');
    expect(email.html).toContain(`href="${DAK_COURSE_URL}"`);
  });

  it("sends the edited subject and body, with links escaped as text", () => {
    const html = dakOrderEmailHtml('Hello <Pat>\nSee https://learndesignaknit.com/courses/8/designaknit-quick-start');
    expect(html).toContain("Hello &lt;Pat&gt;");
    expect(html).toContain('href="https://learndesignaknit.com/courses/8/designaknit-quick-start"');
    expect(html).not.toContain("<Pat>");
  });
});

describe("DAK customer match", () => {
  it("shows the Watson customer, first name, and recipient email", async () => {
    const result = await matchDakOrderCustomer("pat@example.com", {
      resolveLegacy: async () => legacy("M1"),
      resolveMemberstack: async () => ({ ok: true, member: member() }),
      listLicenses: async () => [],
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.customer.customerName).toBe("Pat Knitter");
    expect(result.customer.firstName).toBe("Pat");
    expect(result.customer.recipientEmail).toBe("pat@example.com");
    expect(result.customer.legacyMemberid).toBe("M1");
  });

  it("blocks a missing Watson customer, a missing Memberstack account, and an ambiguous match", async () => {
    const missingWatson = await matchDakOrderCustomer("pat@example.com", {
      resolveLegacy: async () => ({ status: "none" }),
      resolveMemberstack: async () => ({ ok: true, member: member() }),
    });
    expect(missingWatson.ok).toBe(false);
    if (!missingWatson.ok) expect(missingWatson.attention).toContain("No Watson customer");

    const missingLogin = await matchDakOrderCustomer("pat@example.com", {
      resolveLegacy: async () => legacy("M1"),
      resolveMemberstack: async () => ({ ok: false, attention: "No Memberstack account has this order email." }),
    });
    expect(missingLogin.ok).toBe(false);

    const ambiguous = await matchDakOrderCustomer("pat@example.com", {
      resolveLegacy: async () => ({
        status: "ambiguous",
        members: [
          { ...legacy("M1").member!, memberid: "M1" },
          { ...legacy("M2").member!, memberid: "M2" },
        ],
      }),
      resolveMemberstack: async () => ({ ok: true, member: member() }),
    });
    expect(ambiguous.ok).toBe(false);
    if (!ambiguous.ok) expect(ambiguous.attention).toContain("M1");
  });
});

describe("DAK fulfillment", () => {
  it("saves a new license, adds a missing plan, and sends one email", async () => {
    const store = memoryStore([
      {
        id: "older",
        legacyMemberid: "M1",
        memberstackId: "mem_pat",
        customerEmail: "pat@example.com",
        customerName: "Pat Knitter",
        firstName: "Pat",
        dakVersion: "DesignaKnit 8",
        licenseNumber: "DK-OLD",
        licenseSavedAt: "2026-01-01T00:00:00.000Z",
        planId: DAK_QUICK_START_PLAN_ID,
        planStatus: "added",
        planConfirmedAt: "2026-01-01T00:00:00.000Z",
        planError: null,
        emailStatus: "sent",
        emailSentAt: "2026-01-01T00:00:00.000Z",
        emailProviderId: "old-email",
        emailError: null,
      },
    ]);
    let assigned = false;
    const addPlan = vi.fn(async () => {
      assigned = true;
    });
    const sendEmail = vi.fn(async () => ({ ok: true as const, providerId: "email-1" }));
    const result = await fulfillDakOrder(
      { orderEmail: "pat@example.com", version: "DesignaKnit 9", licenseNumber: "DK-100", ...editedEmail },
      {
        store,
        matchCustomer: async () =>
          matchDakOrderCustomer("pat@example.com", {
            resolveLegacy: async () => legacy("M1"),
            resolveMemberstack: async () => ({ ok: true, member: member() }),
            listLicenses: (id) => store.listForMember(id),
          }),
        memberHasPlan: async () => assigned,
        addPlan,
        sendEmail,
      },
    );

    expect(result.ok).toBe(true);
    expect(result.license.state).toBe("saved");
    expect(result.plan.state).toBe("added");
    expect(result.email.state).toBe("sent");
    expect(addPlan).toHaveBeenCalledTimes(1);
    expect(addPlan).toHaveBeenCalledWith("mem_pat");
    expect(sendEmail).toHaveBeenCalledWith(sentEmail);
    expect(store.rows.map((row) => row.licenseNumber).sort()).toEqual(["DK-100", "DK-OLD"]);
  });

  it("keeps an existing plan and does not send a second email for a completed license", async () => {
    const store = memoryStore();
    const addPlan = vi.fn(async () => undefined);
    const sendEmail = vi.fn(async () => ({ ok: true as const, providerId: "email-1" }));
    const deps = {
      store,
      matchCustomer: async () =>
        matchDakOrderCustomer("pat@example.com", {
          resolveLegacy: async () => legacy("M1", ""),
          resolveMemberstack: async () => ({
            ok: true as const,
            member: member("mem_pat", "pat@example.com", [DAK_QUICK_START_PLAN_ID]),
          }),
          listLicenses: (id: string) => store.listForMember(id),
        }),
      memberHasPlan: async () => true,
      addPlan,
      sendEmail,
    };

    const first = await fulfillDakOrder(
      { orderEmail: "pat@example.com", firstName: "Pat", version: "DesignaKnit 9", licenseNumber: "DK-100", ...editedEmail },
      deps,
    );
    expect(first.plan.state).toBe("already_assigned");
    expect(addPlan).not.toHaveBeenCalled();
    expect(sendEmail).toHaveBeenCalledTimes(1);

    const second = await fulfillDakOrder(
      { orderEmail: "pat@example.com", firstName: "Pat", version: "DesignaKnit 9", licenseNumber: "DK-100", ...editedEmail },
      deps,
    );
    expect(second.email.state).toBe("already_sent");
    expect(second.email.sentAt).toBeTruthy();
    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(store.rows.filter((row) => row.licenseNumber === "DK-100")).toHaveLength(1);
  });

  it("retries from the unfinished step without a duplicate license or email", async () => {
    const store = memoryStore();
    let assigned = false;
    const addPlan = vi.fn(async () => {
      throw new Error("Memberstack timed out");
    });
    const sendEmail = vi.fn(async () => ({ ok: true as const, providerId: "email-2" }));
    const deps = {
      store,
      matchCustomer: async () =>
        matchDakOrderCustomer("pat@example.com", {
          resolveLegacy: async () => legacy("M1"),
          resolveMemberstack: async () => ({ ok: true, member: member() }),
          listLicenses: (id: string) => store.listForMember(id),
        }),
      memberHasPlan: async () => assigned,
      addPlan,
      sendEmail,
    };

    const failed = await fulfillDakOrder(
      { orderEmail: "pat@example.com", version: "DesignaKnit 9", licenseNumber: "DK-100", ...editedEmail },
      deps,
    );
    expect(failed.license.state).toBe("saved");
    expect(failed.plan.state).toBe("failed");
    expect(failed.email.state).toBe("skipped");
    expect(sendEmail).not.toHaveBeenCalled();

    addPlan.mockImplementation(async () => {
      assigned = true;
    });
    const retried = await fulfillDakOrder(
      { orderEmail: "pat@example.com", version: "DesignaKnit 9", licenseNumber: "DK-100", ...editedEmail },
      deps,
    );
    expect(retried.ok).toBe(true);
    expect(retried.license.state).toBe("already_saved");
    expect(retried.email.state).toBe("sent");
    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(store.rows).toHaveLength(1);
  });

  it("retries a failed delivery email without a second license", async () => {
    const store = memoryStore();
    let assigned = false;
    const sendEmail = vi
      .fn()
      .mockResolvedValueOnce({ ok: false as const, error: "Email service returned 401" })
      .mockResolvedValueOnce({ ok: true as const, providerId: "email-2" });
    const deps = {
      store,
      matchCustomer: async () =>
        matchDakOrderCustomer("pat@example.com", {
          resolveLegacy: async () => legacy("M1"),
          resolveMemberstack: async () => ({ ok: true, member: member() }),
          listLicenses: (id: string) => store.listForMember(id),
        }),
      memberHasPlan: async () => assigned,
      addPlan: async () => {
        assigned = true;
      },
      sendEmail,
    };

    const failed = await fulfillDakOrder(
      { orderEmail: "pat@example.com", version: "DesignaKnit 9", licenseNumber: "DK-100", ...editedEmail },
      deps,
    );
    expect(failed.license.state).toBe("saved");
    expect(failed.email.state).toBe("failed");
    expect(store.rows).toHaveLength(1);

    const retried = await fulfillDakOrder(
      { orderEmail: "pat@example.com", version: "DesignaKnit 9", licenseNumber: "DK-100", ...editedEmail },
      deps,
    );
    expect(retried.license.state).toBe("already_saved");
    expect(retried.email.state).toBe("sent");
    expect(sendEmail).toHaveBeenCalledTimes(2);
    expect(store.rows).toHaveLength(1);
    expect(store.rows[0]?.licenseNumber).toBe("DK-100");
  });

  it("adds a removed plan back before sending the saved license email", async () => {
    const store = memoryStore();
    let assigned = true;
    const addPlan = vi.fn(async () => {
      assigned = true;
    });
    const sendEmail = vi
      .fn()
      .mockResolvedValueOnce({ ok: false as const, error: "Email service returned 401" })
      .mockResolvedValueOnce({ ok: true as const, providerId: "email-2" });
    const deps = {
      store,
      matchCustomer: async () =>
        matchDakOrderCustomer("pat@example.com", {
          resolveLegacy: async () => legacy("M1"),
          resolveMemberstack: async () => ({ ok: true, member: member() }),
          listLicenses: (id: string) => store.listForMember(id),
        }),
      memberHasPlan: async () => assigned,
      addPlan,
      sendEmail,
    };

    const failed = await fulfillDakOrder(
      { orderEmail: "pat@example.com", version: "DesignaKnit 9", licenseNumber: "DK-100", ...editedEmail },
      deps,
    );
    expect(failed.plan.state).toBe("already_assigned");
    expect(failed.email.state).toBe("failed");
    expect(addPlan).not.toHaveBeenCalled();

    assigned = false;
    const retried = await fulfillDakOrder(
      { orderEmail: "pat@example.com", version: "DesignaKnit 9", licenseNumber: "DK-100", ...editedEmail },
      deps,
    );
    expect(retried.license.state).toBe("already_saved");
    expect(retried.plan.state).toBe("added");
    expect(retried.email.state).toBe("sent");
    expect(addPlan).toHaveBeenCalledTimes(1);
    expect(sendEmail).toHaveBeenCalledTimes(2);
    expect(sendEmail).toHaveBeenLastCalledWith(sentEmail);
    expect(store.rows).toHaveLength(1);
  });

  it("holds the email when the subject or message is missing", async () => {
    const store = memoryStore();
    const sendEmail = vi.fn();
    const result = await fulfillDakOrder(
      { orderEmail: "pat@example.com", version: "DesignaKnit 9", licenseNumber: "DK-100", emailSubject: "Subject", emailBody: "  " },
      {
        store,
        matchCustomer: async () =>
          matchDakOrderCustomer("pat@example.com", {
            resolveLegacy: async () => legacy("M1"),
            resolveMemberstack: async () => ({ ok: true, member: member() }),
          }),
        sendEmail,
      },
    );
    expect(result.ok).toBe(false);
    expect(result.attention).toContain("email subject and message");
    expect(result.license.state).toBe("skipped");
    expect(result.email.state).toBe("skipped");
    expect(sendEmail).not.toHaveBeenCalled();
    expect(store.rows).toHaveLength(0);
  });

  it("retries a failed email with the edited text and checks the plan again", async () => {
    const store = memoryStore();
    let assigned = true;
    const addPlan = vi.fn(async () => {
      assigned = true;
    });
    const sendEmail = vi
      .fn()
      .mockResolvedValueOnce({ ok: false as const, error: "Email service returned 401" })
      .mockResolvedValueOnce({ ok: true as const, providerId: "email-2" });
    const deps = {
      store,
      matchCustomer: async () =>
        matchDakOrderCustomer("pat@example.com", {
          resolveLegacy: async () => legacy("M1"),
          resolveMemberstack: async () => ({ ok: true, member: member() }),
          listLicenses: (id: string) => store.listForMember(id),
        }),
      memberHasPlan: async () => assigned,
      addPlan,
      sendEmail,
    };
    const failed = await fulfillDakOrder(
      { orderEmail: "pat@example.com", version: "DesignaKnit 9", licenseNumber: "DK-100", ...editedEmail },
      deps,
    );
    expect(failed.email.state).toBe("failed");
    assigned = false;
    const revised = {
      ...editedEmail,
      emailSubject: "Revised subject",
      emailBody: "Revised message for the same license.",
    };
    const retried = await fulfillDakOrder(
      { orderEmail: "pat@example.com", version: "DesignaKnit 9", licenseNumber: "DK-100", ...revised },
      deps,
    );
    expect(retried.license.state).toBe("already_saved");
    expect(retried.plan.state).toBe("added");
    expect(retried.email.state).toBe("sent");
    expect(addPlan).toHaveBeenCalledTimes(1);
    expect(sendEmail).toHaveBeenLastCalledWith({
      to: "pat@example.com",
      subject: "Revised subject",
      text: "Revised message for the same license.",
    });
    expect(store.rows).toHaveLength(1);
  });

  it("does not send when the customer match is blocked", async () => {
    const sendEmail = vi.fn();
    const result = await fulfillDakOrder(
      { orderEmail: "pat@example.com", version: "DesignaKnit 9", licenseNumber: "DK-100", ...editedEmail },
      {
        store: memoryStore(),
        matchCustomer: async () => ({ ok: false, attention: "No Watson customer has this order email." }),
        sendEmail,
      },
    );
    expect(result.ok).toBe(false);
    expect(result.email.state).toBe("skipped");
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("treats the exact free plan as already assigned and ignores other plans", () => {
    expect(memberHasDakQuickStartPlan(member("mem_pat", "pat@example.com", ["pln_other", DAK_QUICK_START_PLAN_ID]))).toBe(true);
    expect(memberHasDakQuickStartPlan(member("mem_pat", "pat@example.com", ["pln_other"]))).toBe(false);
    expect(memberDakQuickStartPlanIsActive(member("mem_pat", "pat@example.com", [DAK_QUICK_START_PLAN_ID]))).toBe(true);
    expect(memberDakQuickStartPlanIsActive({ planConnections: [{ planId: DAK_QUICK_START_PLAN_ID, status: "CANCELED" }] })).toBe(false);
    expect(
      memberHasDakQuickStartPlan({
        planConnections: [{ planId: DAK_QUICK_START_PLAN_ID, status: "CANCELED" }],
      }),
    ).toBe(false);
  });

  it("reads customer notes from the saved license without writing a note", async () => {
    const queryFn = vi.fn(async () => [
      { dak_version: "DesignaKnit 9", license_number: "DEV-TEST-NOT-A-REAL-LICENSE" },
    ]);
    const notes = await listDakLicenseNotes("4852B7FA-47E3-4EAF-AA0B-C80DA95B564D", queryFn);
    expect(notes).toEqual([
      { dakVersion: "DesignaKnit 9", licenseNumber: "DEV-TEST-NOT-A-REAL-LICENSE" },
    ]);
    expect(queryFn).toHaveBeenCalledTimes(1);
    const sql = String(queryFn.mock.calls[0]?.[0]);
    expect(sql).toContain("FROM watson_dak_customer_licenses");
    expect(sql).not.toMatch(/\bINSERT\b/i);
    expect(sql).not.toMatch(/\bUPDATE\b/i);
    expect(sql).not.toMatch(/\bDELETE\b/i);
  });

  it("inserts a customer license without replacing older license numbers", () => {
    expect(INSERT_DAK_CUSTOMER_LICENSE_SQL).toContain("ON CONFLICT (legacy_memberid, license_number) DO NOTHING");
    expect(INSERT_DAK_CUSTOMER_LICENSE_SQL).not.toMatch(/DELETE/i);
    expect(INSERT_DAK_CUSTOMER_LICENSE_SQL).not.toContain("license_number = EXCLUDED.license_number");
  });
});
