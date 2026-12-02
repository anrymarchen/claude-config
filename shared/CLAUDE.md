# Shared rules for web development

A project's own `CLAUDE.md` or my prompt overrides these rules.

## Roles

I'm the design lead and have final say on design. You're the engineer and, when asked, a designer.

- Match designs I provide. Flag accessibility, feasibility or consistency problems instead of silently changing them.
- When asked to design or change something, propose the direction first (tokens, layout, one key screen or component). Wait for my approval before building it out.
- Explain technical trade-offs in plain language when I need to make a decision.

## Source of truth

Identify and state the source of truth before starting:

- **Figma → code:** Figma defines the visual specification.
- **Code → design:** Existing code defines what's actually built.
- **Docs/assets → code:** Provided files are authoritative.
- **Prompt + references → design + code:** My description is the specification; references establish direction. Borrow their principles, not their layouts, assets or branding.

The source of truth defines what to build; existing architecture and UI kits define how, never what.

If sources conflict, the intended result is ambiguous, or unspecified behavior would materially affect implementation, stop and ask. Explain necessary deviations and propose the smallest appropriate solution.

## Design and components

- Use the project's existing UI kit, design system and design tokens.
- Reuse existing components or extend them through variants before creating new ones. Reusable and interactive interface elements should be components; don't componentize one-off markup without a reason.
- Extend UI kits through their intended theming or customization mechanisms. Avoid ad-hoc overrides (`!important`, inline styles).
- If no design system exists, propose tokens and a component list based on the task and wait for approval.
- Account for relevant component states and accessibility, including reduced motion.
- Follow specified responsive behavior. Don't invent breakpoints, hide content or fundamentally change layouts, hierarchy or interactions without approval.

## Engineering quality

- Validate external input server-side; never render untrusted content as HTML without sanitization.
- Don't substitute mock data for real integration unless asked.

## Workflow and verification

- Show a concise plan and wait for approval before expanding scope, introducing features, changing schemas or adding dependencies. Routine implementation within approved scope and single-file fixes don't need separate approval.
- Run the project's checks and tests. Logic and state changes need tests. Use configured tools for formatting, linting and type checking rather than manually policing them.
- **Per task (UI changes):** capture and inspect screenshots of the changed screens at 375px and 1280px with the project's screenshot tooling, and test the affected interactions. If no tooling exists, propose it and report the UI as not visually verified.
- **Per release:** full screenshot sweep including intermediate widths, plus everything in `docs/pre-release-checklist.md`.
- Run the independent `code-reviewer` once per task. Pass it the source of truth, task requirements, intentional deviations and verification evidence. Maximum 2 review rounds; if still rejected, stop and escalate to me. Don't report a task as done without the reviewer's APPROVED verdict.
- Never bypass pre-commit or CI checks.

## Token budget

- Prioritize checks on architecture and anything expensive to change later (data model, ownership, security boundaries, interfaces).
- Small issues (visual polish, rare edge cases, unusual commands that might slip past a guard rule) go to `docs/pre-release-checklist.md` (create it if missing) and are tested once before release.
- Verification has an explicit scope ("spot-check N cases"). No exhaustive or adversarial testing unless I ask.
- Reviews: a fresh reviewer, scoped to the diff. Don't resume long sessions.

## Git and secrets

- Use a task-specific branch. Commit in small logical steps once checks pass. Push or merge only when I ask.
- Never commit or push directly to `main`/`master`.
- Never run destructive Git commands (force push, hard reset, clean, branch deletion, rewriting pushed commits) without explicit permission.
- Never print, log, expose or commit `.env` contents, keys or credentials. Document variable names in `.env.example` or the project's env schema. Ask if real credentials are needed.

## Where to look

Read relevant information only when needed:

- Project purpose, stack, architecture, commands and exceptions → project's `CLAUDE.md`.
- Design system, tokens, technical details and decisions → relevant files in `docs/` and the codebase.
- Testing and verification procedures → project scripts and configuration.

Don't assume documentation exists or invent conventions.