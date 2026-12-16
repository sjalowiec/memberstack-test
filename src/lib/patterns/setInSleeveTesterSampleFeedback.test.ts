import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { isExcludedFromSearchDiscovery } from "../seo/siteIndexing";
import {
  buildSetInSleeveTesterFeedbackMessage,
  SET_IN_SLEEVE_TESTER_FEEDBACK_HREF,
  SET_IN_SLEEVE_TESTER_FEEDBACK_SOURCE,
  SET_IN_SLEEVE_TESTER_FEEDBACK_SUBJECT,
  SET_IN_SLEEVE_TESTER_FEEDBACK_SUCCESS,
  SET_IN_SLEEVE_TESTER_WELCOME_PATH,
} from "./setInSleeveTesterSampleFeedback";
import {
  isSetInSleeveTesterSamplePath,
  SET_IN_SLEEVE_TESTER_SAMPLE_PATH,
} from "./setInSleeveTesterSamplePath";

const welcome = readFileSync("src/pages/patterns/set-in-sleeve/sample/welcome.astro", "utf8");
const patternPage = readFileSync("src/pages/patterns/set-in-sleeve/pattern/index.astro", "utf8");
const catalog = readFileSync("src/pages/patterns/index.astro", "utf8");

describe("set-in sleeve sample welcome", () => {
  it("keeps the invitation separate from the locked sample and the patterns catalog", () => {
    expect(SET_IN_SLEEVE_TESTER_WELCOME_PATH).toBe("/patterns/set-in-sleeve/sample/welcome");
    expect(isSetInSleeveTesterSamplePath(SET_IN_SLEEVE_TESTER_WELCOME_PATH)).toBe(false);
    expect(SET_IN_SLEEVE_TESTER_FEEDBACK_HREF).toBe(
      "/patterns/set-in-sleeve/sample/welcome#tell-me-what-you-found",
    );
    expect(catalog).not.toContain(SET_IN_SLEEVE_TESTER_WELCOME_PATH);
    expect(catalog).not.toContain(SET_IN_SLEEVE_TESTER_SAMPLE_PATH);
    expect(isExcludedFromSearchDiscovery(SET_IN_SLEEVE_TESTER_WELCOME_PATH)).toBe(true);
    expect(isExcludedFromSearchDiscovery("/patterns")).toBe(false);
  });

  it("puts the invitation, sample link, and fill-in form on the welcome page", () => {
    expect(welcome).toContain("Help me test the set-in sleeve cardigan pattern");
    expect(welcome).toContain("If you’re short on time, start with the sleeve cap.");
    expect(welcome).toContain("One specific comment is plenty.");
    expect(welcome).toContain("Open the Sample Pattern");
    expect(welcome).toContain(`href={SET_IN_SLEEVE_TESTER_SAMPLE_PATH}`);
    expect(welcome.indexOf("<h1>")).toBeLessThan(welcome.indexOf('class="sample-welcome__columns"'));
    expect(welcome.indexOf('class="sample-welcome__columns"')).toBeLessThan(
      welcome.indexOf('class="sample-welcome__feedback"'),
    );
    expect(welcome).toContain("src={`${SET_IN_SLEEVE_PATTERN_LANDING_IMAGE_SRC}?v=3`}");
    expect(welcome).toContain("height: auto;");
    expect(welcome).toContain("Tell me what you found");
    expect(welcome).toContain("I looked at the pattern · On screen / In print / Both");
    expect(welcome).toContain("I was in · Section, step, row counter number, or printed page");
    expect(welcome).toContain(
      "What I noticed was · What made you pause, or what was especially clear?",
    );
    expect(welcome).toContain("What would have helped me is · Optional");
    expect(welcome).toContain("Email address (optional)");
    expect(welcome).toContain("Leave your email if you’d like me to reply.");
    expect(welcome).toContain('name="noticed"');
    expect(welcome).toContain('action="/.netlify/functions/contact"');
    expect(welcome).toContain(`value={SET_IN_SLEEVE_TESTER_FEEDBACK_SOURCE}`);
    expect(SET_IN_SLEEVE_TESTER_FEEDBACK_SUCCESS).toBe(
      "Thanks for helping me make this pattern easier to use at the machine. I read every response. Sue",
    );
    expect(welcome).toContain("{SET_IN_SLEEVE_TESTER_FEEDBACK_SUCCESS}");
    expect(welcome).toContain("wireContactFormSubmit");
    expect(welcome).not.toContain("form.reset(");
    expect(welcome.match(/<textarea name="noticed"[^>]*>/)?.[0]).toContain("required");
    expect(welcome.match(/<textarea name="would_have_helped"[^>]*>/)?.[0]).not.toContain("required");
    expect(welcome.match(/<input type="email"[^>]*>/)?.[0]).not.toContain("required");
    expect(welcome).not.toContain('name="looked_at" value="On screen" required');
  });

  it("links the sample back to the form and leaves that link off other pattern views", () => {
    expect(patternPage).toContain("Send Sue Feedback");
    expect(patternPage).toContain("data-set-in-tester-feedback");
    expect(patternPage).toContain("href={SET_IN_SLEEVE_TESTER_FEEDBACK_HREF}");
    expect(patternPage).toContain("link.hidden = false");
  });

  it("writes one contact message and leaves a blank observation empty", () => {
    expect(
      buildSetInSleeveTesterFeedbackMessage({
        lookedAt: "In print",
        where: "sleeve cap, row 12",
        noticed: "I had to reread the decrease.",
        wouldHaveHelped: "",
        email: "",
      }),
    ).toBe(
      [
        SET_IN_SLEEVE_TESTER_FEEDBACK_SUBJECT,
        "",
        "I looked at the pattern: In print",
        "I was in: sleeve cap, row 12",
        "What I noticed was: I had to reread the decrease.",
        "What would have helped me is: not answered",
        "Follow-up email: not provided",
      ].join("\n"),
    );
    expect(
      buildSetInSleeveTesterFeedbackMessage({
        lookedAt: "Both",
        where: "",
        noticed: "The diagram matched the written cap.",
        wouldHaveHelped: "A page number beside the sleeve cap.",
        email: "ada@example.com",
      }),
    ).toContain("Follow-up email: ada@example.com");
    expect(
      buildSetInSleeveTesterFeedbackMessage({
        lookedAt: "",
        where: "",
        noticed: "   ",
        wouldHaveHelped: "ignored",
        email: "ada@example.com",
      }),
    ).toBe("");
  });
});
