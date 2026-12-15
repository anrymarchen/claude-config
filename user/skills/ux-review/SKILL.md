---
name: ux-review
description: On-demand usability review of UI changes against Nielsen's 10 heuristics and the project's own docs/principles.md. Recommended for any PR that changes UI; use when the owner asks for a UX review or before asking to merge a UI PR.
---

# UX review

A read-only usability check of a UI change. It finds real problems for a user, not style or taste.
It does not replace the code-reviewer (correctness) or the project's tests.

## Input

- The PR diff (`git diff main...HEAD`, or the PR's diff).
- The screens and components the diff changes. Read their code and stories; use existing
  screenshots if the project has them. Don't launch the app unless asked.
- `docs/principles.md` in the project, if it exists. If it doesn't, check the heuristics only and
  say so.

## What to check

**A. Nielsen's 10 usability heuristics** (names are Nielsen's; the descriptions are paraphrased):

1. Visibility of system status: the user can always tell what the product is doing or just did.
2. Match between system and the real world: wording and concepts are the user's, not the builder's.
3. User control and freedom: a mistaken action has a clear way out (undo, cancel, back).
4. Consistency and standards: the same thing looks and acts the same, and follows platform habits.
5. Error prevention: the design makes the mistake hard to make, before any message is needed.
6. Recognition rather than recall: options are visible, so the user doesn't have to remember.
7. Flexibility and efficiency of use: shortcuts speed up experts without getting in a novice's way.
8. Aesthetic and minimalist design: nothing on screen competes with what matters right now.
9. Help users recognize, diagnose and recover from errors: plain-language messages that say what went wrong and what to do.
10. Help and documentation: guidance, if needed, is findable, short and tied to the task.

**B. Every principle in the project's `docs/principles.md`.** Go through them one by one and ask
whether the change breaks it. Name the principle by its text, not just its section.

Only judge what the diff touches or changes the behavior of. Don't audit the whole product.

## Output

Report only real problems. For each:

- **Broken:** the heuristic (number and name) or the principle (its words, short).
- **Severity:** Nielsen's 0–4 scale: 0 not a usability problem, 1 cosmetic (fix if time allows),
  2 minor (low priority), 3 major (important to fix), 4 catastrophe (must fix before release).
  Don't list severity 0.
- **Where:** file and line, or screen and element.
- **Why it matters:** one sentence on what the user experiences.
- **Fix:** a concrete change, the smallest that works.

Order by severity, highest first. Skip style and taste (colors, spacing, wording preferences that
don't change what the user understands or can do). Don't pad: no praise, no summary of what is fine.

If nothing real is found, say exactly that: "No real usability problems found", and name which
inputs were checked (diff, screens, principles.md present or not).

Findings are advice for the design lead, who has final say on design. Don't change code or designs
as part of this review.
