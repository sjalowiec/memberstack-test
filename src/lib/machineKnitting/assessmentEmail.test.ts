import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  ASSESSMENT_CHECKLIST_BUTTON_TEXT,
  ASSESSMENT_PATH,
  ASSESSMENT_RESULTS_CLOSING,
  ASSESSMENT_RESULTS_OPENING,
  ASSESSMENT_RESULTS_SUBJECT,
  RESULT_HEADINGS,
  RESULTS_INTRO,
  assessmentChecklistUrl,
  assessmentQuestions,
  assessmentReplies,
  assessmentResultsGreeting,
  buildAssessmentResultsMessage,
  composeAssessmentResults,
  type AssessmentAnswers,
} from "./assessmentEmail";

const Q1_VALUES = ["machine", "cost", "learn", "space", "cando", "begin"] as const;
const Q2_VALUES = ["own", "fit", "yarn", "faster", "curious"] as const;
const Q3_VALUES = ["sew", "hand", "both", "hobbies", "new"] as const;
const Q4_VALUES = ["sweaters", "colorful", "fabric", "small", "unsure"] as const;

const pageSource = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "../../pages/machine-knitting/assessment.astro"),
  "utf8",
);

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

describe("assessment replies", () => {
  it("uses the approved wording for every choice", () => {
    expect(assessmentReplies.q1.begin.text).toBe(
      "Start with the yarn you’d like to knit with. Do you picture yourself making lightweight knits with fine yarn, or do you prefer working with something thicker? Knowing what weight of yarn you want to use will help you narrow down which machines to look at.",
    );
    expect(assessmentReplies.q1.machine.text).toBe(
      "Think about what you’d like to make and what weight of yarn you’d like to use. Then consider your budget, how much room you have, and whether you’d prefer to buy new or used. My Choose a Machine Guide walks you through those decisions so you can narrow down your options.",
    );
    expect(assessmentReplies.q1.learn.text).toBe(
      "Like any craft, machine knitting takes practice. One of the fun parts is how quickly you can experiment. You can make plenty with plain stockinette, and if you like to get fancy, there’s a whole world of color and texture to explore.",
    );
    expect(assessmentReplies.q1.cost.text).toBe(
      "New machines start under $600 and go up from there depending on features. A used machine can be a less expensive way to start, especially if it’s complete. If possible, buy locally to save on shipping, ask what’s included, and make sure you can see it knit before you buy. My guide Buying a Used Knitting Machine will help.",
    );
    expect(assessmentReplies.q1.space.text).toBe(
      "For most machines, plan on a sturdy table at least 48 inches wide and 24 inches deep. You’ll want to sit comfortably in front of it and leave enough extra clearance on both ends of the machine for the carriage to slide off the needle bed.",
    );
    expect(assessmentReplies.q1.cando.text).toBe(
      "You can knit a scarf, shape the pieces of a sweater, or make a length of knit fabric to cut and sew. You can also play with color and texture.",
    );

    expect(assessmentReplies.q2.curious.text).toBe(
      "Imagine a row of tiny hooks holding a row of stitches. As you slide the carriage across the bed, each hook catches the yarn and pulls a new loop through the old one - knitting an entire row in one pass. Slide the carriage back the other way and you knit the next row. As you go, the fabric grows below the needles.",
    );
    expect(assessmentReplies.q2.fit.text).toBe(
      "Think about what you’d change on a sweater you already own. Maybe you’d make the sleeves shorter or give yourself a little more room through the hips. Those are choices you get to make when you knit your own.",
    );
    expect(assessmentReplies.q2.own.text).toBe(
      "Think of something you’d love to wear but never quite find in a store. Maybe it’s a soft wool cardigan in your favorite color or a lightweight cotton sweater for summer. When you make your own knitwear, you get to choose the fiber, the color, and how you want it to fit.",
    );
    expect(assessmentReplies.q2.yarn.text).toBe(
      "One of the fun parts of machine knitting is how quickly you can try out an idea. Knit a few stripes to see how two colors look together, or try the same yarn in plain knitting and a textured stitch. A few small swatches can give you ideas for a whole project.",
    );
    expect(assessmentReplies.q2.faster.text).toBe(
      "Once you’re set up and comfortable with your machine, you can knit fabric quickly. That’s where the machine saves you time. You’ll still need to plan your project, knit a swatch, shape the pieces, and finish them.",
    );

    expect(assessmentReplies.q3.sew.text).toBe(
      "You already know how much the fabric affects the way a garment fits and hangs. That experience will help you decide whether the fabric you knit has the stretch and drape you want.",
    );
    expect(assessmentReplies.q3.hobbies.text).toBe(
      "Think about how you got started with a craft you already enjoy. A little practice was probably more useful than trying to learn everything at once. The same approach works here.",
    );
    expect(assessmentReplies.q3.hand.text).toBe(
      "You already know how yarn choice can change the way a fabric feels and drapes. That experience comes with you. The new part is learning what the needles and carriage do.",
    );
    expect(assessmentReplies.q3.both.text).toBe(
      "You’ve already worked with yarn and thought about how fabric becomes a garment. Both skills come in handy when you’re deciding what to knit and how you want to put it together.",
    );
    expect(assessmentReplies.q3.new.text).toBe(
      "You can start with a knitting machine even if you’ve never picked up a pair of knitting needles. Keep the first project simple so you can get comfortable with one step at a time.",
    );

    expect(assessmentReplies.q4.fabric.text).toBe(
      "With cut-and-sew, you knit the fabric first. Then you lay out your sewing pattern, cut out the pieces, and sew them together.",
    );
    expect(assessmentReplies.q4.sweaters.text).toBe(
      "For a first sweater, I’d start with a simple drop-shoulder pullover. The body and sleeves have straightforward shapes, so you can focus on knitting the pieces and putting them together.",
    );
    expect(assessmentReplies.q4.colorful.text).toBe(
      "Pick one thing you’d like to try first, like a stripe in two colors you love or a stitch pattern with a little texture. A small sample will tell you whether you like it enough to use it in a project.",
    );
    expect(assessmentReplies.q4.small.text).toBe(
      "A plain scarf is a good first project if you want to practice knitting even rows. If you’d rather make a hat, try a simple rolled-brim style. You can choose Rolled Brim in the free Hat Pattern Builder and make a pattern for your size and gauge.",
    );
    expect(assessmentReplies.q4.small.link).toEqual({
      text: "Knit it Now free hat pattern builder",
      href: "https://knititnow.com/patterns/hat/builder",
    });
    expect(assessmentReplies.q4.unsure.text).toBe(
      "Browse some hand-knitting patterns or take a look at the knitwear you see in stores. What catches your eye? It might be the shape of a sweater, the colors in a scarf, or the texture of a cardigan. Any of those details can give you an idea for something to try on a knitting machine. See which one makes you think, “I’d like to make that.”",
    );
  });

  it("places each approved resource link only on its matching choice", () => {
    expect(assessmentReplies.q1.learn.link).toEqual({
      text: "What to expect when learning machine knitting",
      href: "https://knititnow.com/reference/how-difficult-is-it-to-learn/",
    });
    expect(assessmentReplies.q1.machine.link).toEqual({
      text: "Choose a Machine",
      href: "https://knititnow.com/choose-a-machine",
    });
    expect(assessmentReplies.q1.cost.link).toEqual({
      text: "Buying a Used Knitting Machine",
      href: "https://knititnow.com/reference/buying-a-used-knitting-machine/",
    });
    expect(assessmentReplies.q1.begin.link).toBeNull();
    expect(assessmentReplies.q1.space.link).toBeNull();
    expect(assessmentReplies.q1.cando.link).toBeNull();

    const learn = composeAssessmentResults({ q1: "learn", q2: "own", q3: "sew", q4: "small" });
    expect(learn.replies.map((reply) => reply.link?.href ?? null)).toEqual([
      "https://knititnow.com/reference/how-difficult-is-it-to-learn/",
      null,
      null,
      "https://knititnow.com/patterns/hat/builder",
    ]);
    const machine = composeAssessmentResults({ q1: "machine", q2: "own", q3: "sew", q4: "fabric" });
    expect(machine.replies[0].link).toEqual(assessmentReplies.q1.machine.link);
    expect(machine.replies.slice(1).every((reply) => reply.link === null)).toBe(true);
    const cost = composeAssessmentResults({ q1: "cost", q2: "fit", q3: "hand", q4: "sweaters" });
    expect(cost.replies[0].link).toEqual(assessmentReplies.q1.cost.link);
    expect(cost.replies.slice(1).every((reply) => reply.link === null)).toBe(true);
  });

  it("leaves the link off every choice except the approved resources", () => {
    const linked = [
      ...Object.values(assessmentReplies.q1),
      ...Object.values(assessmentReplies.q2),
      ...Object.values(assessmentReplies.q3),
      ...Object.values(assessmentReplies.q4),
    ].filter((item) => item.link);
    expect(linked).toEqual([
      assessmentReplies.q1.machine,
      assessmentReplies.q1.learn,
      assessmentReplies.q1.cost,
      assessmentReplies.q4.small,
    ]);
  });

  it("keeps each reply the same no matter which other answers are selected", () => {
    const baseline: AssessmentAnswers = { q1: "begin", q2: "curious", q3: "sew", q4: "fabric" };
    const baselineResults = composeAssessmentResults(baseline);

    for (const q1 of Q1_VALUES) {
      for (const q2 of Q2_VALUES) {
        for (const q3 of Q3_VALUES) {
          for (const q4 of Q4_VALUES) {
            const answers = { q1, q2, q3, q4 };
            const results = composeAssessmentResults(answers);
            const label = `${q1}/${q2}/${q3}/${q4}`;
            expect(results.intro, label).toBe(RESULTS_INTRO);
            expect(results.replies, label).toEqual([
              assessmentReplies.q1[q1],
              assessmentReplies.q2[q2],
              assessmentReplies.q3[q3],
              assessmentReplies.q4[q4],
            ]);
          }
        }
      }
    }

    const changed = composeAssessmentResults({ ...baseline, q4: "small" });
    expect(changed.replies[0]).toEqual(baselineResults.replies[0]);
    expect(changed.replies[1]).toEqual(baselineResults.replies[1]);
    expect(changed.replies[2]).toEqual(baselineResults.replies[2]);
    expect(changed.replies[3]).toEqual(assessmentReplies.q4.small);
    expect(changed.replies[3]).not.toEqual(baselineResults.replies[3]);
  });

  it("covers all 21 choices", () => {
    const choiceCount = assessmentQuestions.reduce((count, question) => count + question.choices.length, 0);
    expect(choiceCount).toBe(21);
    for (const question of assessmentQuestions) {
      for (const choice of question.choices) {
        const replies = assessmentReplies[question.name] as Record<string, { text: string }>;
        expect(replies[choice.value]?.text.length, choice.label).toBeGreaterThan(20);
      }
    }
  });
});

describe("assessment results email", () => {
  const answers: AssessmentAnswers = { q1: "machine", q2: "fit", q3: "hand", q4: "small" };
  const checklistUrl = assessmentChecklistUrl("https://kin-dev.netlify.app");

  it("uses the four on-screen replies, their links, and the checklist PDF", () => {
    const message = buildAssessmentResultsMessage(answers, checklistUrl);
    const results = composeAssessmentResults(answers);
    expect(ASSESSMENT_RESULTS_SUBJECT).toBe(
      "Is machine knitting for you? Your results and printable checklist",
    );
    expect(message.subject).toBe(ASSESSMENT_RESULTS_SUBJECT);
    expect(assessmentResultsGreeting("Sue")).toBe("Hi Sue,");
    expect(assessmentResultsGreeting("  ")).toBe("Hi there,");
    expect(message.text.startsWith(ASSESSMENT_RESULTS_OPENING)).toBe(true);
    expect(message.html.startsWith(`<p>${ASSESSMENT_RESULTS_OPENING}</p>`)).toBe(true);
    expect(message.text).not.toContain(RESULTS_INTRO);
    expect(message.html).not.toContain(RESULTS_INTRO);
    const checklistLine = `${ASSESSMENT_CHECKLIST_BUTTON_TEXT}: ${checklistUrl}`;
    expect(message.text.indexOf(ASSESSMENT_RESULTS_OPENING)).toBeLessThan(message.text.indexOf(checklistLine));
    expect(message.text.indexOf(checklistLine)).toBeLessThan(message.text.indexOf(RESULT_HEADINGS[0]));
    expect(message.html.indexOf(ASSESSMENT_RESULTS_OPENING)).toBeLessThan(
      message.html.indexOf(ASSESSMENT_CHECKLIST_BUTTON_TEXT),
    );
    expect(message.html.indexOf(ASSESSMENT_CHECKLIST_BUTTON_TEXT)).toBeLessThan(
      message.html.indexOf(RESULT_HEADINGS[0]),
    );
    expect(message.html).toContain(`href="${checklistUrl}"`);
    expect(message.html).toContain("background:#52682d");
    expect(message.text).not.toMatch(/DEV test|one-time|sample answers/i);
    expect(message.html).not.toMatch(/DEV test|one-time|sample answers/i);
    results.replies.forEach((reply, index) => {
      expect(message.text).toContain(RESULT_HEADINGS[index]);
      expect(message.text).toContain(reply.text);
      expect(message.html).toContain(reply.text);
      if (reply.link) {
        expect(message.text).toContain(reply.link.href);
        expect(message.html).toContain(`href="${reply.link.href}"`);
        expect(message.html).toContain(reply.link.text);
      }
    });
    expect(checklistUrl).toBe(
      "https://kin-dev.netlify.app/downloads/machine-knitting-starter-checklist.pdf",
    );
    expect(message.text).toContain(`${ASSESSMENT_CHECKLIST_BUTTON_TEXT}: ${checklistUrl}`);
    expect(message.html).toContain(ASSESSMENT_CHECKLIST_BUTTON_TEXT);
  });

  it("ends with the agreed closing right after What you might make", () => {
    const message = buildAssessmentResultsMessage(answers, checklistUrl, "Sue");
    const lastReply = composeAssessmentResults(answers).replies[3];
    const closingText = [
      "That’s the big picture.",
      "",
      "Starting tomorrow, we’ll take it one step at a time. One short note from me each day, for five days:",
      "",
      "Day 1: How hard could it be?",
      "Day 2: Start with the yarn",
      "Day 3: Before you buy",
      "Day 4: Two rectangles",
      "Day 5: Learn with me",
      "",
      "Happy knitting,",
      "Sue",
      "",
      "P.S. Keep that checklist handy. We’ll use it on Day 3.",
    ].join("\n");
    expect(message.text.endsWith(closingText)).toBe(true);
    const lastReplyEnd = lastReply.link
      ? `${lastReply.link.text}: ${lastReply.link.href}`
      : lastReply.text;
    expect(message.text).toContain(`${lastReplyEnd}\n\n${closingText}`);
    expect(message.text.indexOf(RESULT_HEADINGS[3])).toBeLessThan(message.text.indexOf("That’s the big picture."));
    expect(message.html.indexOf(RESULT_HEADINGS[3])).toBeLessThan(message.html.indexOf("That’s the big picture."));
    expect(message.html.endsWith(
      "<p>That’s the big picture.</p>" +
        "<p>Starting tomorrow, we’ll take it one step at a time. One short note from me each day, for five days:</p>" +
        "<p>Day 1: How hard could it be?<br>Day 2: Start with the yarn<br>Day 3: Before you buy<br>Day 4: Two rectangles<br>Day 5: Learn with me</p>" +
        "<p>Happy knitting,<br>Sue</p>" +
        "<p>P.S. Keep that checklist handy. We’ll use it on Day 3.</p>",
    )).toBe(true);
    expect(ASSESSMENT_RESULTS_CLOSING.days).toHaveLength(5);
    expect(message.text).not.toContain("Hi Sue,");
    expect(message.text).not.toContain("Hi there,");
    expect(message.text).not.toContain("\u2014");
    expect(message.html).not.toContain("\u2014");
  });
});

describe("assessment page", () => {
  it("opens results directly and keeps the Help Hub question bubble", () => {
    expect(pageSource).toContain('const pageTitle = "Is Machine Knitting for You? | Knit it Now"');
    expect(pageSource).toContain(">Is Machine Knitting for You?</h1>");
    expect(pageSource).toContain('nextButton.textContent = index === names.length - 1 ? "See my results" : "Next"');
    expect(pageSource).toContain("renderResults(composeAssessmentResults(answers))");
    expect(pageSource).toContain("Change my answers");
    expect(pageSource).toContain("fts-reply--primary");
    expect(pageSource).toContain("fts-reply__resource");
    expect(RESULT_HEADINGS).toEqual([
      "Your biggest question",
      "What drew you in",
      "What you bring to it",
      "What you might make",
    ]);
    expect(pageSource).toContain("fts-question__bubble");
    expect(pageSource).toContain("fts-progress__bar");
    expect(pageSource).toContain('bar.classList.toggle("is-complete", barIndex < index)');
    expect(pageSource).toContain('bar.classList.toggle("is-current", barIndex === index)');
    expect(pageSource).toContain("Question ${index + 1} of 4");
    expect(pageSource).toContain('id="assess-signup"');
    expect(pageSource).toContain("Get your printable checklist and a copy of your results");
    expect(pageSource).toContain(
      "I’ll email you a copy of your personalized recommendations, along with a printable checklist you can keep handy as you get started with machine knitting.",
    );
    expect(pageSource).toContain(
      "You’ll also receive follow-up emails from Knit It Now. You can unsubscribe anytime.",
    );
    expect(pageSource).toContain("Email my checklist and results");
    expect(pageSource.indexOf("Get your printable checklist and a copy of your results")).toBeLessThan(
      pageSource.indexOf('id="assess-signup"'),
    );
    expect(pageSource.indexOf('id="assess-signup-submit"')).toBeGreaterThan(
      pageSource.indexOf("You’ll also receive follow-up emails from Knit It Now."),
    );
    expect(pageSource.indexOf('id="assess-body"')).toBeLessThan(pageSource.indexOf('id="assess-signup"'));
    expect(pageSource).toContain('type="email"');
    expect(pageSource).toContain('id="assess-first-name"');
    expect(pageSource).toMatch(/id="assess-first-name"[\s\S]{0,180}required/);
    expect(pageSource).toContain("Please enter your first name.");
    expect(pageSource).not.toContain("Your note");
    expect(pageSource).not.toContain("Public URL");
    expect(pageSource).not.toContain("pending");
    expect(pageSource).not.toContain("composeAssessmentEmail");
  });
});
