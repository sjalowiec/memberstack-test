/**
 * Fit to Stitch assessment questions and the reply for each choice.
 * Each selected choice keeps its own reply. Other answers do not change it.
 */

export const ASSESSMENT_PATH = "/machine-knitting/assessment";

export const RESULTS_INTRO =
  "Based on what you told me, here’s what I’d suggest as you explore machine knitting.";

export const RESULT_HEADINGS = [
  "Your biggest question",
  "What drew you in",
  "What you bring to it",
  "What you might make",
] as const;

export type Q1 = "machine" | "cost" | "learn" | "space" | "cando" | "begin";
export type Q2 = "own" | "fit" | "yarn" | "faster" | "curious";
export type Q3 = "sew" | "hand" | "both" | "hobbies" | "new";
export type Q4 = "sweaters" | "colorful" | "fabric" | "small" | "unsure";

export type AssessmentAnswers = {
  q1: Q1;
  q2: Q2;
  q3: Q3;
  q4: Q4;
};

export type AssessmentChoice = {
  value: Q1 | Q2 | Q3 | Q4;
  label: string;
};

export type AssessmentQuestion = {
  name: "q1" | "q2" | "q3" | "q4";
  prompt: string;
  choices: AssessmentChoice[];
};

export type AssessmentLink = {
  text: string;
  href: string;
};

export type AssessmentReply = {
  text: string;
  link: AssessmentLink | null;
};

export type AssessmentResults = {
  intro: string;
  replies: [AssessmentReply, AssessmentReply, AssessmentReply, AssessmentReply];
};

export const assessmentQuestions: AssessmentQuestion[] = [
  {
    name: "q1",
    prompt: "What’s your biggest question about machine knitting?",
    choices: [
      { value: "machine", label: "What kind of machine would I need?" },
      { value: "cost", label: "How much does it cost to get started?" },
      { value: "learn", label: "How difficult is it to learn?" },
      { value: "space", label: "How much space does a machine require?" },
      { value: "cando", label: "What can a knitting machine actually do?" },
      { value: "begin", label: "Where would I even begin?" },
    ],
  },
  {
    name: "q2",
    prompt: "What draws you to machine knitting?",
    choices: [
      { value: "own", label: "I like the idea of making my own knitwear" },
      { value: "fit", label: "I want sweaters that fit the way I like" },
      { value: "yarn", label: "I love yarn, color, texture, and design" },
      { value: "faster", label: "I’d like to make knitted projects faster" },
      { value: "curious", label: "I’m simply curious about how it works" },
    ],
  },
  {
    name: "q3",
    prompt: "What’s your creative background?",
    choices: [
      { value: "sew", label: "I sew garments" },
      { value: "hand", label: "I hand knit or crochet" },
      { value: "both", label: "I sew and hand knit or crochet" },
      { value: "hobbies", label: "I enjoy other creative hobbies" },
      { value: "new", label: "I’m completely new to making things" },
    ],
  },
  {
    name: "q4",
    prompt: "What would you be the most excited to make?",
    choices: [
      { value: "sweaters", label: "Sweaters I can make my own" },
      { value: "colorful", label: "Colorful or textured knitwear" },
      { value: "fabric", label: "My own knit fabric for cut-and-sew garments" },
      { value: "small", label: "Hats, scarves, socks, and smaller projects" },
      { value: "unsure", label: "I’m not sure yet. I want to see what’s possible." },
    ],
  },
];

const reply = (text: string, link: AssessmentLink | null = null): AssessmentReply => ({
  text,
  link,
});

const Q1_REPLIES: Record<Q1, AssessmentReply> = {
  begin: reply(
    "Start with the yarn you’d like to knit with. Do you picture yourself making lightweight knits with fine yarn, or do you prefer working with something thicker? Knowing what weight of yarn you want to use will help you narrow down which machines to look at.",
  ),
  machine: reply(
    "Think about what you’d like to make and what weight of yarn you’d like to use. Then consider your budget, how much room you have, and whether you’d prefer to buy new or used. My Choose a Machine Guide walks you through those decisions so you can narrow down your options.",
    {
      text: "Choose a Machine",
      href: "https://knititnow.com/choose-a-machine",
    },
  ),
  learn: reply(
    "Like any craft, machine knitting takes practice. One of the fun parts is how quickly you can experiment. You can make plenty with plain stockinette, and if you like to get fancy, there’s a whole world of color and texture to explore.",
    {
      text: "What to expect when learning machine knitting",
      href: "https://knititnow.com/reference/how-difficult-is-it-to-learn/",
    },
  ),
  cost: reply(
    "New machines start under $600 and go up from there depending on features. A used machine can be a less expensive way to start, especially if it’s complete. If possible, buy locally to save on shipping, ask what’s included, and make sure you can see it knit before you buy. My guide Buying a Used Knitting Machine will help.",
    {
      text: "Buying a Used Knitting Machine",
      href: "https://knititnow.com/reference/buying-a-used-knitting-machine/",
    },
  ),
  space: reply(
    "For most machines, plan on a sturdy table at least 48 inches wide and 24 inches deep. You’ll want to sit comfortably in front of it and leave enough extra clearance on both ends of the machine for the carriage to slide off the needle bed.",
  ),
  cando: reply(
    "You can knit a scarf, shape the pieces of a sweater, or make a length of knit fabric to cut and sew. You can also play with color and texture.",
  ),
};

const Q2_REPLIES: Record<Q2, AssessmentReply> = {
  curious: reply(
    "Imagine a row of tiny hooks holding a row of stitches. As you slide the carriage across the bed, each hook catches the yarn and pulls a new loop through the old one - knitting an entire row in one pass. Slide the carriage back the other way and you knit the next row. As you go, the fabric grows below the needles.",
  ),
  fit: reply(
    "Think about what you’d change on a sweater you already own. Maybe you’d make the sleeves shorter or give yourself a little more room through the hips. Those are choices you get to make when you knit your own.",
  ),
  own: reply(
    "Think of something you’d love to wear but never quite find in a store. Maybe it’s a soft wool cardigan in your favorite color or a lightweight cotton sweater for summer. When you make your own knitwear, you get to choose the fiber, the color, and how you want it to fit.",
  ),
  yarn: reply(
    "One of the fun parts of machine knitting is how quickly you can try out an idea. Knit a few stripes to see how two colors look together, or try the same yarn in plain knitting and a textured stitch. A few small swatches can give you ideas for a whole project.",
  ),
  faster: reply(
    "Once you’re set up and comfortable with your machine, you can knit fabric quickly. That’s where the machine saves you time. You’ll still need to plan your project, knit a swatch, shape the pieces, and finish them.",
  ),
};

const Q3_REPLIES: Record<Q3, AssessmentReply> = {
  sew: reply(
    "You already know how much the fabric affects the way a garment fits and hangs. That experience will help you decide whether the fabric you knit has the stretch and drape you want.",
  ),
  hobbies: reply(
    "Think about how you got started with a craft you already enjoy. A little practice was probably more useful than trying to learn everything at once. The same approach works here.",
  ),
  hand: reply(
    "You already know how yarn choice can change the way a fabric feels and drapes. That experience comes with you. The new part is learning what the needles and carriage do.",
  ),
  both: reply(
    "You’ve already worked with yarn and thought about how fabric becomes a garment. Both skills come in handy when you’re deciding what to knit and how you want to put it together.",
  ),
  new: reply(
    "You can start with a knitting machine even if you’ve never picked up a pair of knitting needles. Keep the first project simple so you can get comfortable with one step at a time.",
  ),
};

const Q4_REPLIES: Record<Q4, AssessmentReply> = {
  fabric: reply(
    "With cut-and-sew, you knit the fabric first. Then you lay out your sewing pattern, cut out the pieces, and sew them together.",
  ),
  sweaters: reply(
    "For a first sweater, I’d start with a simple drop-shoulder pullover. The body and sleeves have straightforward shapes, so you can focus on knitting the pieces and putting them together.",
  ),
  colorful: reply(
    "Pick one thing you’d like to try first, like a stripe in two colors you love or a stitch pattern with a little texture. A small sample will tell you whether you like it enough to use it in a project.",
  ),
  small: reply(
    "A plain scarf is a good first project if you want to practice knitting even rows. If you’d rather make a hat, try a simple rolled-brim style. You can choose Rolled Brim in the free Hat Pattern Builder and make a pattern for your size and gauge.",
    {
      text: "Knit it Now free hat pattern builder",
      href: "https://knititnow.com/patterns/hat/builder",
    },
  ),
  unsure: reply(
    "Browse some hand-knitting patterns or take a look at the knitwear you see in stores. What catches your eye? It might be the shape of a sweater, the colors in a scarf, or the texture of a cardigan. Any of those details can give you an idea for something to try on a knitting machine. See which one makes you think, “I’d like to make that.”",
  ),
};

export const assessmentReplies = {
  q1: Q1_REPLIES,
  q2: Q2_REPLIES,
  q3: Q3_REPLIES,
  q4: Q4_REPLIES,
};

export function composeAssessmentResults(answers: AssessmentAnswers): AssessmentResults {
  return {
    intro: RESULTS_INTRO,
    replies: [
      Q1_REPLIES[answers.q1],
      Q2_REPLIES[answers.q2],
      Q3_REPLIES[answers.q3],
      Q4_REPLIES[answers.q4],
    ],
  };
}

export const ASSESSMENT_RESULTS_SUBJECT =
  "Is machine knitting for you? Your results and printable checklist";

export const ASSESSMENT_RESULTS_OPENING =
  "Thanks for taking my “Is Machine Knitting for You?” assessment. Here’s what I’d suggest based on your answers. You can also print the checklist and keep it handy as you compare machines.";

export const ASSESSMENT_CHECKLIST_BUTTON_TEXT = "Download my printable checklist";

/** Closing after "What you might make": the five welcome notes and Sue's sign-off. */
export const ASSESSMENT_RESULTS_CLOSING = {
  bigPicture: "That’s the big picture.",
  lead: "Starting tomorrow, we’ll take it one step at a time. One short note from me each day, for five days:",
  days: [
    "Day 1: How hard could it be?",
    "Day 2: Start with the yarn",
    "Day 3: Before you buy",
    "Day 4: Two rectangles",
    "Day 5: Learn with me",
  ],
  signOff: "Happy knitting,",
  name: "Sue",
  postscript: "P.S. Keep that checklist handy. We’ll use it on Day 3.",
} as const;

export const ASSESSMENT_CHECKLIST_PATH = "/downloads/machine-knitting-starter-checklist.pdf";

export const ASSESSMENT_CHECKLIST_LINK_TEXT = "The Machine Knitting Starter & Buying Checklist";

export function assessmentChecklistUrl(origin: string): string {
  return `${origin.replace(/\/$/, "")}${ASSESSMENT_CHECKLIST_PATH}`;
}

/** Greeting for the results email. A blank name uses the fallback. */
export function assessmentResultsGreeting(firstName: string): string {
  const name = firstName.trim();
  return name ? `Hi ${name},` : "Hi there,";
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** The four on-screen replies, their resource links, and the checklist PDF. */
export function buildAssessmentResultsMessage(
  answers: AssessmentAnswers,
  checklistUrl: string,
  _firstName = "",
): { subject: string; text: string; html: string } {
  const results = composeAssessmentResults(answers);
  const text = [
    ASSESSMENT_RESULTS_OPENING,
    "",
    `${ASSESSMENT_CHECKLIST_BUTTON_TEXT}: ${checklistUrl}`,
    "",
    ...results.replies.flatMap((reply, index) => {
      const lines = [RESULT_HEADINGS[index], reply.text];
      if (reply.link) lines.push(`${reply.link.text}: ${reply.link.href}`);
      lines.push("");
      return lines;
    }),
    ASSESSMENT_RESULTS_CLOSING.bigPicture,
    "",
    ASSESSMENT_RESULTS_CLOSING.lead,
    "",
    ...ASSESSMENT_RESULTS_CLOSING.days,
    "",
    ASSESSMENT_RESULTS_CLOSING.signOff,
    ASSESSMENT_RESULTS_CLOSING.name,
    "",
    ASSESSMENT_RESULTS_CLOSING.postscript,
  ].join("\n");

  const replyHtml = results.replies
    .map((reply, index) => {
      const link = reply.link
        ? `<p><a href="${escapeHtml(reply.link.href)}">${escapeHtml(reply.link.text)}</a></p>`
        : "";
      return `<h2>${escapeHtml(RESULT_HEADINGS[index])}</h2><p>${escapeHtml(reply.text)}</p>${link}`;
    })
    .join("");
  const html = [
    `<p>${escapeHtml(ASSESSMENT_RESULTS_OPENING)}</p>`,
    `<p style="margin:20px 0;"><a href="${escapeHtml(checklistUrl)}" style="display:inline-block;background:#52682d;color:#ffffff;font-weight:600;text-decoration:none;padding:12px 18px;border-radius:6px;">${escapeHtml(ASSESSMENT_CHECKLIST_BUTTON_TEXT)}</a></p>`,
    replyHtml,
    `<p>${escapeHtml(ASSESSMENT_RESULTS_CLOSING.bigPicture)}</p>`,
    `<p>${escapeHtml(ASSESSMENT_RESULTS_CLOSING.lead)}</p>`,
    `<p>${ASSESSMENT_RESULTS_CLOSING.days.map(escapeHtml).join("<br>")}</p>`,
    `<p>${escapeHtml(ASSESSMENT_RESULTS_CLOSING.signOff)}<br>${escapeHtml(ASSESSMENT_RESULTS_CLOSING.name)}</p>`,
    `<p>${escapeHtml(ASSESSMENT_RESULTS_CLOSING.postscript)}</p>`,
  ].join("");

  return { subject: ASSESSMENT_RESULTS_SUBJECT, text, html };
}
