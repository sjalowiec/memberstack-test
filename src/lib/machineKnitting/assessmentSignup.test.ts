import { describe, expect, it, vi } from "vitest";
import type { ActiveCampaignClient, ActiveCampaignListStatus } from "../activecampaign/client";
import { EMAIL_LIST_SIGNUP_EXPECTED_HOST, EMAIL_LIST_SIGNUP_SOURCE_TAG } from "../email/emailListSignup";
import { VERIFIED_CONTACT_FROM_EMAIL } from "../email/resendConfig";
import { assessmentReplies } from "./assessmentEmail";
import {
  ASSESSMENT_SIGNUP_MESSAGES,
  ASSESSMENT_SIGNUP_TAG,
  handleAssessmentSignupRequest,
} from "./assessmentSignup";

const SAMPLE_EMAIL = "sue@knititnow.com";

interface FakeContact {
  id: string;
  listStatus: ActiveCampaignListStatus;
  tags: Set<string>;
  firstName: string | null;
}

function makeAc(seed: Record<string, FakeContact> = {}) {
  const contacts = new Map<string, FakeContact>(Object.entries(seed));
  let nextId = 100;
  const spies = {
    subscribeToList: vi.fn(),
    addTag: vi.fn(),
    resolveTagId: vi.fn(),
    syncContact: vi.fn(),
  };
  const findById = (id: string) => [...contacts.values()].find((contact) => contact.id === id);
  const client: ActiveCampaignClient = {
    async listExists() {
      return true;
    },
    async findContactByEmail(email) {
      const contact = contacts.get(email);
      return contact ? { id: contact.id, firstName: contact.firstName } : null;
    },
    async syncContact(input) {
      spies.syncContact(input);
      let contact = contacts.get(input.email);
      if (!contact) {
        contact = {
          id: `ac_${nextId++}`,
          listStatus: "not_on_list",
          tags: new Set(),
          firstName: input.firstName ?? null,
        };
        contacts.set(input.email, contact);
      } else if (input.firstName) {
        contact.firstName = input.firstName;
      }
      return { id: contact.id };
    },
    async getListStatus(contactId) {
      return findById(contactId)?.listStatus ?? "not_on_list";
    },
    async subscribeToList(contactId, listId) {
      spies.subscribeToList(contactId, listId);
      const contact = findById(contactId);
      if (contact) contact.listStatus = "active";
    },
    async resolveTagId(tagName, options) {
      spies.resolveTagId(tagName, options);
      return `tag_${tagName}`;
    },
    async contactHasTag(contactId, tagId) {
      return findById(contactId)?.tags.has(tagId) ?? false;
    },
    async addTag(contactId, tagId) {
      spies.addTag(contactId, tagId);
      findById(contactId)?.tags.add(tagId);
    },
  };
  return { client, spies };
}

const env = {
  ACTIVECAMPAIGN_API_KEY: "test-key",
  ACTIVECAMPAIGN_BASE_URL: `https://${EMAIL_LIST_SIGNUP_EXPECTED_HOST}`,
  ACTIVECAMPAIGN_KIN_LIST_ID: "77",
};

const resend = {
  apiKey: "test-resend-key",
  fromAddress: VERIFIED_CONTACT_FROM_EMAIL,
};

const sample = {
  firstName: "Sue",
  email: SAMPLE_EMAIL,
  q1: "machine",
  q2: "fit",
  q3: "hand",
  q4: "small",
};

function resendFetch() {
  const calls: Array<{ url: string; body: { to: string[]; text: string; html: string; from: string } }> = [];
  const fetchImpl = vi.fn(async (url: string, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body));
    calls.push({ url, body });
    return new Response(JSON.stringify({ id: "email_1" }), { status: 200 });
  });
  return { fetchImpl, calls };
}

describe("handleAssessmentSignupRequest", () => {
  it("emails the four replies and records a new opt-in with the assessment tag", async () => {
    const ac = makeAc();
    const sent = resendFetch();
    const result = await handleAssessmentSignupRequest(sample, {
      env,
      origin: "https://kin-dev.netlify.app",
      createClient: () => ac.client,
      resend,
      fetchImpl: sent.fetchImpl as typeof fetch,
      rateLimitStore: new Map(),
      clientIp: "203.0.113.10",
    });

    expect(result).toMatchObject({ ok: true, status: 200 });
    expect(sent.calls).toHaveLength(1);
    expect(sent.calls[0]?.url).toBe("https://api.resend.com/emails");
    expect(sent.calls[0]?.body.from).toBe(VERIFIED_CONTACT_FROM_EMAIL);
    expect(sent.calls[0]?.body.to).toEqual([SAMPLE_EMAIL]);
    expect(sent.calls[0]?.body.text.startsWith(
      "Thanks for taking my “Is Machine Knitting for You?” assessment.",
    )).toBe(true);
    expect(sent.calls[0]?.body.text.indexOf("Download my printable checklist:")).toBeLessThan(
      sent.calls[0]?.body.text.indexOf("Your biggest question"),
    );
    expect(sent.calls[0]?.body.text).toContain(assessmentReplies.q1.machine.text);
    expect(sent.calls[0]?.body.text).toContain(assessmentReplies.q2.fit.text);
    expect(sent.calls[0]?.body.text).toContain(assessmentReplies.q3.hand.text);
    expect(sent.calls[0]?.body.text).toContain(assessmentReplies.q4.small.text);
    expect(sent.calls[0]?.body.html).toContain(assessmentReplies.q1.machine.link?.href);
    expect(sent.calls[0]?.body.html).toContain(assessmentReplies.q4.small.link?.href);
    expect(sent.calls[0]?.body.text).toContain(
      "https://kin-dev.netlify.app/downloads/machine-knitting-starter-checklist.pdf",
    );
    expect(sent.calls[0]?.body.text).not.toMatch(/DEV test|one-time|sample answers/i);
    expect(ac.spies.syncContact).toHaveBeenCalledWith({
      email: SAMPLE_EMAIL,
      firstName: "Sue",
    });
    expect(ac.spies.subscribeToList).toHaveBeenCalledWith("ac_100", "77");
    expect(ac.spies.resolveTagId).toHaveBeenCalledWith(ASSESSMENT_SIGNUP_TAG, { create: true });
    expect(ac.spies.resolveTagId).not.toHaveBeenCalledWith(EMAIL_LIST_SIGNUP_SOURCE_TAG, expect.anything());
    expect(ac.spies.addTag).toHaveBeenCalledWith("ac_100", `tag_${ASSESSMENT_SIGNUP_TAG}`);
  });

  it("does not resubscribe or tag an unsubscribed contact, and still sends the results", async () => {
    const ac = makeAc({
      [SAMPLE_EMAIL]: {
        id: "ac_sue",
        listStatus: "unsubscribed",
        tags: new Set(),
        firstName: "Sue",
      },
    });
    const sent = resendFetch();
    const result = await handleAssessmentSignupRequest(sample, {
      env,
      origin: "https://kin-dev.netlify.app",
      createClient: () => ac.client,
      resend,
      fetchImpl: sent.fetchImpl as typeof fetch,
      rateLimitStore: new Map(),
      clientIp: "203.0.113.11",
    });

    expect(result.ok).toBe(true);
    expect(sent.calls).toHaveLength(1);
    expect(ac.spies.subscribeToList).not.toHaveBeenCalled();
    expect(ac.spies.addTag).not.toHaveBeenCalled();
  });

  it("tags an existing subscriber without subscribing again", async () => {
    const ac = makeAc({
      [SAMPLE_EMAIL]: {
        id: "ac_sue",
        listStatus: "active",
        tags: new Set(),
        firstName: "Patricia",
      },
    });
    const sent = resendFetch();
    await handleAssessmentSignupRequest(sample, {
      env,
      origin: "https://kin-dev.netlify.app",
      createClient: () => ac.client,
      resend,
      fetchImpl: sent.fetchImpl as typeof fetch,
      rateLimitStore: new Map(),
      clientIp: "203.0.113.12",
    });

    expect(ac.spies.syncContact).toHaveBeenCalledWith({
      email: SAMPLE_EMAIL,
      firstName: undefined,
    });
    expect(ac.spies.subscribeToList).not.toHaveBeenCalled();
    expect(ac.spies.addTag).toHaveBeenCalledWith("ac_sue", `tag_${ASSESSMENT_SIGNUP_TAG}`);
  });

  it("rejects a blank first name before sending anything", async () => {
    const ac = makeAc();
    const sent = resendFetch();
    for (const [index, firstName] of ["", "   ", undefined].entries()) {
      const result = await handleAssessmentSignupRequest(
        { ...sample, firstName },
        {
          env,
          origin: "https://kin-dev.netlify.app",
          createClient: () => ac.client,
          resend,
          fetchImpl: sent.fetchImpl as typeof fetch,
          rateLimitStore: new Map(),
          clientIp: `203.0.113.${30 + index}`,
        },
      );
      expect(result).toEqual({
        ok: false,
        status: 400,
        error: ASSESSMENT_SIGNUP_MESSAGES.missingFirstName,
      });
    }
    expect(sent.calls).toHaveLength(0);
    expect(ac.spies.syncContact).not.toHaveBeenCalled();
  });

  it("saves a first name when the contact has none, and starts the results email with the opening", async () => {
    const ac = makeAc({
      ["robin@example.com"]: {
        id: "ac_newish",
        listStatus: "active",
        tags: new Set(),
        firstName: null,
      },
    });
    const sent = resendFetch();
    const named = await handleAssessmentSignupRequest(
      { ...sample, email: "robin@example.com", firstName: "Robin" },
      {
        env,
        origin: "https://kin-dev.netlify.app",
        createClient: () => ac.client,
        resend,
        fetchImpl: sent.fetchImpl as typeof fetch,
        rateLimitStore: new Map(),
        clientIp: "203.0.113.15",
      },
    );
    expect(named.ok).toBe(true);
    expect(sent.calls[0]?.body.text.startsWith(
      "Thanks for taking my “Is Machine Knitting for You?” assessment.",
    )).toBe(true);
    expect(ac.spies.syncContact).toHaveBeenCalledWith({
      email: "robin@example.com",
      firstName: "Robin",
    });
  });

  it("emails any address on the DEV host", async () => {
    const ac = makeAc();
    const sent = resendFetch();
    const result = await handleAssessmentSignupRequest(
      { ...sample, email: "visitor@example.com", firstName: "Carlos" },
      {
        env,
        origin: "https://kin-dev.netlify.app",
        createClient: () => ac.client,
        resend,
        fetchImpl: sent.fetchImpl as typeof fetch,
        rateLimitStore: new Map(),
        clientIp: "203.0.113.13",
      },
    );

    expect(result).toMatchObject({ ok: true, status: 200 });
    expect(sent.calls[0]?.body.to).toEqual(["visitor@example.com"]);
    expect(sent.calls[0]?.body.text.startsWith(
      "Thanks for taking my “Is Machine Knitting for You?” assessment.",
    )).toBe(true);
    expect(ac.spies.subscribeToList).toHaveBeenCalled();
    expect(ac.spies.addTag).toHaveBeenCalled();
  });

  it("does not opt in when Resend rejects the email", async () => {
    const ac = makeAc();
    const fetchImpl = vi.fn(async () => new Response("no", { status: 401 }));
    const result = await handleAssessmentSignupRequest(sample, {
      env,
      origin: "https://kin-dev.netlify.app",
      createClient: () => ac.client,
      resend,
      fetchImpl: fetchImpl as typeof fetch,
      rateLimitStore: new Map(),
      clientIp: "203.0.113.14",
    });

    expect(result).toMatchObject({ ok: false, status: 502 });
    expect(ac.spies.subscribeToList).not.toHaveBeenCalled();
    expect(ac.spies.addTag).not.toHaveBeenCalled();
  });
});
