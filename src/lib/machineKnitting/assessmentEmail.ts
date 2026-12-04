/**
 * Local Fit to Stitch assessment copy and email preview.
 * The preview is assembled in the browser. Nothing is sent.
 */

export const ASSESSMENT_PATH = "/machine-knitting/assessment";

export const CHOOSE_MACHINE_URL = "https://knititnow.com/reference/machines/choose";

/** Confirmed signed-out on production: the player is visible while Log In is on the page. */
export const INTRO_VIDEO_URL = "https://knititnow.com/videos/521";

export const INTRO_VIDEO_LABEL = "Watch a knitting machine in action.";

export const HAT_IMAGE_SRC = "/images/patterns/hat/rolled-brim-hat.png";

export const HAT_IMAGE_ALT =
  "A pink machine-knit hat with a rolled brim and a pom-pom, shown on a mannequin.";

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

export type PendingLink = {
  name: string;
  note: string;
};

export type AssessmentEmailLink = {
  before: string;
  linkText: string;
  href: string;
  after: string;
};

export type AssessmentEmail = {
  subject: string;
  paragraphs: string[];
  link: AssessmentEmailLink | null;
  image: { src: string; alt: string } | null;
  signoff: "Sue." | "Sue";
  pending: PendingLink[];
};

const OPENING: Record<Q1, string> = {
  machine:
    "Start with what you’d like to make and the yarn you’d like to use. A fine, lightweight sweater and a hat made with thicker yarn can lead you to different machines.",
  cost:
    "Look at the cost of the whole setup. If you’re comparing new and used machines, ask what’s included and what you might need to replace or buy separately.",
  learn:
    "Start with a plain swatch. Casting on, knitting a few rows, and taking the swatch off the machine are enough for a first lesson.",
  space:
    "Space depends on the model. You’ll need a sturdy surface that takes the clamps, room for the carriage to travel at both ends, and a place to sit comfortably in front of the machine.",
  cando:
    "You can knit fabric for simple accessories, shaped garment pieces, and textured or patterned projects. What you chose to make is a good place to start exploring.",
  begin:
    "Start by watching a machine knit a few rows. Seeing how the yarn feeds and how the fabric grows will give you a clearer idea of what machine knitting involves before you start looking at machines.",
};

const Q2_TEXT: Record<Q2, string> = {
  own: "You get to choose the yarn, color, and details that make the piece yours.",
  fit: "Start with a sweater you love wearing. Its measurements can guide the pieces you knit.",
  yarn: "A few small swatches let you see how the same yarn looks in different stitch patterns or color combinations.",
  faster:
    "A machine can work rows quickly once you’re set up. You’ll also spend time swatching, shaping, and finishing.",
  curious:
    "Watching the carriage make a row and seeing the fabric grow is a good first look at what the machine does.",
};

const Q3_TEXT: Record<Q3, string> = {
  sew: "Think of the machine as a way to make your own knit fabric. You can knit shaped pieces or make yardage for a sewing pattern.",
  hand: "You already know how yarn and stitch choices affect fabric. On a knitting machine, you’ll learn how the needles and carriage form the stitches.",
  both: "You can bring what you know about yarn and gauge together with what you know about fit and construction.",
  hobbies:
    "Start with a small sample so you can change one thing at a time and see what it does to the fabric.",
  new: "You can begin with plain knitting. A small rectangle is enough to see how the machine works.",
};

const Q4_TEXT: Record<Q4, string> = {
  sweaters:
    "A simple sweater with the body or sleeve length adjusted to fit the way you like is a good example.",
  colorful:
    "A few stitch samples showing how color or texture changes the look of the fabric would be a good place to look.",
  fabric: "Machine-knit yardage and a garment you could sew from it would show you that path.",
  small: "Knit a hat in an evening.",
  unsure:
    "A quick look at a hat, a textured swatch, and knit fabric you could sew with will show you what’s possible.",
};

const Q4_PENDING: Record<Q4, PendingLink> = {
  sweaters: {
    name: "Sweaters I can make my own",
    note: "Public example URL pending.",
  },
  colorful: {
    name: "Colorful or textured knitwear",
    note: "Public example URL pending.",
  },
  fabric: {
    name: "My own knit fabric for cut-and-sew garments",
    note: "Public example URL pending.",
  },
  small: {
    name: "Knit a hat in an evening",
    note: "Public project page URL pending. The email can show the rolled-brim hat image.",
  },
  unsure: {
    name: "A hat, a textured swatch, and knit fabric you could sew with",
    note: "Public example URL pending.",
  },
};

function backgroundSentence(answers: AssessmentAnswers): string | null {
  if (answers.q3 === "hobbies" && answers.q1 === "learn") {
    return "Change one thing at a time on that swatch and see what it does to the fabric.";
  }
  if (answers.q3 === "new" && (answers.q1 === "learn" || answers.q4 === "small")) {
    return "You can begin with plain knitting.";
  }
  return Q3_TEXT[answers.q3];
}

function interestSentence(answers: AssessmentAnswers): string | null {
  if (answers.q2 === "curious" && answers.q1 === "begin") return null;
  if (answers.q2 === "yarn" && answers.q1 === "learn") {
    return "You can use that swatch to see how the same yarn looks in different stitch patterns or color combinations.";
  }
  return Q2_TEXT[answers.q2];
}

function sweaterFitNote(background: Q3): string {
  switch (background) {
    case "sew":
      return "Measure a sweater you love wearing, then knit the body or sleeves to those lengths and sew the pieces the way you already finish a garment.";
    case "both":
      return "Measure a sweater you love wearing. You already know yarn and gauge, and how a garment goes together, so those measurements can guide the body and sleeve lengths.";
    case "hand":
      return "Measure a sweater you love wearing, then knit the body or sleeves to those lengths. You already know how yarn and stitch choices affect the fabric.";
    case "hobbies":
      return "Measure a sweater you love wearing, then change one thing at a time until the body or sleeve length fits the way you like.";
    case "new":
      return "Measure a sweater you love wearing and knit the body or sleeves to those lengths. You can begin with plain knitting before you shape the sweater.";
  }
}

function swatchNote(background: Q3): string {
  switch (background) {
    case "hand":
      return "You already know how yarn and stitch choices affect fabric. A few small swatches let you see how the same yarn looks in different stitch patterns or color combinations on the machine.";
    case "both":
      return "You can bring what you know about yarn and gauge to a few small swatches and see how color or texture changes the fabric.";
    case "sew":
      return "A few small swatches let you see the yarn in different stitch patterns or colors before you knit fabric for a sewing pattern.";
    case "hobbies":
      return "Change one thing at a time in a small swatch and see how the stitch pattern or color changes the fabric.";
    case "new":
      return "You can begin with plain knitting, then try a few small swatches to see how color or texture changes the fabric.";
  }
}

function yardageNote(answers: AssessmentAnswers): string {
  const sews = answers.q3 === "sew";
  switch (answers.q2) {
    case "own":
      return sews
        ? "You get to choose the yarn, color, and details, then knit that fabric and sew a garment from it."
        : "You get to choose the yarn, color, and details. You can bring what you know about yarn and gauge together with fit and construction by knitting yardage and sewing a garment from it.";
    case "fit":
      return sews
        ? "Measure a sweater you love wearing, then knit yardage and sew a garment to those measurements."
        : "Measure a sweater you love wearing. You already know yarn and gauge, and how a garment goes together, so you can knit yardage and sew it to those measurements.";
    case "yarn":
      return sews
        ? "A few small swatches let you see the yarn in different stitch patterns or colors, and then you can knit that fabric and sew a garment from it."
        : "A few small swatches let you see the yarn. You can knit that yardage and sew it using the fit and construction you already know.";
    case "faster":
      return sews
        ? "A machine can work rows quickly once you’re set up, which helps when you’re knitting yardage to sew. You’ll also spend time swatching, shaping, and finishing."
        : "A machine can work rows quickly once you’re set up. You can bring yarn and gauge together with construction as you knit yardage and sew a garment, and you’ll still spend time finishing.";
    case "curious":
      if (answers.q1 === "begin" && !sews) {
        return "You can bring yarn and gauge together with fit and construction, then knit yardage and sew a garment from it.";
      }
      return sews
        ? "Watching the carriage make a row and seeing the fabric grow leads naturally to knitting yardage and sewing a garment from it."
        : "Watching the carriage make a row and seeing the fabric grow is a good first look. From there you can knit yardage and sew a garment, using what you know about yarn and gauge and construction.";
  }
}

function personalNote(answers: AssessmentAnswers): string {
  if (answers.q2 === "fit" && answers.q4 === "sweaters") return sweaterFitNote(answers.q3);
  if (answers.q2 === "yarn" && answers.q4 === "colorful") return swatchNote(answers.q3);
  if ((answers.q3 === "sew" || answers.q3 === "both") && answers.q4 === "fabric") {
    return yardageNote(answers);
  }

  const parts = [interestSentence(answers), backgroundSentence(answers), Q4_TEXT[answers.q4]].filter(
    (part): part is string => Boolean(part),
  );
  return parts.join(" ");
}

function cutAndSewExampleStaysInTheBody(answers: AssessmentAnswers): boolean {
  return answers.q1 === "begin" && answers.q4 === "fabric" && (answers.q3 === "sew" || answers.q3 === "both");
}

function isBeginCuriousSewFabric(answers: AssessmentAnswers): boolean {
  return answers.q1 === "begin" && answers.q2 === "curious" && answers.q3 === "sew" && answers.q4 === "fabric";
}

function pendingLinks(answers: AssessmentAnswers): PendingLink[] {
  const pending: PendingLink[] = [];
  if (answers.q1 === "learn") {
    pending.push({ name: "First-swatch demonstration", note: "Public URL pending." });
  }
  if (!cutAndSewExampleStaysInTheBody(answers)) pending.push(Q4_PENDING[answers.q4]);
  return pending;
}

export function composeAssessmentEmail(answers: AssessmentAnswers): AssessmentEmail {
  if (isBeginCuriousSewFabric(answers)) {
    return {
      subject: "Is machine knitting for you?",
      paragraphs: [
        "Hi there,",
        "You asked where to begin. I’d start by watching a knitting machine make a few rows. Around 1:05 in the video below, I knit plain stockinette and you can see the fabric grow.",
        "Since you sew, here’s something to look for as you watch. The machine is making fabric that you could eventually knit as yardage, then cut and sew using a pattern you already love.",
      ],
      link: {
        before: "",
        linkText: "Watch a knitting machine in action",
        href: INTRO_VIDEO_URL,
        after: "",
      },
      image: null,
      signoff: "Sue",
      pending: [],
    };
  }

  const paragraphs = [OPENING[answers.q1], personalNote(answers)];
  let link: AssessmentEmailLink | null = null;

  switch (answers.q1) {
    case "machine":
      link = {
        before: "Your next step is ",
        linkText: "Choose a Machine",
        href: CHOOSE_MACHINE_URL,
        after: ".",
      };
      break;
    case "cost":
      paragraphs.push(
        "Before you compare prices, make a list of what comes with each machine and what you’d still need to buy.",
      );
      break;
    case "learn":
      paragraphs.push("Watch a short demonstration of a first swatch.");
      break;
    case "space":
      paragraphs.push(
        "Measure the surface you’d use and compare it with the setup requirements for the model you’re considering.",
      );
      break;
    case "cando":
      break;
    case "begin":
      link = {
        before: "",
        linkText: INTRO_VIDEO_LABEL,
        href: INTRO_VIDEO_URL,
        after: "",
      };
      break;
  }

  return {
    subject: "Is machine knitting for you?",
    paragraphs,
    link,
    image:
      answers.q4 === "small"
        ? { src: HAT_IMAGE_SRC, alt: HAT_IMAGE_ALT }
        : null,
    signoff: "Sue.",
    pending: pendingLinks(answers),
  };
}
