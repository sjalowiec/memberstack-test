# Knit-able inspiration template

The current standard is Hand to Machine Inspiration, recorded in `docs/lego-blocks.md`. The public label above the project title is “Hand to Machine Inspiration.” Backend code, Watson, and `/knit-ables/` routes keep the Knit-ables name. The puzzle-piece logo is retired from that standard.

Copy the Nifty Gifty Stocking page for a new project:

- https://knititnow.com/knit-ables/nifty-gifty-stocking
- `src/pages/knit-ables/nifty-gifty-stocking.astro`

Christmas Stockings, Your Way is the other current reference. It uses the same public label and shows the optional “Through the Eyes of a Machine Knitter” section:

- https://knititnow.com/knit-ables/christmas-stockings-your-way
- `src/pages/knit-ables/christmas-stockings-your-way.astro`

`KnitAbleInspirationPage` remains for earlier Knit-ables, including Coco Loco Tank, Rhythmic Colour Top, and Vest in Show. Christmas Stockings, Your Way also renders through it, with the logo hidden. Copy, images, colors, pattern and builder links, affiliate URLs, and lesson references stay in that Knit-able’s data module. The shared layout does not contain a specific Knit-able’s details.

Branch Out Tank, Teenage Kicks Socks, and Worsted Color-Block Socks keep their own pages.

## Add the next Knit-able

1. Put images in `public/images/knit-ables/{slug}/`.
2. Build the page from `src/pages/knit-ables/nifty-gifty-stocking.astro`. Pass `Hand to Machine Inspiration` to `KnitAblePageHeader` and set `showLogo={false}`. Include only the optional sections that have content. See `docs/lego-blocks.md`.
3. Keep `export const prerender = false`, call `loadKnitAblePageAccess` with the page path, and set the response status when the page is hidden. Unpublished and scheduled pages stay real 404s. Watson can preview with `?preview=1`.
4. Add a card to `KNIT_ABLES_CARDS` in `src/lib/knit-ables/knitAblesLanding.ts`. The schedule only recognizes slugs from that list. Leave the slug out of `KNIT_ABLE_INITIAL_PUBLISH_DATES` so it stays unpublished until Watson saves a date.

The tables below describe `KnitAbleInspirationPage` for the earlier pages that still use it.

## Required fields

| Field | Use |
| --- | --- |
| `path` | Page path, such as `/knit-ables/your-slug`. Also the return path after lesson sign-in. |
| `canonicalUrl` | Public canonical URL. |
| `title` | Page title. The layout adds `\| Knit it Now`. |
| `description` | Meta description. |
| `hero` | Inspiration photo: `src`, `alt`, `width`, `height`. It links to the original pattern. |
| `tagline` | Short line under the title. Earlier pages that still show the puzzle logo place it beside the title. |
| `intro` | Introduction under the tagline. |
| `builder.heading` | Soft green panel heading. |
| `builder.introduction` | Panel introduction. `before` is required. Add `link` and `after` when the builder name sits in the middle of the sentence. |
| `builder.steps` | Compact indented bullets. An empty list omits the bullets. A step can be a string, or `{ lead, text }` when the opening phrase should be bold. |
| `builder.cta` | Member and visitor actions. Pass the pattern landing page `cta`. The layout shows the checking state, the member button, and the visitor membership and sign-in links. |
| `pattern` | Original pattern heading, copy, button label, and URL. |
| `yarn` | Yarn section heading, card heading, paragraphs, button label, and URL. |

On desktop the photo sits beside the title block, and the pattern and yarn sections sit beside each other. On narrow screens those pairs stack.

## Optional fields

Omit the field, or leave a list empty, and the layout drops that piece.

| Field | Use |
| --- | --- |
| `palette` | Color inspiration. `colors` are hex values (`#e56b93` or `#fff`). Set `bordered: true` on a near-white swatch. `label` and `caption` are optional. These colors can come from the suggested yarn rather than the photographed garment. |
| `builder.closing` | Paragraphs after the bullets. Set `emphasis: true` on the bold green closing line. Set `heading: true` for a subheading in the panel, or `strong: true` for a bold sentence. |
| `hero.href` / `hero.rel` | Override the photo link. The default is the original pattern link with the affiliate `rel`. |
| `pattern.rel` / `yarn.rel` | Override the affiliate `rel` for a non-affiliate link. |
| `yarn.image` | Optional yarn photo. `featured` and `imagePlacement` (`above` or `beside`) match `KnitAbleYarnCard`. |
| `lessons` | Helpful member lessons. The panel is collapsed. The summary count is `items.length`. Each `href` must be `/videos/{contentId}` so the existing lesson modal and membership check can open it. |
| `perspective` | Machine-knitter notes after the photo and before the builder. `heading`, optional `intro`, and `points` with a bold `lead` plus `paragraphs`. A paragraph can be a string, or text mixed with `{ label, href }` links. Set `introVoice` to put only the intro in an outlined speech bubble. Set `callout` on one point for a modest tip. The section is not a stack of cards. |
| `affiliateDisclosure` | Affiliate note. Include it when the page has affiliate links. It sits at the end of the page unless `affiliateDisclosureBeforeLinks` is true, which places the same note above the pattern and yarn links. |

## Shared pieces the template already uses

- `KnitAblePageHeader` for the eyebrow and title. The puzzle logo is retired from the Hand to Machine Inspiration standard. `showLogo` stays on only for earlier pages that still use this template.
- `KnitAbleLinkedImage` and `KnitAbleYarnCard`
- `KnitAblePreviewBanner` and the request-time schedule gate
- `initPatternBuilderLandingCta` for member and visitor actions
- `bootHelpHubMemberLessonGates` for the lesson list and authorized video modal
