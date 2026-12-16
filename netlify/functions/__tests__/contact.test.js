import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { handleContactPost, handler } from "../contact.js";
import {
  SET_IN_SLEEVE_TESTER_FEEDBACK_SOURCE,
  SET_IN_SLEEVE_TESTER_FEEDBACK_SUBJECT,
  SET_IN_SLEEVE_TESTER_NO_FOLLOW_UP_EMAIL,
} from "../../../src/lib/patterns/setInSleeveTesterSampleFeedback.ts";
import { TURNSTILE_VERIFY_URL } from "../lib/turnstile.js";
import {
  MAX_CONTACT_IMAGE_BYTES,
  MAX_CONTACT_IMAGES,
  contactImageCountError,
  contactImageTooLargeError,
  contactImageTotalError,
  contactImageTypeError,
} from "../../../src/lib/contact/contactImages.ts";

function createMemoryPersistence() {
  const messages = [];
  return {
    messages,
    failWrites: false,
    async persistMessage(input) {
      if (this.failWrites) throw new Error("database write failed");
      const record = {
        id: input.id || `msg-${messages.length + 1}`,
        status: "new",
        notificationEmailSent: false,
        notificationEmailError: null,
        ...input,
      };
      messages.push(record);
      return record;
    },
    async recordNotification(id, patch) {
      const record = messages.find((message) => message.id === id);
      if (!record) throw new Error("missing message");
      record.notificationEmailSent = patch.notificationEmailSent;
      record.notificationEmailError = patch.notificationEmailError ?? null;
    },
  };
}

function makeContactRequest(fields, headers = {}, images = []) {
  const form = new FormData();
  const defaults = {
    "bot-field": "",
    "cf-turnstile-response": "valid-turnstile-token",
  };
  for (const [key, value] of Object.entries({ ...defaults, ...fields })) {
    if (value === undefined) continue;
    form.set(key, value);
  }
  for (const image of images) {
    form.append("images", image);
  }
  return new Request("https://example.com/.netlify/functions/contact", {
    method: "POST",
    headers,
    body: form,
  });
}

function contactImage(name, bytes, type = "image/jpeg") {
  return new File([bytes], name, { type });
}

function resendPayload(fetchMock) {
  const call = fetchMock.mock.calls.find(
    (entry) => String(entry[0]) === "https://api.resend.com/emails",
  );
  expect(call).toBeTruthy();
  return JSON.parse(call[1].body);
}

function turnstileSuccessResponse() {
  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

describe("contact submission handler", () => {
  /** @type {ReturnType<typeof createMemoryPersistence>} */
  let persistence;
  let fetchImpl;
  let clock;

  beforeEach(() => {
    persistence = createMemoryPersistence();
    clock = 0;
    globalThis.__kbmRateLimit = new Map();
    fetchImpl = vi.fn(async (url) => {
      if (String(url) === TURNSTILE_VERIFY_URL) {
        return turnstileSuccessResponse();
      }
      return new Response("{}", { status: 200 });
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
    globalThis.__kbmRateLimit = new Map();
  });

  function deps(overrides = {}) {
    return {
      persistMessage: (input) => persistence.persistMessage(input),
      recordNotification: (id, patch) => persistence.recordNotification(id, patch),
      fetchImpl,
      getResendApiKey: () => "test-resend-key",
      getTurnstileSecretKey: () => "turnstile_test_secret",
      getFromAddress: () => "Knit It Now <sue@knititnow.com>",
      nowIso: () => {
        clock += 1;
        return `2026-07-19T12:00:0${clock}.000Z`;
      },
      ...overrides,
    };
  }

  it("stores a valid contact page submission before sending email", async () => {
    const order = [];
    const req = makeContactRequest({
      name: " Sue Tester ",
      email: " visitor@example.com ",
      message: " Please help with my gauge ",
      form_source: "contact_page",
      page_url: "https://example.com/contact",
      "bot-field": "",
    });

    const res = await handleContactPost(
      req,
      null,
      deps({
        persistMessage: async (input) => {
          order.push("storage");
          return persistence.persistMessage(input);
        },
        fetchImpl: vi.fn(async (url) => {
          if (String(url) === TURNSTILE_VERIFY_URL) {
            return turnstileSuccessResponse();
          }
          order.push("email");
          return new Response("{}", { status: 200 });
        }),
      }),
    );
    expect(res.status).toBe(200);
    expect(order).toEqual(["storage", "email"]);

    expect(persistence.messages).toHaveLength(1);
    expect(persistence.messages[0]).toMatchObject({
      status: "new",
      name: "Sue Tester",
      email: "visitor@example.com",
      message: "Please help with my gauge",
      source: "contact_page",
      pageUrl: "https://example.com/contact",
      notificationEmailSent: true,
    });
  });

  it("stores the sitewide contact modal, Help Hub, and video search forms", async () => {
    const cases = [
      {
        name: "Pat",
        email: "pat@example.com",
        message: "Footer question",
        form_source: "footer",
        page_url: "https://example.com/patterns",
      },
      {
        firstName: "Ada",
        email: "ada@example.com",
        question: "The carriage is jamming",
        form_source: "help-hub",
        page_url: "https://example.com/help-hub",
      },
      {
        firstName: "Bea",
        email: "bea@example.com",
        question: "I searched for tuck stitch",
        form_source: "help-hub",
        page_url: "https://example.com/video-search",
      },
    ];

    for (const fields of cases) {
      const res = await handleContactPost(
        makeContactRequest({ ...fields, "bot-field": "" }),
        null,
        deps(),
      );
      expect(res.status).toBe(200);
    }

    expect(persistence.messages.map((message) => message.source)).toEqual([
      "footer",
      "help-hub",
      "help-hub",
    ]);
    expect(persistence.messages[1].name).toBe("Ada");
    expect(persistence.messages[1].message).toBe("The carriage is jamming");
    expect(persistence.messages[2].pageUrl).toBe("https://example.com/video-search");
    expect(
      fetchImpl.mock.calls.filter((call) => String(call[0]) === TURNSTILE_VERIFY_URL),
    ).toHaveLength(3);
    expect(
      fetchImpl.mock.calls.filter((call) => String(call[0]) === "https://api.resend.com/emails"),
    ).toHaveLength(3);
  });

  it("keeps the saved message when notification email fails", async () => {
    fetchImpl = vi.fn(async (url) => {
      if (String(url) === TURNSTILE_VERIFY_URL) {
        return turnstileSuccessResponse();
      }
      return new Response("nope", { status: 500 });
    });

    const res = await handleContactPost(
      makeContactRequest({
        name: "Sue",
        email: "visitor@example.com",
        message: "Still need help",
        "bot-field": "",
      }),
      null,
      deps({ fetchImpl }),
    );
    expect(res.status).toBe(502);
    expect(await res.text()).toMatch(/couldn't send your message/i);
    expect(String(res.headers.get("content-type"))).toMatch(/text\/plain/);
    expect(persistence.messages).toHaveLength(1);
    expect(persistence.messages[0].notificationEmailSent).toBe(false);
    expect(persistence.messages[0].notificationEmailError).toMatch(/Resend API error 500/);
    expect(persistence.messages[0].message).toBe("Still need help");
  });

  it("keeps the saved message when RESEND_API_KEY is missing", async () => {
    const res = await handleContactPost(
      makeContactRequest({
        name: "Sue",
        email: "visitor@example.com",
        message: "Key missing path",
        "bot-field": "",
      }),
      null,
      deps({ getResendApiKey: () => "" }),
    );
    expect(res.status).toBe(502);
    expect(await res.text()).toMatch(/couldn't send your message/i);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(String(fetchImpl.mock.calls[0][0])).toBe(TURNSTILE_VERIFY_URL);
    expect(persistence.messages).toHaveLength(1);
    expect(persistence.messages[0].notificationEmailSent).toBe(false);
    expect(persistence.messages[0].notificationEmailError).toMatch(/RESEND_API_KEY/);
  });

  it("returns an error and does not send email when the database write fails", async () => {
    persistence.failWrites = true;

    const res = await handleContactPost(
      makeContactRequest({
        name: "Sue",
        email: "visitor@example.com",
        message: "Should fail storage",
        "bot-field": "",
      }),
      null,
      deps(),
    );
    expect(res.status).toBe(500);
    expect(await res.text()).toMatch(/couldn't save/i);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(String(fetchImpl.mock.calls[0][0])).toBe(TURNSTILE_VERIFY_URL);
    expect(persistence.messages).toHaveLength(0);
  });

  it("rejects invalid submissions without storing them", async () => {
    const missingEmail = await handleContactPost(
      makeContactRequest({
        name: "Sue",
        email: "",
        message: "Hello",
        "bot-field": "",
      }),
      null,
      deps(),
    );
    const badEmail = await handleContactPost(
      makeContactRequest({
        name: "Sue",
        email: "not-an-email",
        message: "Hello",
        "bot-field": "",
      }),
      null,
      deps(),
    );
    const missingMessage = await handleContactPost(
      makeContactRequest({
        name: "Sue",
        email: "visitor@example.com",
        message: "   ",
        "bot-field": "",
      }),
      null,
      deps(),
    );

    expect(missingEmail.status).toBe(400);
    expect(badEmail.status).toBe(400);
    expect(missingMessage.status).toBe(400);
    expect(persistence.messages).toHaveLength(0);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("stores set-in sleeve sample feedback without a follow-up email", async () => {
    const res = await handleContactPost(
      makeContactRequest({
        name: "Set-in sleeve sample tester",
        email: "",
        subject: "something else",
        message: "Set-in sleeve sample feedback\n\nWhat I noticed was: The sleeve cap was clear.",
        form_source: SET_IN_SLEEVE_TESTER_FEEDBACK_SOURCE,
        page_url: "https://kin-dev.netlify.app/patterns/set-in-sleeve/sample/welcome",
        "bot-field": "",
      }),
      null,
      deps(),
    );

    expect(res.status).toBe(200);
    expect(persistence.messages).toHaveLength(1);
    expect(persistence.messages[0]).toMatchObject({
      name: "Set-in sleeve sample tester",
      email: SET_IN_SLEEVE_TESTER_NO_FOLLOW_UP_EMAIL,
      subject: SET_IN_SLEEVE_TESTER_FEEDBACK_SUBJECT,
      source: SET_IN_SLEEVE_TESTER_FEEDBACK_SOURCE,
      message: expect.stringContaining("What I noticed was: The sleeve cap was clear."),
    });
    const payload = resendPayload(fetchImpl);
    expect(payload.to).toBe("sue@knititnow.com");
    expect(payload.subject).toBe(SET_IN_SLEEVE_TESTER_FEEDBACK_SUBJECT);
    expect(payload.text).toContain("Follow-up email: not provided");
    expect(payload.from).not.toBe(SET_IN_SLEEVE_TESTER_NO_FOLLOW_UP_EMAIL);
    expect(payload.text).toContain(SET_IN_SLEEVE_TESTER_FEEDBACK_SUBJECT);
    expect(payload.reply_to).toBeUndefined();
  });

  it("keeps a follow-up email on set-in sleeve sample feedback", async () => {
    const res = await handleContactPost(
      makeContactRequest({
        name: "Set-in sleeve sample tester",
        email: "ada@example.com",
        message: "What I noticed was: The row numbers were easy to follow.",
        form_source: SET_IN_SLEEVE_TESTER_FEEDBACK_SOURCE,
        "bot-field": "",
      }),
      null,
      deps(),
    );

    expect(res.status).toBe(200);
    expect(persistence.messages[0].email).toBe("ada@example.com");
    const payload = resendPayload(fetchImpl);
    expect(payload.reply_to).toBe("ada@example.com");
    expect(payload.from).not.toBe("ada@example.com");
    expect(payload.text).toContain("Follow-up email: ada@example.com");
  });

  it("does not store honeypot submissions", async () => {
    const res = await handleContactPost(
      makeContactRequest({
        name: "Bot",
        email: "bot@example.com",
        message: "spam",
        "bot-field": "filled-by-bot",
      }),
      null,
      deps(),
    );
    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toBe("/contact/thanks/");
    expect(persistence.messages).toHaveLength(0);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("does not store rapid duplicate submissions past the existing rate limit", async () => {
    for (let i = 0; i < 5; i += 1) {
      const res = await handleContactPost(
        makeContactRequest({
          name: "Sue",
          email: "visitor@example.com",
          message: `Message ${i}`,
          "bot-field": "",
        }),
        null,
        deps(),
      );
      expect(res.status).toBe(200);
    }

    const blocked = await handleContactPost(
      makeContactRequest({
        name: "Sue",
        email: "visitor@example.com",
        message: "Message 6",
        "bot-field": "",
      }),
      null,
      deps(),
    );
    expect(blocked.status).toBe(302);
    expect(persistence.messages).toHaveLength(5);
    expect(persistence.messages.some((message) => message.message === "Message 6")).toBe(false);
  });

  it("parses a multipart HandlerEvent without calling the live database", async () => {
    const boundary = "----WebKitFormBoundaryLocalHostTest";
    const multipart = [
      `--${boundary}`,
      'Content-Disposition: form-data; name="name"',
      "",
      "Sue",
      `--${boundary}`,
      'Content-Disposition: form-data; name="email"',
      "",
      "visitor@example.com",
      `--${boundary}`,
      'Content-Disposition: form-data; name="message"',
      "",
      "Localhost contact page",
      `--${boundary}`,
      'Content-Disposition: form-data; name="bot-field"',
      "",
      "",
      `--${boundary}`,
      'Content-Disposition: form-data; name="cf-turnstile-response"',
      "",
      "valid-turnstile-token",
      `--${boundary}`,
      'Content-Disposition: form-data; name="form_source"',
      "",
      "contact_page",
      `--${boundary}--`,
      "",
    ].join("\r\n");

    const result = await handler(
      {
        httpMethod: "POST",
        path: "/.netlify/functions/contact",
        rawUrl: "http://localhost:4321/.netlify/functions/contact",
        headers: {
          "content-type": `multipart/form-data; boundary=${boundary}`,
          "content-length": String(Buffer.byteLength(multipart)),
        },
        body: multipart,
        isBase64Encoded: true,
      },
      deps(),
    );

    expect(result.statusCode).toBe(200);
    expect(String(result.body || "")).not.toMatch(/couldn't read the form submission/i);
    expect(persistence.messages[0]?.message).toBe("Localhost contact page");
    expect(persistence.messages[0]?.source).toBe("contact_page");
  });

  it("stores attachment details when an image is persisted", async () => {
    const form = new FormData();
    form.set("name", "Sue");
    form.set("email", "visitor@example.com");
    form.set("message", "With photo");
    form.set("bot-field", "");
    form.set("cf-turnstile-response", "valid-turnstile-token");
    form.set(
      "images",
      new File([new Uint8Array([1, 2, 3])], "gauge.jpg", { type: "image/jpeg" }),
    );
    const req = new Request("https://example.com/.netlify/functions/contact", {
      method: "POST",
      body: form,
    });

    const res = await handleContactPost(
      req,
      null,
      deps({
        persistImage: async () => ({
          link: "https://example.com/.netlify/functions/contact-image?id=contact%2Fabc.jpg&token=tok",
          warning: null,
          blobKey: "contact/abc.jpg",
          accessToken: "tok",
          contentType: "image/jpeg",
          originalFilename: "gauge.jpg",
        }),
      }),
    );
    expect(res.status).toBe(200);
    expect(persistence.messages[0].attachment).toEqual({
      blobKey: "contact/abc.jpg",
      accessToken: "tok",
      contentType: "image/jpeg",
      filename: "gauge.jpg",
    });
  });

  it("does not call Turnstile for rate-limited submissions", async () => {
    const ipHeaders = { "x-nf-client-connection-ip": "203.0.113.99" };

    for (let i = 0; i < 5; i += 1) {
      const res = await handleContactPost(
        makeContactRequest(
          {
            name: "Sue",
            email: "visitor@example.com",
            message: `rate ${i}`,
          },
          ipHeaders,
        ),
        null,
        deps(),
      );
      expect(res.status).toBe(200);
    }

    const turnstileCallsBeforeBlock = fetchImpl.mock.calls.filter(
      (call) => String(call[0]) === TURNSTILE_VERIFY_URL,
    ).length;
    expect(turnstileCallsBeforeBlock).toBe(5);
    expect(persistence.messages).toHaveLength(5);

    const blocked = await handleContactPost(
      makeContactRequest(
        {
          name: "Sue",
          email: "visitor@example.com",
          message: "rate blocked",
        },
        ipHeaders,
      ),
      null,
      deps(),
    );
    expect(blocked.status).toBe(302);
    expect(blocked.headers.get("Location")).toBe("/contact/thanks/");
    expect(
      fetchImpl.mock.calls.filter((call) => String(call[0]) === TURNSTILE_VERIFY_URL),
    ).toHaveLength(5);
    expect(persistence.messages).toHaveLength(5);
    expect(persistence.messages.some((message) => message.message === "rate blocked")).toBe(
      false,
    );
  });

  it("rejects a missing Turnstile token without storing or emailing", async () => {
    const res = await handleContactPost(
      makeContactRequest({
        name: "Sue",
        email: "visitor@example.com",
        message: "Missing token",
        "cf-turnstile-response": "",
      }),
      null,
      deps(),
    );
    expect(res.status).toBe(400);
    expect(await res.text()).toMatch(/couldn't verify/i);
    expect(persistence.messages).toHaveLength(0);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("rejects an invalid Turnstile token without storing or emailing", async () => {
    fetchImpl = vi.fn(async (url) => {
      if (String(url) === TURNSTILE_VERIFY_URL) {
        return new Response(
          JSON.stringify({ success: false, "error-codes": ["invalid-input-response"] }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response("{}", { status: 200 });
    });

    const res = await handleContactPost(
      makeContactRequest({
        name: "Sue",
        email: "visitor@example.com",
        message: "Bad token",
        "cf-turnstile-response": "bad-token",
      }),
      null,
      deps({ fetchImpl }),
    );
    expect(res.status).toBe(400);
    expect(persistence.messages).toHaveLength(0);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(String(fetchImpl.mock.calls[0][0])).toBe(TURNSTILE_VERIFY_URL);
  });

  it("rejects an expired Turnstile token without storing or emailing", async () => {
    fetchImpl = vi.fn(async () =>
      new Response(
        JSON.stringify({ success: false, "error-codes": ["timeout-or-duplicate"] }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const res = await handleContactPost(
      makeContactRequest({
        name: "Sue",
        email: "visitor@example.com",
        message: "Expired token",
        "cf-turnstile-response": "expired-token",
      }),
      null,
      deps({ fetchImpl }),
    );
    expect(res.status).toBe(400);
    expect(persistence.messages).toHaveLength(0);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("fails closed when TURNSTILE_SECRET_KEY is missing", async () => {
    const res = await handleContactPost(
      makeContactRequest({
        name: "Sue",
        email: "visitor@example.com",
        message: "No secret",
      }),
      null,
      deps({ getTurnstileSecretKey: () => "" }),
    );
    expect(res.status).toBe(500);
    expect(await res.text()).toMatch(/couldn't send your message/i);
    expect(persistence.messages).toHaveLength(0);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("sends a message with no images and does not add email attachments", async () => {
    const res = await handleContactPost(
      makeContactRequest({
        name: "Sue",
        email: "visitor@example.com",
        message: "No photo this time",
      }),
      null,
      deps(),
    );
    expect(res.status).toBe(200);
    expect(persistence.messages[0].attachment).toBeUndefined();
    const payload = resendPayload(fetchImpl);
    expect(payload.attachments).toBeUndefined();
    expect(payload.from).toBe("Knit It Now <sue@knititnow.com>");
    expect(payload.reply_to).toBe("visitor@example.com");
  });

  it("puts the customer email in Reply-To when the sender comes from CONTACT_FROM_EMAIL", async () => {
    const previous = process.env.CONTACT_FROM_EMAIL;
    process.env.CONTACT_FROM_EMAIL = "Knit It Now <sue@knititnow.com>";
    const { getFromAddress, ...withoutFrom } = deps();
    const res = await handleContactPost(
      makeContactRequest({
        name: "Sue",
        email: "visitor@example.com",
        message: "Reply to me",
      }),
      null,
      withoutFrom,
    );
    if (previous == null) delete process.env.CONTACT_FROM_EMAIL;
    else process.env.CONTACT_FROM_EMAIL = previous;

    expect(res.status).toBe(200);
    const payload = resendPayload(fetchImpl);
    expect(payload.from).toBe("Knit It Now <sue@knititnow.com>");
    expect(payload.reply_to).toBe("visitor@example.com");
    expect(getFromAddress).toBeTypeOf("function");
  });

  it("saves the message and does not send when the sender is the Resend testing address", async () => {
    const previous = process.env.CONTACT_FROM_EMAIL;
    process.env.CONTACT_FROM_EMAIL = "Knit It Now <onboarding@resend.dev>";
    const { getFromAddress, ...withoutFrom } = deps();
    const res = await handleContactPost(
      makeContactRequest({
        name: "Sue",
        email: "visitor@example.com",
        message: "Do not send from the sandbox",
      }),
      null,
      withoutFrom,
    );
    if (previous == null) delete process.env.CONTACT_FROM_EMAIL;
    else process.env.CONTACT_FROM_EMAIL = previous;

    expect(res.status).toBe(502);
    expect(persistence.messages).toHaveLength(1);
    expect(persistence.messages[0].notificationEmailSent).toBe(false);
    expect(persistence.messages[0].notificationEmailError).toMatch(/onboarding@resend\.dev/);
    expect(
      fetchImpl.mock.calls.filter((call) => String(call[0]) === "https://api.resend.com/emails"),
    ).toHaveLength(0);
    expect(getFromAddress).toBeTypeOf("function");
  });

  it("saves the message and logs a clear error when CONTACT_FROM_EMAIL is missing", async () => {
    const previous = process.env.CONTACT_FROM_EMAIL;
    delete process.env.CONTACT_FROM_EMAIL;
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { getFromAddress, ...withoutFrom } = deps();
    const res = await handleContactPost(
      makeContactRequest({
        name: "Sue",
        email: "visitor@example.com",
        message: "Sender missing",
      }),
      null,
      withoutFrom,
    );
    expect(res.status).toBe(502);
    expect(persistence.messages[0].notificationEmailSent).toBe(false);
    expect(persistence.messages[0].notificationEmailError).toMatch(/CONTACT_FROM_EMAIL is missing/);
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringMatching(/CONTACT_FROM_EMAIL is missing/),
      expect.objectContaining({ id: persistence.messages[0].id }),
    );
    if (previous == null) delete process.env.CONTACT_FROM_EMAIL;
    else process.env.CONTACT_FROM_EMAIL = previous;
    errorSpy.mockRestore();
    expect(
      fetchImpl.mock.calls.filter((call) => String(call[0]) === "https://api.resend.com/emails"),
    ).toHaveLength(0);
    expect(getFromAddress).toBeTypeOf("function");
  });

  it("attaches every accepted image to the contact email", async () => {
    const first = contactImage("gauge.jpg", new Uint8Array([1, 2, 3]));
    const second = contactImage("carriage.png", new Uint8Array([4, 5]), "image/png");
    const third = contactImage("gauge.jpg", new Uint8Array([6, 7, 8]));
    const persistImage = vi.fn(async (image) => ({
      link: `https://example.com/images/${encodeURIComponent(image.name)}`,
      warning: null,
      blobKey: `contact/${image.name}`,
      accessToken: "tok",
      contentType: image.type,
      originalFilename: image.name,
    }));

    const res = await handleContactPost(
      makeContactRequest(
        {
          name: "Sue",
          email: "visitor@example.com",
          message: "Three photos",
        },
        {},
        [first, second, third],
      ),
      null,
      deps({ persistImage }),
    );

    expect(res.status).toBe(200);
    expect(persistImage).toHaveBeenCalledTimes(1);
    expect(persistence.messages[0].attachment.filename).toBe("gauge.jpg");
    const payload = resendPayload(fetchImpl);
    expect(payload.attachments.map((item) => item.filename)).toEqual([
      "gauge.jpg",
      "carriage.png",
      "gauge-2.jpg",
    ]);
    expect(payload.attachments[0].content).toBe(Buffer.from(await first.arrayBuffer()).toString("base64"));
    expect(payload.attachments[1].content).toBe(Buffer.from(await second.arrayBuffer()).toString("base64"));
    expect(payload.attachments[2].content).toBe(Buffer.from(await third.arrayBuffer()).toString("base64"));
    expect(payload.attachments[1].content_type).toBe("image/png");
    expect(payload.text).toContain("gauge.jpg");
    expect(payload.text).toContain("carriage.png");
    expect(payload.text).toContain("gauge-2.jpg");
    expect(payload.html).toContain("carriage.png");
  });

  it("rejects too many images, an oversized image, a combined upload over 4MB, and a disallowed type", async () => {
    const fields = {
      name: "Sue",
      email: "visitor@example.com",
      message: "Photos",
    };
    const tooMany = await handleContactPost(
      makeContactRequest(
        fields,
        {},
        Array.from({ length: MAX_CONTACT_IMAGES + 1 }, (_, index) =>
          contactImage(`photo-${index}.jpg`, new Uint8Array([index + 1])),
        ),
      ),
      null,
      deps(),
    );
    const tooLarge = await handleContactPost(
      makeContactRequest(fields, {}, [
        contactImage("big.jpg", new Uint8Array(MAX_CONTACT_IMAGE_BYTES + 1)),
      ]),
      null,
      deps(),
    );
    const tooBigTogether = await handleContactPost(
      makeContactRequest(fields, {}, [
        contactImage("a.jpg", new Uint8Array(MAX_CONTACT_IMAGE_BYTES - 10)),
        contactImage("b.png", new Uint8Array(20), "image/png"),
      ]),
      null,
      deps(),
    );
    const wrongType = await handleContactPost(
      makeContactRequest(fields, {}, [
        contactImage("notes.gif", new Uint8Array([1, 2]), "image/gif"),
      ]),
      null,
      deps(),
    );

    expect(tooMany.status).toBe(400);
    expect(await tooMany.text()).toBe(contactImageCountError());
    expect(tooLarge.status).toBe(400);
    expect(await tooLarge.text()).toBe(contactImageTooLargeError());
    expect(tooBigTogether.status).toBe(400);
    expect(await tooBigTogether.text()).toBe(contactImageTotalError());
    expect(wrongType.status).toBe(400);
    expect(await wrongType.text()).toBe(contactImageTypeError());
    expect(persistence.messages).toHaveLength(0);
    expect(
      fetchImpl.mock.calls.filter((call) => String(call[0]) === "https://api.resend.com/emails"),
    ).toHaveLength(0);
  });

  it("fails closed when Turnstile verification network fails", async () => {
    fetchImpl = vi.fn(async () => {
      throw new Error("network down");
    });

    const res = await handleContactPost(
      makeContactRequest({
        name: "Sue",
        email: "visitor@example.com",
        message: "Network down",
      }),
      null,
      deps({ fetchImpl }),
    );
    expect(res.status).toBe(400);
    expect(persistence.messages).toHaveLength(0);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
