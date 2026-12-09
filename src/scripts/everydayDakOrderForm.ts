import { DAK_ORDER_EMAIL_SUBJECT, buildDakOrderEmailText } from "../lib/watson/dakOrderEmail";

interface DakLicenseSummary {
  licenseNumber: string;
  dakVersion: string;
  emailSentAt: string | null;
  emailStatus: string;
  emailError: string | null;
  planStatus: string;
  planError: string | null;
}

interface DakCustomer {
  legacyMemberid: string;
  memberstackId: string;
  customerName: string;
  firstName: string | null;
  recipientEmail: string;
  licenses: DakLicenseSummary[];
}

interface FulfillmentPayload {
  ok?: boolean;
  attention?: string | null;
  license?: { state: string; message: string };
  plan?: { state: string; message: string };
  email?: { state: string; message: string; sentAt: string | null };
  customer?: DakCustomer | null;
}

function text(root: ParentNode, selector: string): string {
  const field = root.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector);
  return field?.value.trim() ?? "";
}

function sentMessage(recipient: string, sentAt: string): string {
  const when = new Date(sentAt);
  const local = Number.isNaN(when.getTime())
    ? sentAt
    : when.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  return `Email sent to ${recipient} at ${local}.`;
}

function stepNeedingAttention(payload: FulfillmentPayload): string {
  if (payload.attention) return payload.attention;
  if (payload.license?.state === "failed") return `License needs attention: ${payload.license.message}`;
  if (payload.plan?.state === "failed" || payload.plan?.state === "in_progress") {
    return `Plan needs attention: ${payload.plan.message}`;
  }
  if (payload.email?.state === "failed" || payload.email?.state === "in_progress") {
    return `Email needs attention: ${payload.email.message}`;
  }
  return "";
}

export function initEverydayDakOrderForm(root: HTMLElement): void {
  root.addEventListener("submit", (event) => event.preventDefault());
  const lookupUrl = root.dataset.lookupUrl || "";
  const fulfillUrl = root.dataset.fulfillUrl || "";
  const attention = root.querySelector<HTMLElement>("[data-dak-attention]");
  const match = root.querySelector<HTMLElement>("[data-dak-match]");
  const customerName = root.querySelector<HTMLElement>("[data-dak-customer-name]");
  const recipient = root.querySelector<HTMLElement>("[data-dak-recipient]");
  const firstName = root.querySelector<HTMLInputElement>("[data-dak-first-name]");
  const subject = root.querySelector<HTMLInputElement>("[data-dak-subject]");
  const body = root.querySelector<HTMLTextAreaElement>("[data-dak-body]");
  const saveButton = root.querySelector<HTMLButtonElement>("[data-dak-save]");
  const status = root.querySelector<HTMLElement>("[data-dak-status]");
  let customer: DakCustomer | null = null;
  let sending = false;
  let subjectDirty = false;
  let bodyDirty = false;

  function setAttention(message: string): void {
    if (!attention) return;
    attention.hidden = !message;
    attention.textContent = message;
  }

  function currentLicense(): DakLicenseSummary | null {
    const number = text(root, "[data-dak-license]");
    return customer?.licenses.find((item) => item.licenseNumber === number) ?? null;
  }

  function applyTemplate(): void {
    const name = text(root, "[data-dak-first-name]");
    const dakVersion = text(root, "[data-dak-version]");
    const licenseNumber = text(root, "[data-dak-license]");
    const ready = Boolean(customer && name && dakVersion && licenseNumber);
    if (subject && !subjectDirty) subject.value = ready ? DAK_ORDER_EMAIL_SUBJECT : "";
    if (body && !bodyDirty) {
      body.value = ready ? buildDakOrderEmailText({ firstName: name, version: dakVersion, licenseNumber }) : "";
    }
  }

  function renderForm(): void {
    applyTemplate();
    const ready = Boolean(
      customer &&
        text(root, "[data-dak-first-name]") &&
        text(root, "[data-dak-version]") &&
        text(root, "[data-dak-license]") &&
        text(root, "[data-dak-subject]") &&
        text(root, "[data-dak-body]"),
    );
    const existing = currentLicense();
    const alreadySent = Boolean(existing?.emailSentAt);
    if (saveButton) {
      saveButton.disabled = sending || !ready || alreadySent;
      saveButton.textContent = "Save and Send";
    }
    if (alreadySent && status && existing?.emailSentAt) {
      status.textContent = sentMessage(customer?.recipientEmail || "", existing.emailSentAt);
    }
  }

  function showCustomer(next: DakCustomer): void {
    customer = next;
    if (match) match.hidden = false;
    if (customerName) {
      customerName.textContent = `${next.customerName} (${next.legacyMemberid})`;
    }
    if (recipient) recipient.textContent = next.recipientEmail;
    if (firstName && !firstName.value) {
      firstName.value = next.firstName ?? "";
      firstName.readOnly = Boolean(next.firstName);
      firstName.required = !next.firstName;
    }
    renderForm();
  }

  function showResult(payload: FulfillmentPayload): void {
    const problem = stepNeedingAttention(payload);
    setAttention(problem);
    if (payload.customer) showCustomer(payload.customer);
    if (!status) return;
    const sentAt = payload.email?.sentAt;
    if ((payload.email?.state === "sent" || payload.email?.state === "already_sent") && sentAt) {
      const who = payload.customer?.recipientEmail || recipient?.textContent || "";
      status.textContent = sentMessage(who, sentAt);
      return;
    }
    const lines = [
      payload.license ? `License: ${payload.license.message}` : "",
      payload.plan ? `Plan: ${payload.plan.message}` : "",
      payload.email ? `Email: ${payload.email.message}` : "",
    ].filter(Boolean);
    status.textContent = lines.join("\n");
  }

  root.querySelector("[data-dak-lookup]")?.addEventListener("click", async () => {
    setAttention("");
    if (status) status.textContent = "";
    customer = null;
    subjectDirty = false;
    bodyDirty = false;
    if (match) match.hidden = true;
    const orderEmail = text(root, "[data-dak-email]");
    const response = await fetch(lookupUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderEmail }),
    });
    const payload = (await response.json()) as { ok?: boolean; attention?: string; customer?: DakCustomer };
    if (!payload.ok || !payload.customer) {
      setAttention(payload.attention || "The customer match needs attention.");
      if (saveButton) saveButton.disabled = true;
      return;
    }
    if (firstName) firstName.value = "";
    showCustomer(payload.customer);
  });

  for (const selector of ["[data-dak-first-name]", "[data-dak-version]", "[data-dak-license]"]) {
    root.querySelector(selector)?.addEventListener("input", () => renderForm());
  }
  subject?.addEventListener("input", () => {
    subjectDirty = true;
    renderForm();
  });
  body?.addEventListener("input", () => {
    bodyDirty = true;
    renderForm();
  });

  root.querySelector("[data-dak-save]")?.addEventListener("click", async () => {
    if (!customer || sending) return;
    sending = true;
    renderForm();
    setAttention("");
    const response = await fetch(fulfillUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderEmail: text(root, "[data-dak-email]"),
        firstName: text(root, "[data-dak-first-name]"),
        version: text(root, "[data-dak-version]"),
        licenseNumber: text(root, "[data-dak-license]"),
        emailSubject: text(root, "[data-dak-subject]"),
        emailBody: text(root, "[data-dak-body]"),
      }),
    });
    const payload = (await response.json()) as FulfillmentPayload;
    sending = false;
    showResult(payload);
    renderForm();
  });
}
