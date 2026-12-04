import { describe, expect, it } from "vitest";
import {
  ASSESSMENT_PATH,
  CHOOSE_MACHINE_URL,
  INTRO_VIDEO_LABEL,
  INTRO_VIDEO_URL,
  HAT_IMAGE_SRC,
  assessmentQuestions,
  composeAssessmentEmail,
  type AssessmentAnswers,
  type Q1,
  type Q2,
  type Q3,
  type Q4,
} from "./assessmentEmail";

const Q1_VALUES = ["machine", "cost", "learn", "space", "cando", "begin"] as const;
const Q2_VALUES = ["own", "fit", "yarn", "faster", "curious"] as const;
const Q3_VALUES = ["sew", "hand", "both", "hobbies", "new"] as const;
const Q4_VALUES = ["sweaters", "colorful", "fabric", "small", "unsure"] as const;

function emailText(answers: AssessmentAnswers) {
  const email = composeAssessmentEmail(answers);
  const link = email.link ? `${email.link.before}${email.link.linkText}${email.link.after}` : "";
  return {
    email,
    text: [...email.paragraphs, link, email.signoff].join("\n"),
  };
}

describe("assessment questions", () => {
  it("keeps the landing path and the four prompts in order", () => {
    expect(ASSESSMENT_PATH).toBe("/machine-knitting/assessment");
    expect(assessmentQuestions.map((question) => question.prompt)).toEqual([
      "What’s your biggest question about machine knitting?",
      "What draws you to machine knitting?",
      "What’s your creative background?",
      "What would you be the most excited to make?",
    ]);
    expect(assessmentQuestions.map((question) => question.choices.map((choice) => choice.label))).toEqual([
      [
        "What kind of machine would I need?",
        "How much does it cost to get started?",
        "How difficult is it to learn?",
        "How much space does a machine require?",
        "What can a knitting machine actually do?",
        "Where would I even begin?",
      ],
      [
        "I like the idea of making my own knitwear",
        "I want sweaters that fit the way I like",
        "I love yarn, color, texture, and design",
        "I’d like to make knitted projects faster",
        "I’m simply curious about how it works",
      ],
      [
        "I sew garments",
        "I hand knit or crochet",
        "I sew and hand knit or crochet",
        "I enjoy other creative hobbies",
        "I’m completely new to making things",
      ],
      [
        "Sweaters I can make my own",
        "Colorful or textured knitwear",
        "My own knit fabric for cut-and-sew garments",
        "Hats, scarves, socks, and smaller projects",
        "I’m not sure yet. I want to see what’s possible.",
      ],
    ]);
  });
});

describe("assessment email preview", () => {
  it("gives every answer choice its own note", () => {
    const q1Snippets: Record<Q1, string> = {
      machine: "different machines",
      cost: "cost of the whole setup",
      learn: "plain swatch",
      space: "carriage to travel",
      cando: "textured or patterned projects",
      begin: "how the yarn feeds",
    };
    for (const q1 of Q1_VALUES) {
      const { text, email } = emailText({ q1, q2: "own", q3: "hobbies", q4: "small" });
      expect(text, q1).toContain(q1Snippets[q1]);
      expect(text, q1).toContain("Knit a hat in an evening.");
      expect(email.image?.src, q1).toBe(HAT_IMAGE_SRC);
    }

    const q2Snippets: Record<Q2, string> = {
      own: "details that make the piece yours",
      fit: "sweater you love wearing",
      yarn: "few small swatches",
      faster: "rows quickly",
      curious: "carriage make a row",
    };
    for (const q2 of Q2_VALUES) {
      expect(emailText({ q1: "space", q2, q3: "new", q4: "unsure" }).text, q2).toContain(q2Snippets[q2]);
    }

    const q3Snippets: Record<Q3, string> = {
      sew: "make your own knit fabric",
      hand: "needles and carriage",
      both: "yarn and gauge",
      hobbies: "one thing at a time",
      new: "small rectangle",
    };
    for (const q3 of Q3_VALUES) {
      expect(emailText({ q1: "cost", q2: "own", q3, q4: "sweaters" }).text, q3).toContain(q3Snippets[q3]);
    }

    const q4Snippets: Record<Q4, string> = {
      sweaters: "body or sleeve",
      colorful: "color or texture",
      fabric: "yardage",
      small: "Knit a hat in an evening.",
      unsure: "textured swatch",
    };
    for (const q4 of Q4_VALUES) {
      const { text, email } = emailText({ q1: "cost", q2: "curious", q3: "hobbies", q4 });
      expect(text, q4).toContain(q4Snippets[q4]);
      expect(email.image?.src ?? null, q4).toBe(q4 === "small" ? HAT_IMAGE_SRC : null);
    }
  });

  it("folds sewing, fit, and a sweater into one sentence", () => {
    const { email, text } = emailText({ q1: "cost", q2: "fit", q3: "sew", q4: "sweaters" });
    expect(email.paragraphs[1]).toBe(
      "Measure a sweater you love wearing, then knit the body or sleeves to those lengths and sew the pieces the way you already finish a garment.",
    );
    expect(text).toContain("cost of the whole setup");
    expect(text).toContain(
      "Before you compare prices, make a list of what comes with each machine and what you’d still need to buy.",
    );
    expect(text).not.toContain("Think of the machine as a way to make your own knit fabric.");
    expect(text).not.toContain("Start with a sweater you love wearing.");
    expect(email.link).toBeNull();
    expect(email.signoff).toBe("Sue.");
  });

  it("uses the confirmed machine guide and leaves pending resources unlinked", () => {
    const machine = composeAssessmentEmail({ q1: "machine", q2: "own", q3: "new", q4: "unsure" });
    expect(machine.link).toEqual({
      before: "Your next step is ",
      linkText: "Choose a Machine",
      href: CHOOSE_MACHINE_URL,
      after: ".",
    });
    expect(machine.pending.map((item) => item.name)).toEqual([
      "A hat, a textured swatch, and knit fabric you could sew with",
    ]);

    const learn = composeAssessmentEmail({ q1: "learn", q2: "faster", q3: "hand", q4: "colorful" });
    expect(learn.link).toBeNull();
    expect(learn.paragraphs.at(-1)).toBe("Watch a short demonstration of a first swatch.");
    expect(learn.pending.map((item) => item.name)).toContain("First-swatch demonstration");

    const begin = composeAssessmentEmail({ q1: "begin", q2: "curious", q3: "both", q4: "fabric" });
    expect(begin.paragraphs[1]).toBe(
      "You can bring yarn and gauge together with fit and construction, then knit yardage and sew a garment from it.",
    );
    expect(begin.paragraphs[1]).not.toContain("carriage make a row");
    expect(begin.link).toEqual({
      before: "",
      linkText: INTRO_VIDEO_LABEL,
      href: INTRO_VIDEO_URL,
      after: "",
    });
    expect(begin.pending).toEqual([]);

    const beginSew = composeAssessmentEmail({ q1: "begin", q2: "curious", q3: "sew", q4: "fabric" });
    expect(beginSew.paragraphs).toEqual([
      "Hi there,",
      "You asked where to begin. I’d start by watching a knitting machine make a few rows. Around 1:05 in the video below, I knit plain stockinette and you can see the fabric grow.",
      "Since you sew, here’s something to look for as you watch. The machine is making fabric that you could eventually knit as yardage, then cut and sew using a pattern you already love.",
    ]);
    expect(beginSew.link).toEqual({
      before: "",
      linkText: "Watch a knitting machine in action",
      href: INTRO_VIDEO_URL,
      after: "",
    });
    expect(beginSew.signoff).toBe("Sue");
    expect(beginSew.pending).toEqual([]);
    expect(begin.paragraphs.join("\n")).not.toContain("Hi there,");
    expect(begin.paragraphs.join("\n")).not.toContain("Since you sew");

    const space = composeAssessmentEmail({ q1: "space", q2: "own", q3: "sew", q4: "fabric" });
    expect(space.link).toBeNull();
    expect(space.paragraphs.at(-1)).toBe(
      "Measure the surface you’d use and compare it with the setup requirements for the model you’re considering.",
    );
    expect(space.pending.some((item) => item.note.includes("URL"))).toBe(true);
  });

  it("keeps every combination to one next step and one copy of each overlapping idea", () => {
    const repeated = [
      "sweater you love",
      "few small swatches",
      "make your own knit fabric",
      "how the yarn feeds",
      "Start with a plain swatch",
      "rows quickly",
      "one thing at a time",
      "Knit a hat in an evening.",
      "small rectangle",
    ];

    for (const q1 of Q1_VALUES) {
      for (const q2 of Q2_VALUES) {
        for (const q3 of Q3_VALUES) {
          for (const q4 of Q4_VALUES) {
            const answers = { q1, q2, q3, q4 };
            const { email, text } = emailText(answers);
            const label = `${q1}/${q2}/${q3}/${q4}`;
            expect(text, label).not.toMatch(/undefined|\[object/);
            const exactSewNote = q1 === "begin" && q2 === "curious" && q3 === "sew" && q4 === "fabric";
            expect(email.signoff, label).toBe(exactSewNote ? "Sue" : "Sue.");
            expect(email.paragraphs.length, label).toBeGreaterThanOrEqual(2);
            const expectedHref =
              q1 === "machine" ? CHOOSE_MACHINE_URL : q1 === "begin" ? INTRO_VIDEO_URL : null;
            expect(email.link?.href ?? null, label).toBe(expectedHref);
            expect(email.image?.src ?? null, label).toBe(q4 === "small" ? HAT_IMAGE_SRC : null);
            expect(email.pending.some((item) => item.name === "Choose a Machine"), label).toBe(false);
            for (const phrase of repeated) {
              expect(text.split(phrase).length - 1, `${label}: ${phrase}`).toBeLessThanOrEqual(1);
            }
          }
        }
      }
    }
  });
});
