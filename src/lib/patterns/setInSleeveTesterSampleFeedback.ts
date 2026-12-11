/**
 * Feedback from the set-in sleeve sample welcome page.
 * The contact function stores and emails these notes. Email is optional there
 * because the message table requires an address; a blank follow-up uses the
 * sentinel and the notice says no address was given.
 */
import {
  SET_IN_SLEEVE_TESTER_FEEDBACK_HREF,
  SET_IN_SLEEVE_TESTER_FEEDBACK_SECTION_ID,
  SET_IN_SLEEVE_TESTER_WELCOME_PATH,
} from "./setInSleeveTesterSamplePath";

export {
  SET_IN_SLEEVE_TESTER_FEEDBACK_HREF,
  SET_IN_SLEEVE_TESTER_FEEDBACK_SECTION_ID,
  SET_IN_SLEEVE_TESTER_WELCOME_PATH,
};

export const SET_IN_SLEEVE_TESTER_FEEDBACK_SOURCE = "set-in-sleeve-sample";

export const SET_IN_SLEEVE_TESTER_FEEDBACK_SUBJECT = "Set-in sleeve sample feedback";

export const SET_IN_SLEEVE_TESTER_FEEDBACK_SUCCESS =
  "Thanks for helping me make this pattern easier to use at the machine. I read every response. Sue";

/** Stored only when the tester leaves the follow-up email blank. Not a reply address. */
export const SET_IN_SLEEVE_TESTER_NO_FOLLOW_UP_EMAIL = "no-follow-up@knititnow.example";

const LOOKED_AT_CHOICES = ["On screen", "In print", "Both"] as const;

export type SetInSleeveTesterFeedbackInput = {
  lookedAt: string;
  where: string;
  noticed: string;
  wouldHaveHelped: string;
  email: string;
};

function blank(value: string, fallback: string): string {
  const trimmed = value.replace(/\u0000/g, "").trim();
  return trimmed || fallback;
}

/** Empty when the required observation is missing, so the contact function rejects it. */
export function buildSetInSleeveTesterFeedbackMessage(
  input: SetInSleeveTesterFeedbackInput,
): string {
  const noticed = input.noticed.replace(/\u0000/g, "").trim();
  if (!noticed) return "";
  const lookedAt = LOOKED_AT_CHOICES.includes(input.lookedAt as (typeof LOOKED_AT_CHOICES)[number])
    ? input.lookedAt
    : "not answered";
  const email = input.email.replace(/\u0000/g, "").trim();
  return [
    SET_IN_SLEEVE_TESTER_FEEDBACK_SUBJECT,
    "",
    `I looked at the pattern: ${lookedAt}`,
    `I was in: ${blank(input.where, "not answered")}`,
    `What I noticed was: ${noticed}`,
    `What would have helped me is: ${blank(input.wouldHaveHelped, "not answered")}`,
    `Follow-up email: ${email || "not provided"}`,
  ].join("\n");
}

function fieldValue(form: HTMLFormElement, name: string): string {
  const field = form.elements.namedItem(name);
  if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
    return field.value;
  }
  return "";
}

export function applySetInSleeveTesterFeedbackToForm(form: HTMLFormElement): void {
  const looked = form.querySelector<HTMLInputElement>('input[name="looked_at"]:checked');
  const message = form.elements.namedItem("message");
  if (message instanceof HTMLTextAreaElement || message instanceof HTMLInputElement) {
    message.value = buildSetInSleeveTesterFeedbackMessage({
      lookedAt: looked?.value ?? "",
      where: fieldValue(form, "where_i_was"),
      noticed: fieldValue(form, "noticed"),
      wouldHaveHelped: fieldValue(form, "would_have_helped"),
      email: fieldValue(form, "email"),
    });
  }
  const subject = form.elements.namedItem("subject");
  if (subject instanceof HTMLInputElement) {
    subject.value = SET_IN_SLEEVE_TESTER_FEEDBACK_SUBJECT;
  }
}
