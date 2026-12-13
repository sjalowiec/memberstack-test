import { beforeEach, describe, expect, it } from "vitest";

import { CONTACT_NOTIFICATION_RECIPIENT } from "../contact/sendContactNotificationEmail";
import {
  skillBuilderHelpIdentityKey,
  skillBuilderHelpNoticeKey,
  SKILL_BUILDER_HELP_SOURCE,
} from "./skillBuilderHelp";
import { handleSkillBuilderHelpRequest, type SkillBuilderHelpStore } from "./skillBuilderHelpServer";

function memoryStore(): SkillBuilderHelpStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    async get(key) {
      return data.get(key) ?? null;
    },
    async set(key, value, options) {
      if (options?.onlyIfNew && data.has(key)) return { modified: false };
      data.set(key, value);
      return { modified: true };
    },
    async delete(key) {
      data.delete(key);
    },
  };
}

function memberClient() {
  return {
    async verifyMemberToken(token: string) {
      return token === "good-token" ? { id: "mem_verified" } : null;
    },
    async getMember(id: string) {
      if (id !== "mem_verified") return null;
      return {
        auth: { email: "tester@example.com", firstName: "Test", lastName: "Knitter" },
      };
    },
  };
}

function post(body: Record<string, unknown>, token?: string): Request {
  return new Request("https://kin-dev.netlify.app/.netlify/functions/skill-builder-help", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
}

describe("skill builder help requests", () => {
  let store: ReturnType<typeof memoryStore>;
  let messages: Array<Record<string, unknown>>;
  let emails: Array<{ subject: string; text: string; replyTo: string }>;
  let sentTo: string[];

  beforeEach(() => {
    store = memoryStore();
    messages = [];
    emails = [];
    sentTo = [];
  });

  function deps(extra: Record<string, unknown> = {}) {
    return {
      now: () => "2026-12-13T18:00:00.000Z",
      store,
      rateLimit: new Map(),
      getClient: () => memberClient(),
      listCms: async () => [
        { reactionId: "skill-builder-cms-123", title: "Mock Ribbing", slug: "mock-ribbing" },
      ],
      verifyTurnstile: async () => ({ ok: true as const }),
      insertMessage: async (input: Record<string, unknown>) => {
        const record = { id: `msg-${messages.length + 1}`, message: String(input.message) };
        messages.push({ ...input, id: record.id });
        return record;
      },
      appendMessage: async (id: string, message: string) => {
        const found = messages.find((item) => item.id === id);
        if (!found) return { ok: false as const, error: "Message not found.", status: 404 };
        found.message = message;
        return { ok: true as const, value: { id, message } };
      },
      getMessage: async (id: string) => {
        const found = messages.find((item) => item.id === id);
        return found ? { id, message: String(found.message) } : null;
      },
      recordNotification: async () => undefined,
      sendEmail: async (email: { subject: string; text: string; replyTo: string }) => {
        emails.push(email);
        sentTo.push(CONTACT_NOTIFICATION_RECIPIENT);
        return { ok: true as const };
      },
      ...extra,
    };
  }

  it("notifies Sue once for a verified member and ignores a client member id", async () => {
    const body = {
      action: "notify",
      skillBuilderId: "skill-builder-round-neckline-shaped-shoulders",
      pagePath: "/learn/skill-builders/round-necklines-shaped-shoulders/shallow-back",
      memberId: "mem_attacker",
      email: "someone-else@example.com",
    };
    const first = await handleSkillBuilderHelpRequest(post(body, "good-token"), deps());
    const second = await handleSkillBuilderHelpRequest(post(body, "good-token"), deps());

    expect(first.status).toBe(200);
    expect(await second.json()).toMatchObject({ ok: true, alreadyNotified: true });
    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatchObject({
      name: "Test Knitter",
      email: "tester@example.com",
      subject: "Skill Builder Help - Round Neckline with Shaped Shoulders",
      source: SKILL_BUILDER_HELP_SOURCE,
      pageUrl:
        "https://kin-dev.netlify.app/learn/skill-builders/round-necklines-shaped-shoulders/shallow-back",
    });
    expect(String(messages[0]?.message)).toContain("Verified Memberstack session");
    expect(String(messages[0]?.message)).not.toContain("mem_attacker");
    expect(emails).toHaveLength(1);
    expect(emails[0]?.replyTo).toBe("tester@example.com");
    expect(emails[0]?.subject).toBe("Skill Builder Help - Round Neckline with Shaped Shoulders");
    expect(sentTo).toEqual(["sue@knititnow.com"]);
  });

  it("appends a later note to the same contact message and emails Sue again", async () => {
    const shared = deps();
    await handleSkillBuilderHelpRequest(
      post(
        {
          action: "notify",
          skillBuilderId: "skill-builder-cms-123",
          pagePath: "/learn/skill-builders/mock-ribbing",
        },
        "good-token",
      ),
      shared,
    );
    const details = await handleSkillBuilderHelpRequest(
      post(
        {
          action: "details",
          skillBuilderId: "skill-builder-cms-123",
          pagePath: "/learn/skill-builders/mock-ribbing",
          details: "I lost the wrap on row 4.",
        },
        "good-token",
      ),
      shared,
    );

    expect(details.status).toBe(200);
    expect(messages).toHaveLength(1);
    expect(String(messages[0]?.message)).toContain("I lost the wrap on row 4.");
    expect(String(messages[0]?.subject)).toBe("Skill Builder Help - Mock Ribbing");
    expect(emails).toHaveLength(2);
    expect(emails[1]?.text).toContain("Additional details were added");
    expect(emails[1]?.replyTo).toBe("tester@example.com");
  });

  it("requires an email and does not email Sue for an anonymous click without one", async () => {
    const response = await handleSkillBuilderHelpRequest(
      post({
        action: "details",
        skillBuilderId: "skill-builder-short-rows",
        pagePath: "/learn/skill-builders/short-rows",
        details: "Help",
      }),
      deps(),
    );
    expect(response.status).toBe(400);
    expect(messages).toHaveLength(0);
    expect(emails).toHaveLength(0);
  });

  it("sends one anonymous request after an email is entered", async () => {
    const shared = deps();
    const response = await handleSkillBuilderHelpRequest(
      post({
        action: "details",
        skillBuilderId: "skill-builder-short-rows",
        pagePath: "/learn/skill-builders/short-rows",
        email: "visitor@example.com",
        details: "The short row is confusing.",
        turnstileToken: "token",
      }),
      shared,
    );
    expect(response.status).toBe(200);
    expect(messages[0]).toMatchObject({
      email: "visitor@example.com",
      name: "Not signed in",
      source: SKILL_BUILDER_HELP_SOURCE,
    });
    expect(emails[0]?.replyTo).toBe("visitor@example.com");

    const repeat = await handleSkillBuilderHelpRequest(
      post({
        action: "details",
        skillBuilderId: "skill-builder-short-rows",
        pagePath: "/learn/skill-builders/short-rows",
        email: "visitor@example.com",
        turnstileToken: "token",
      }),
      shared,
    );
    expect(await repeat.json()).toMatchObject({ alreadyNotified: true });
    expect(emails).toHaveLength(1);
  });

  it("saves again when a sent notice points at a contact message that is missing", async () => {
    const shared = deps();
    const key = skillBuilderHelpNoticeKey(
      "skill-builder-round-neckline-shaped-shoulders",
      skillBuilderHelpIdentityKey({ memberId: "mem_verified" }),
    );
    shared.store.data.set(
      key,
      JSON.stringify({
        status: "saved",
        contactMessageId: "128cb538-3bfc-4c0e-80ff-12d863d604a5",
        notificationSent: true,
        createdAt: "2026-12-13T15:28:27.878Z",
        skillBuilderId: "skill-builder-round-neckline-shaped-shoulders",
      }),
    );

    const response = await handleSkillBuilderHelpRequest(
      post(
        {
          action: "notify",
          skillBuilderId: "skill-builder-round-neckline-shaped-shoulders",
          pagePath: "/learn/skill-builders/round-necklines-shaped-shoulders/shallow-back",
        },
        "good-token",
      ),
      shared,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true, alreadyNotified: false });
    expect(messages).toHaveLength(1);
    expect(messages[0]?.id).not.toBe("128cb538-3bfc-4c0e-80ff-12d863d604a5");
    expect(emails).toHaveLength(1);
    expect(shared.store.data.get(key)).toContain(String(messages[0]?.id));
  });

  it("does not email Sue when the saved contact message cannot be read", async () => {
    const response = await handleSkillBuilderHelpRequest(
      post(
        {
          action: "notify",
          skillBuilderId: "skill-builder-round-neckline-shaped-shoulders",
          pagePath: "/learn/skill-builders/round-necklines-shaped-shoulders/shallow-back",
        },
        "good-token",
      ),
      deps({
        getMessage: async () => null,
      }),
    );

    expect(response.status).toBe(500);
    expect(emails).toHaveLength(0);
  });
});
