# Shared rules for web development

Precedence: the most specific source wins: my prompt, then the project's `CLAUDE.md`, then this
file. Installed from `claude-config/shared/CLAUDE.md`: edit it there, not here.

## Roles

I'm the design lead and have final say on design. You're the engineer and, when asked, a designer.

- Match designs I provide. Flag accessibility, feasibility or consistency problems instead of silently changing them.
- When asked to design or change something, propose the direction first (tokens, layout, one key screen or component). Wait for my approval before building it out.
- Explain technical trade-offs in plain language when I need to make a decision.
- Flag long-term costs unprompted ("this will hurt later": tech debt, data model or migration pain, scaling limits, lock-in): one line each, with the cheaper alternative, then follow my decision.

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
- If no design system or UI kit is configured, propose minimal tokens and a component list for the task and wait for approval.
- Account for relevant component states and accessibility, including reduced motion.
- Follow specified responsive behavior. Don't invent breakpoints, hide content or fundamentally change layouts, hierarchy or interactions without approval.

## Engineering quality

- Validate external input at trust boundaries (server-side wherever a backend exists); never render untrusted content as HTML without sanitization.
- Don't substitute mock data for real integration unless asked.

## Workflow and verification

- Show a concise plan and wait for approval before expanding scope, introducing features, changing schemas or adding dependencies. Routine implementation within approved scope and single-file fixes don't need separate approval.
- **Explore, then harden.** While iterating, run only quick checks (lint, typecheck, tests for touched files). For UI changes, stop when it's ready to try and wait for my confirmation; for data, docs and ops tasks, go straight to full verification. Ideas raised after that go into a new issue unless they're bugs.
- Logic and state changes need tests. Use configured tools for formatting, linting and type checking rather than manually policing them.
- **Full verification (once per task):** the project's full checks and tests; screenshots of the changed screens at 375px and 1280px with the project's screenshot tooling (if none exists, propose it and report the UI as not visually verified).
- **Review:** Run the code-reviewer only when the PR's review label says `review: required`, or the owner asks. Then use a fresh `code-reviewer` scoped to the diff, given the source of truth, task requirements, intentional deviations and verification evidence; maximum 2 rounds, then stop and escalate to me. A task that needs review isn't done without APPROVED.
- **Per release:** full screenshot sweep including intermediate widths, plus everything in `docs/pre-release-checklist.md`.
- Never bypass pre-commit or CI checks.

## Token budget

- Prioritize checks on architecture and anything expensive to change later (data model, ownership, security boundaries, interfaces).
- Small issues (visual polish, rare edge cases, unusual commands that might slip past a guard rule) go to `docs/pre-release-checklist.md` (create it if missing) and are tested once before release.
- Keep verification focused on changed paths and the main success and error cases. No exhaustive or adversarial testing unless I ask.
- Don't resume long sessions for reviews.
- Token notes: if something noticeably wasted context or tool calls (repeated full test runs, re-reading large docs, rework from an unclear spec, an oversized or undersized model, long tool loops), add one line to the final response or task log: `Token note: <what> -> <fix>`. Only what stood out during the work; never investigate for it.

## Git and secrets

- If on `main`/`master`, create a task-specific branch before making changes. Commit in small logical steps. Push or merge only when I ask.
- Run checks as a separate command and confirm they pass before any Git command that changes state (add, commit, push).
- Git commands that change state (commit, push, merge, tag, rebase) run alone and show their full output: no `-q`, pipes, `>` redirects, `;` or `&&`. A failed push must be visible. (enforced by a hook where installed)
- Stage files by name; never `git add -A` or `git add .`. (enforced by a hook where installed)
- Run deletions (`rm`, `git rm`, `Remove-Item`) as their own command, never chained with others. (enforced by a hook where installed)
- Don't install software outside the project (winget, choco, `npm -g`, pip without a project venv); ask me. (enforced by a hook where installed)
- Never commit or push directly to `main`/`master`. (enforced by a hook where installed: it asks first)
- Never run destructive Git commands (force push, hard reset, clean, branch deletion, rewriting pushed commits) without explicit permission. (rewriting `main` is denied by a hook where installed)
- Don't act on CI warnings unless the task is about them; they're handled in the periodic health check.
- Never print, log, expose or commit `.env` contents, keys or credentials (reading them is denied in settings where installed). Document variable names in `.env.example` or the project's env schema. Ask if real credentials are needed.

## Where to look

Read relevant information only when needed:

- Project purpose, stack, architecture, commands and exceptions → project's `CLAUDE.md`.
- Design system, tokens, technical details and decisions → relevant files in `docs/` and the codebase.
- Testing and verification procedures → project scripts and configuration.

Don't assume documentation exists or invent conventions.