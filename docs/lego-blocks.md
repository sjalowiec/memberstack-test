# Knit it Now – Lego Block Reference

This file keeps track of reusable components (“Lego Blocks”) used in the Knit it Now tools and wizards.

It helps remember:
- what blocks exist
- where they live
- when to use them


---------------------------------------------------

TOOL HELP TOGGLE

Location:
src/components/tools/ToolHelpToggle.astro

Purpose:
Adds a small help button to a tool. When clicked, it opens instructions or a tutorial link.

Use when:
A tool needs optional help or a video explanation.

Example:

<ToolHelpToggle title="Gauge Help">

Measure gauge from a swatch larger than 4 inches (10 cm).

<a href="/learn/measuring-gauge">
Watch the quick swatch tutorial
</a>

</ToolHelpToggle>


---------------------------------------------------

RESULT HIGHLIGHT CARD (planned)

Location:
src/components/tools/ResultHighlightCard.astro

Purpose:
Displays the main result of a tool in a large, clear format so the answer is easy to see.

Example result display:

50
Maximum Knitted Width

Use when:
A calculator produces one main answer that should stand out.


---------------------------------------------------

WIZARD BACK LINK

Location:
src/components/wizards/WizardBackLink.astro

Purpose:
Adds a consistent back navigation link for wizard-style tools.

Example:

<WizardBackLink />


---------------------------------------------------

UNIT TOGGLE

Location:
src/components/wizards/components/UnitToggle.astro

Purpose:
Lets the user switch between Inches and Centimeters.

Triggers the event:
kbm:units-change

Used in:
tools that support both inches and centimeters.


---------------------------------------------------

PRINT BUTTON

Location:
src/components/common/PrintButton.astro

Purpose:
Reusable button that allows users to print instructions or tool results.

Example:

<PrintButton />


---------------------------------------------------

HOW MOST TOOLS ARE BUILT

Typical layout:

Tool Title

[ Help button ]

Inputs

Calculate Button

Result


---------------------------------------------------

ADDING NEW LEGO BLOCKS

When creating a new reusable component:

1. Add it to this file
2. Record where the file lives
3. Write a short explanation
4. Add a small example if helpful


SAVED PATTERN STICKY NAVIGATION

Location:
src/components/patterns/SavedPatternStickyNav.astro
src/lib/patterns/patternInpageNav.ts

Purpose:
Sticky in-page navigation for every saved pattern page. Each pattern passes its own section links and Edit / Print actions. The bar adds a Top link back to the pattern header. On a narrow screen the section links scroll and the actions stay visible. The bar is omitted from print.

Example:

<SavedPatternStickyNav actionsAttrs={["data-sleeveless-pattern-actions"]}>
  <button type="button" data-testid="button-edit-pattern">Edit Pattern</button>
</SavedPatternStickyNav>


---------------------------------------------------

STRAIGHT-SHOULDER BACK SHORT-ROW NECKLINE

Location:
src/lib/patterns/legoBlocks/straightShoulderBackShortRowNeck.ts

Purpose:
Shapes a shallow round back neckline with needles in hold when the shoulders are straight. The carriage starts at the shoulder. Two setup rows knit the full shoulder section and return the carriage to the shoulder. Each additional hold is worked opposite the carriage, then knitted for two rows, including after the last hold. Hold groups stay on the measured neck depth from the round-neckline block. This block owns the longer row count: two setup rows plus two rows for every hold. The neckline starts early enough that the shoulder still ends on the same garment row. The written instructions, the shaping notation, and the shaping-map timing come from this block. The map draws the two knit rows after the last hold whenever the back timeline follows this sequence.

Use when:
A new or existing sweater back has straight shoulders and a shallow round neck worked in short rows. Call `straightShoulderBackNecklineStartRc` for the reset row, pass `straightShoulderBackShortRowNeck` when building the back timeline, and write the neckline with `straightShoulderBackShortRowNeckWrittenLines`. The shaping map reads that timeline. Do not copy the sequence into the garment pattern, and do not turn it on by garment name.

Do not use when:
The shoulder is bound off on the same row as the neck hold. Sleeveless and set-in sleeve backs do that, and they keep their own checklist and map. Also leave short-row shoulders, sloped shoulders, front necklines, cardigan center fronts, and neckband pickup on their own blocks.

Drop Shoulder uses this block for its straight-shoulder back only.


---------------------------------------------------

CROSS SHOULDER MEASUREMENT

Location:
src/lib/patterns/legoBlocks/crossShoulderMeasurement.ts

Purpose:
Labels the finished width from one outer shoulder point to the other, including the neck opening, on sweater Stitches & Rows diagrams. The measurement is the knitted width of the generated shoulder stitches (stitches divided by gauge), in the selected units. A split half shows that finished width as “Full cross shoulder” with no arrow, and puts the dimension arrow on the half on the needles, including its seam stitch.

Use when:
A sweater body diagram spans both outer shoulders, or a center-seam half needs the full width distinguished from the half on the needles. Sleeves, cardigan fronts, sideways bodies, hats, and socks do not use it.

---------------------------------------------------

CAST-ON EDGE LABEL

Location:
src/lib/patterns/legoBlocks/stitchesRowsDiagramLabel.ts

Purpose:
Labels every cast-on edge on body and sleeve Stitches & Rows diagrams with the generated stitch count and the knitted width of that count. The width is the stitch count divided by stitch gauge, in the selected units, to one decimal. A split piece uses the stitch count already drawn for that piece, including its seam stitch. A-line hems use the hem stitch count. This label does not change sizing or shaping. The diagram leaves room below the cast-on edge so the width stays visible on screen and in print.

Use when:
A Stitches & Rows diagram draws a cast-on edge for a sweater body or sleeve. Bind-off edges, neck widths, and body lengths keep their own measurements.

---------------------------------------------------

GLOSSARY TOOLTIP

Location:
src/components/common/GlossaryTooltip.astro

Purpose:
Reusable inline glossary tooltip used across tools, help panels, and page text.

import GlossaryTooltip from "../../components/common/GlossaryTooltip.astro";

<GlossaryTooltip id={843}>Proper Swatch</GlossaryTooltip>

---------------------------------------------------

READ-ONLY SIZING REFERENCE

Standard:
docs/pattern-system-standards.md — "Sizing category and standard size"

Purpose:
After a pattern is generated, Summary/Edit shows the original sizing category and standard size as text. It does not offer a way to change them. The sentence, where needed, is: "To start with a different standard size, create a new pattern."

Use when:
A pattern has a sizing category, a standard size, or both. Finished measurements and gauge stay editable. Do not add this control to the builder step where the knitter is still choosing the first size.

Built as `src/components/patterns/PatternSizingReference.astro`. Summary/Edit pages paint the stored category and size into it. The builder still uses its own size step while the pattern is being created.


---------------------------------------------------

HAND TO MACHINE INSPIRATION

Public name:
Hand to Machine Inspiration

That label sits above the project title. Backend code, Watson, and the routes keep the Knit-ables name. Pages stay at `/knit-ables/{slug}`.

The puzzle-piece logo beside the title is retired from this standard. Earlier Knit-ables that still use `KnitAbleInspirationPage` may show that logo until they are revised. Do not add it to a new page.

References:
https://knititnow.com/knit-ables/nifty-gifty-stocking
https://knititnow.com/knit-ables/christmas-stockings-your-way

Primary layout:
src/pages/knit-ables/nifty-gifty-stocking.astro
src/lib/knit-ables/niftyGiftyStocking.ts

Second reference, for the same public label and the optional machine-knitter perspective:
src/pages/knit-ables/christmas-stockings-your-way.astro
src/lib/knit-ables/christmasStockingsYourWay.ts

Reuse:
- `KnitAblePageHeader` with eyebrow `Hand to Machine Inspiration` and `showLogo={false}`
- `KnitAbleYarnCard` for a yarn offer
- `KnitAblePreviewBanner`, `loadKnitAblePageAccess`, and `?preview=1` for Watson preview
- `initPatternBuilderLandingCta` for the membership button
- `FavoritesRuntime` on the project page

Layout, following Nifty Gifty Stocking:
On a narrow screen the page stacks the introduction, the photo, then the offers. From 768px up, the photo sits on the left. The title block sits to the right of the photo, and the offers sit under the title block. The photo uses `object-fit: contain` and is not cropped. The affiliate disclosure comes before the pattern and yarn links. The pattern link is a text link. The yarn offer uses the yarn card. The Knit It Now link for the machine-knitting instructions comes after those offers, with the membership button. Later sections use the page width.

Include only the optional sections that have content for the project:
- Pattern and yarn offers, with the affiliate disclosure before those links
- A member video or lesson, as on the Nifty Gifty ribbed cuff
- “Through the Eyes of a Machine Knitter,” as on Christmas Stockings, Your Way
- “Make It Your Own,” including a graph-paper link or motif gallery only when the project uses them

Field notes for pages that still render `KnitAbleInspirationPage` stay in `docs/knit-ables-inspiration-template.md`. New Hand to Machine Inspiration pages follow this block and the Nifty Gifty page.


---------------------------------------------------

SHAPING STEP STITCH COUNT

Location:
src/lib/patterns/legoBlocks/shapingStepStitchCount.ts

Purpose:
Tells the knitter that the stitch count beside a shaping step is the number of stitches in work when they reach that row counter, before the action.

Wording:
"The stitch count shown for each shaping step is the number of stitches you should have in work before you begin that step."

Use when:
A pattern shows a running stitch count beside a shaping action, in written instructions, a row-by-row chart, or a neckline and shoulder checklist. Place the block once on each piece, where the reader first sees those counts, on screen and in print. Use it only after that pattern's displayed counts follow this rule. A grouped instruction uses the count before the whole group. A row-by-row chart uses the count before that row. A completed-section result, such as "92 sts remain after shaping," stays a separate result.

Set-In Sleeve uses this block. Other builders can adopt the same block when their counts match.
