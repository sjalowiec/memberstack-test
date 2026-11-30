/**
 * Homepage Knit-able feature.
 * The homepage used to hard-code Nifty Gifty Stocking. With no saved setting,
 * that built-in feature stays in place. A saved setting is used only while
 * that Knit-able is published.
 */
import { KNIT_ABLES_CARDS, type KnitAbleLandingCard } from "./knitAblesLanding";
import {
  NIFTY_GIFTY_STOCKING_DESCRIPTION,
  NIFTY_GIFTY_STOCKING_PATH,
} from "./niftyGiftyStocking";
import {
  isKnownKnitAbleSlug,
  knitAbleCatalogSlug,
  knitAblePublicationStatus,
  type KnitAblePublicationStatus,
} from "./schedule";

export const BUILTIN_HOMEPAGE_FEATURED_SLUG = "nifty-gifty-stocking";

export const HOMEPAGE_FEATURED_INTRO_HEADING = "Hand to Machine";

export const HOMEPAGE_FEATURED_INTRO_COPY =
  "Get inspired by hand-knitting patterns and find ideas and resources to make them on your knitting machine.";

export const HOMEPAGE_FEATURED_MORE_HREF = "/knit-ables";

export const HOMEPAGE_FEATURED_MORE_LABEL = "Browse all Hand to Machine ideas";

export type HomepageFeaturedKnitAble = {
  slug: string;
  title: string;
  description: string;
  href: string;
  exploreLabel: string;
  image: KnitAbleLandingCard["image"];
};

export type HomepageFeatureResolution = {
  displaySlug: string;
  source: "saved" | "builtin";
  savedSlug: string | null;
  savedStatus: KnitAblePublicationStatus | null;
};

export function knitAbleHomepageFeatureContent(slug: string): HomepageFeaturedKnitAble | null {
  const card = KNIT_ABLES_CARDS.find((item) => knitAbleCatalogSlug(item) === slug);
  if (!card) return null;
  const description =
    card.href === NIFTY_GIFTY_STOCKING_PATH ? NIFTY_GIFTY_STOCKING_DESCRIPTION : card.description;
  return {
    slug,
    title: card.title,
    description,
    href: card.href,
    exploreLabel: `Explore ${card.title}`,
    image: card.image,
  };
}

export function builtinHomepageFeaturedKnitAble(): HomepageFeaturedKnitAble {
  const feature = knitAbleHomepageFeatureContent(BUILTIN_HOMEPAGE_FEATURED_SLUG);
  if (!feature) {
    throw new Error("Built-in homepage Knit-able is missing from the catalog.");
  }
  return feature;
}

export function resolveHomepageFeaturedSlug(input: {
  storedSlug: string | null | undefined;
  publishDates: Readonly<Record<string, string | null | undefined>>;
  now?: Date;
}): HomepageFeatureResolution {
  const now = input.now ?? new Date();
  const stored = typeof input.storedSlug === "string" ? input.storedSlug.trim() : "";
  const savedSlug = stored && isKnownKnitAbleSlug(stored) ? stored : null;
  const savedStatus = savedSlug
    ? knitAblePublicationStatus(
        Object.prototype.hasOwnProperty.call(input.publishDates, savedSlug)
          ? (input.publishDates[savedSlug] ?? null)
          : null,
        now,
      )
    : null;
  if (savedSlug && savedStatus === "published") {
    return { displaySlug: savedSlug, source: "saved", savedSlug, savedStatus };
  }
  return {
    displaySlug: BUILTIN_HOMEPAGE_FEATURED_SLUG,
    source: "builtin",
    savedSlug,
    savedStatus,
  };
}

export function homepageFeatureSaveError(
  slug: string,
  publishDates: Readonly<Record<string, string | null | undefined>>,
  now: Date = new Date(),
): string | null {
  const trimmed = slug.trim();
  if (!trimmed || !isKnownKnitAbleSlug(trimmed)) return "Unknown Knit-able.";
  const publishDate = Object.prototype.hasOwnProperty.call(publishDates, trimmed)
    ? (publishDates[trimmed] ?? null)
    : null;
  if (knitAblePublicationStatus(publishDate, now) !== "published") {
    return "Feature a published Knit-able. This one is not public yet.";
  }
  return null;
}
