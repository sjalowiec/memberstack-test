# Pattern System Standards

## Purpose

The Pattern System Standards define how every Knit It Now pattern system is designed, developed, tested, and maintained.

The goal is simple:

> Every pattern should produce accurate, repeatable results before a knitter ever sees it.

These standards eliminate guesswork, reduce regressions, and ensure every pattern system behaves consistently across the site.

---

# Core Principles

## Test the math, not the written pattern.

The written instructions are generated from calculated values.

If the calculations are correct, the written pattern will be correct.

Focus testing on:

- stitch counts
- row counts
- shaping calculations
- construction logic
- validation rules

instead of manually checking finished pattern text.

---

## Every bug becomes a permanent test.

Whenever a bug is discovered:

1. Reproduce it in an automated test.
2. Fix the underlying code.
3. Verify the test passes.
4. Keep the test permanently.

This prevents the same issue from returning later.

---

## One responsibility per module.

Pattern systems should be built from small, focused modules rather than one large file.

Typical components include:

- Pattern builder
- Pattern calculations
- Validation
- Rendering
- Workspace editing
- Save/load
- Pattern generation
- Tests

Each module should have a single responsibility.

---

# Sizing category and standard size

This is a permanent pattern standard. Every current and future pattern builder follows it.

The standard size is a starting template. It is not a limit on the finished measurements.

## During creation

The knitter chooses the sizing category, where the pattern has one, and the standard size while creating the pattern.

Categories include Baby, Child, Woman, and Man, where that pattern offers them. Some patterns fold the category into the size name. A hat has finished sizes and no separate category. A sock or mitten size already names the category. A triangle scarf uses quick sizes that fill its measurements. A pattern with no body-size chart does not invent one.

## After the pattern is generated

The sizing category and the standard size are locked.

Summary/Edit shows them as read-only information. It does not show a size dropdown, a category dropdown, or a disabled copy of those controls.

Where a sentence is needed, use: "To start with a different standard size, create a new pattern."

A different category or a different starting size means a new pattern. An adult sweater cannot become a baby sweater by editing the pattern that already exists.

## What stays editable

Locking the category and the starting size does not lock the finished pattern.

These stay editable where that pattern already supports them:

- Individual finished measurements
- Stitch gauge
- Row gauge
- Pattern name
- Other choices that pattern already offers

Existing limits stay in place. Set-In Sleeve still keeps its sleeve-cap checks. A measurement the knitter did not change is not a reason to reopen the size list.

## What a later edit must not do

Changing a measurement or the gauge must not:

- Reset an unrelated measurement the knitter already changed
- Put the original size-chart defaults back
- Change the stored sizing category or standard size
- Bring in measurements from a different sizing template
- Overwrite a saved pattern on open

Diagrams, written instructions, and printed instructions use the measurements and gauge stored on the pattern.

## Saved patterns

Opening a saved pattern shows the category and size stored on that pattern. It does not rewrite them, and it does not rebuild the measurements from the chart.

# Pattern System Structure

Although every pattern may differ slightly, a complete pattern system will typically include:

```
src/lib/patterns/{pattern}/

patternMath.ts
patternValidation.ts
patternRenderer.ts
patternWorkspace.ts
patternSave.ts
patternMath.test.ts
patternValidation.test.ts
```

Supporting files may include:

- builder workflows
- UI helpers
- edit drawer logic
- summary generators
- measurement helpers
- image helpers

---

# The Pattern Calculator

The calculator is responsible for converting user inputs into knitting values.

Inputs may include:

- gauge
- measurements
- size
- style
- fit
- options

Outputs include:

- stitch counts
- row counts
- shaping schedules
- bind-off locations
- sleeve calculations
- neckline calculations

The calculator should contain no UI code.

---

# Validation

Validation confirms the calculated values are internally consistent.

Examples include:

- stitch counts greater than zero
- row counts greater than zero
- crown depth does not exceed total rows
- neckline shaping fits within body length
- shaping never produces negative stitches
- decreases never exceed available stitches
- measurements remain within acceptable limits

Validation protects against impossible or broken patterns.

---

# Automated Tests

Every pattern system should include automated tests.

Tests should verify:

- calculations
- validation
- edge cases
- previously fixed bugs

---

## 1. Known Scenarios

Known scenarios use fixed inputs with expected outputs.

Example:

```
Gauge:
5 stitches/inch

Size:
Medium

Expected cast on:
180 stitches

Expected total rows:
260
```

These become the answer key for future development.

---

## 2. Validation Tests

Validation tests verify rules instead of exact numbers.

Examples:

- stitch count is positive
- row count is positive
- neckline rows fit within body rows
- sleeve decreases never exceed sleeve length

---

## 3. Regression Tests

Whenever a bug is fixed, create a test that reproduces it.

Examples:

- cardigan front width incorrect
- V-neck shaping error
- sleeve override issue
- stale workspace values
- edit drawer refresh bug

Regression tests ensure solved problems remain solved.

---

## 4. Randomized Tests (Fuzz Testing)

Randomized tests generate many combinations automatically.

Examples include random:

- gauges
- sizes
- sleeve lengths
- measurements
- ease values

The goal is not to verify exact numbers.

The goal is to verify that calculations remain stable and never fail unexpectedly.

---

# Development Workflow

Whenever a pattern system changes:

1. Modify the calculation or feature.
2. Update or add automated tests.
3. Run the relevant test suite.
4. Fix any failures.
5. Test the workflow in the browser.
6. Test all access levels.
7. Push to the development environment.
8. Perform real-world testing before production.

---

# Browser Testing Checklist

Every significant pattern change should be tested as:

- Guest
- Logged in (no subscription)
- Member
- Beta member (when applicable)

Verify:

- builder
- save
- edit
- workspace
- library
- PDF generation
- gating
- pattern regeneration

---

# Before Every Release

Before releasing a pattern system:

- All automated tests pass.
- No validation failures.
- Browser workflow verified.
- Save and edit confirmed.
- PDF generated successfully.
- Gating behaves correctly.
- Existing regression tests pass.

---

# Goal

Before a machine knitter creates a pattern:

- the calculations have been tested
- validation rules have been checked
- edge cases have been explored
- previous bugs remain fixed
- the workflow has been verified

The knitter should never become the first tester of the math.