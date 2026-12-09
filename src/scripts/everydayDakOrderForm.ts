import { buildDakOrderEmailText } from "../lib/watson/dakOrderEmail";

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
  const field = root.querySelector<HTMLInputElement>(selector);
  return field?.value.trim() ?? "";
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
  const version = root.querySelector<HTMLInputElement>("[data-dak-version]");
  const license = root.querySelector<HTMLInputElement>("[data-dak-license]");
  const preview = root.querySelector<HTMLElement>("[data-dak-preview]");
  const saveButton = root.querySelector<HTMLButtonElement>("[data-dak-save]");
  const status = root.querySelector<HTMLElement>("[data-dak-status]");
  let customer: DakCustomer | null = null;
  let sending = false;

  function setAttention(message: string): void {
    if (!attention) return;
    attention.hidden = !message;
    attention.textContent = message;
  }

  function currentLicense(): DakLicenseSummary | null {
    const number = text(root, "[data-dak-license]");
    return customer?.licenses.find((item) => item.licenseNumber === number) ?? null;
  }

  function renderPreview(): void {
    const name = text(root, "[data-dak-first-name]");
    const dakVersion = text(root, "[data-dak-version]");
    const licenseNumber = text(root, "[data-dak-license]");
    const ready = Boolean(customer && name && dakVersion && licenseNumber);
    if (!preview) return;
    preview.textContent = ready
      ? buildDakOrderEmailText({ firstName: name, version: dakVersion, licenseNumber })
      : "";
    const existing = currentLicense();
    const alreadySent = Boolean(existing?.emailSentAt);
    if (saveButton) {
      saveButton.disabled = sending || !ready || alreadySent;
      saveButton.textContent = alreadySent ? "Email already sent" : "Save and Send";
    }
    if (alreadySent && status && existing?.emailSentAt) {
      status.textContent = `The delivery email was already sent ${existing.emailSentAt}.`;
    }
  }

  function showCustomer(next: DakCustomer): void {
    customer = next;
    if (match) match.hidden = false;
    if (customerName) {
      customerName.textContent = `${next.customerName} (${next.legacyMemberid})`;
    }
    if (recipient) recipient.textContent = next.recipientEmail;
    if (firstName) {
      firstName.value = next.firstName ?? "";
      firstName.readOnly = Boolean(next.firstName);
      firstName.required = !next.firstName;
    }
    renderPreview();
  }

  function showSteps(payload: FulfillmentPayload): void {
    if (!status) return;
    const lines = [
      payload.license ? `License: ${payload.license.message}` : "",
      payload.plan ? `Plan: ${payload.plan.message}` : "",
      payload.email ? `Email: ${payload.email.message}` : "",
    ].filter(Boolean);
    status.textContent = lines.join("\n");
    if (payload.customer) showCustomer(payload.customer);
  }

  root.querySelector("[data-dak-lookup]")?.addEventListener("click", async () => {
    setAttention("");
    if (status) status.textContent = "";
    customer = null;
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
    showCustomer(payload.customer);
  });

  for (const selector of ["[data-dak-first-name]", "[data-dak-version]", "[data-dak-license]"]) {
    root.querySelector(selector)?.addEventListener("input", () => renderPreview());
  }

  root.querySelector("[data-dak-save]")?.addEventListener("click", async () => {
    if (!customer || sending) return;
    sending = true;
    renderPreview();
    setAttention("");
    const response = await fetch(fulfillUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderEmail: text(root, "[data-dak-email]"),
        firstName: text(root, "[data-dak-first-name]"),
        version: text(root, "[data-dak-version]"),
        licenseNumber: text(root, "[data-dak-license]"),
      }),
    });
    const payload = (await response.json()) as FulfillmentPayload;
    sending = false;
    if (payload.attention) setAttention(payload.attention);
    showSteps(payload);
    renderPreview();
  });
}
