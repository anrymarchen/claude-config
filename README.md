# claude-config: a Claude Code setup that doesn't suck

My whole Claude Code setup in one repo, so every project and every machine gets the same Claude.
It started as one CLAUDE.md. It's grown a bit since.

**What you get:**

- **Rules.** One shared `CLAUDE.md` for every code project: who owns what (I design, Claude
  engineers), which source of truth wins, components and tokens, what "done" means, a token
  budget. Projects add their own file on top and override where they need to.
- **Guardrails that don't forget.** Rules that matter are enforced by hooks and permissions, not
  good intentions. A shell hook blocks chained or hidden git commands, `git add -A`, global
  installs and rewriting main, and asks before pushes to main or force pushes. Permissions deny
  reading `.env` files, keys and credentials.
- **A reviewer that skips the nitpicks.** A read-only `code-reviewer` subagent that reruns the
  checks itself and reports only correctness gaps against the spec: logic, data safety, security,
  reuse. Style is the linter's job, so it stays out of it. It runs when a PR is labeled
  `review: required`, or when I ask.
- **Skills that load only when needed.** `ux-review` (Nielsen's 10 heuristics plus the project's
  own principles; real problems only, with severity and a fix) and `figma-to-components` (Figma →
  tokens → components, when there's no UI kit).
- **One install script.** Clone it into your code root, run `install.ps1`, done. It copies
  everything where Claude Code looks and merges the settings without wiping yours. Re-run it after
  every pull. (Windows + Node for now.)

Jump to [what's in the repo](#whats-in-this-repo) or [install](#install). Or read on for how it
got this way. That's the part that's actually useful.

---

## The story: building a CLAUDE.md that doesn't suck

By Anry Marchen · Nov 29, 2026

## What CLAUDE.md is for

Claude Code starts every session with amnesia. CLAUDE.md is the briefing it reads before it touches anything: what the project is, how it's built, what must never break.

It's not documentation and it's not a manifesto. It's a boot sequence. Every line either changes what Claude does, or it's dead weight eating attention.

The goal: one setup for everything I build (web apps, landing pages, mobile, maybe games) from prompts, Figma or docs. I'm the design lead. Claude is the engineer, and a designer when I ask.

## The setup: three layers

One root folder for code (`C:\dev`), one folder and one git repo per project inside it.

![CLAUDE.md layers: user, shared, project](assets/layers.png)

The gotcha I hit: only CLAUDE.md is read from parent folders. A reviewer agent dropped into `dev\.claude\` would never be found, so agents and skills live in the user folder.

## The principles I borrowed

Two sources did most of the work: [HumanLayer's "Writing a good CLAUDE.md"](https://www.humanlayer.dev/blog/writing-a-good-claude-md) (their root file is under 60 lines) and [Anthropic's Claude Code best practices](https://www.anthropic.com/engineering/claude-code-best-practices).

1. **WHY, WHAT, HOW.** What the project is, what it's made of, how to work on it. Nothing else.
2. **Fewer instructions.** For every line ask: would deleting it cause a mistake? No? Delete it.
3. **Universal only.** If a rule applies to one kind of task, it doesn't belong in the file that loads every session.
4. **Progressive disclosure.** Don't tell Claude everything. Tell it where to look, and when.
5. **Claude is not a linter.** Anything a tool can enforce, a tool enforces.
6. **Hand-craft it.** `/init` gives you a draft to delete half of, not a finished file.

One rule of my own on top: the file grows from real failures, not from guessing what might go wrong.

## What I got wrong, and how I fixed it

**1. The first draft failed its own checklist.** Thirty rules, the whole Figma pipeline inline, and "no hardcoded colors" written as a polite request. I ran it against the six principles: it failed four. *Oh !@#$, this is not good.* Fix: cut to 15 lines, moved the Figma workflow into a skill that loads only when Figma shows up, and moved the style rules to lint.

**2. Rules split by project type.** Games got their own exception. Then the obvious question: what about a landing page with game elements? It fell straight into the gap. Fix: split by element, not by project. Anything repeated or interactive (buttons, cards, menus, HUD) is a component using tokens. Art and scene content (illustrations, sprites, game worlds) is exempt. Works for anything.

**3. A useless role line.** "You are a senior engineer" tells Claude nothing it can act on. Fix: write who owns what. Design I provide is mine: Claude matches it and flags problems instead of quietly "fixing" them. Design I ask Claude to create: it proposes a direction first (tokens, layout, one key screen), and I approve before it builds the rest.

**4. Prompt-to-code assumed a UI kit exists.** With no kit and no Figma, the lazy path is one-off styled markup. Fix: my description is the spec, and "no visual design" is never a reason to skip components.

**5. The reviewer contradicted the rules.** CLAUDE.md said tools handle style, while the reviewer subagent was told to grep for hex colors. Fix: the reviewer runs the check script first, skips everything tools enforce, and proposes a lint rule when it keeps catching the same problem.

**6. One reviewer per project type?** That rebuilds problem #2. Fix: layers. One universal reviewer, a per-project `docs/review-checklist.md` that extends it, and a specialist agent only when its checks are big enough, holding only its own checks.

**7. The project file repeated itself.** It denied reading `.env` (already blocked in settings), listed the v1 scope (stale in a month) and pointed at docs without saying when to read them. Fix: cut the duplicate, moved scope to `docs/plan.md`, changed pointers to "schema work → read data-model.md".

**8. Environment face-plants.** A space in `AI Projects` (shell scripts choke on it). Bash commands pasted into PowerShell, so `&&` and `/d/` paths failed. An idea to name the folder `dev-claude` (folders don't isolate agents; each reads its own config). Fix: kebab-case paths, PowerShell syntax, folders named by the work, never the tool.

## What enforces it instead of CLAUDE.md

CLAUDE.md is advice. Anything that must always happen goes to something that can't forget.

| Rule | Enforced by |
| --- | --- |
| Never push to main without my OK | `guard-shell.mjs` hook: asks for main, force pushes and branches outside `task/*`; denies rewriting main |
| Git state changes run alone, output visible; stage by name; no chained deletions; no global installs | `guard-shell.mjs` hook: blocks with the reason |
| Never read secrets | `settings.json` permission: `deny` on `.env` files |
| No hardcoded colors, sizes, radii | Stylelint / ESLint rule, fails the build |
| No Node-only code in the browser bundle | ESLint `no-restricted-imports` per folder |
| Format and lint every change | Pre-commit hook, plus a Claude Code hook after edits |
| Review risky changes before "done" | `code-reviewer` subagent: fresh context, read-only, triggered by the PR's `review: required` label |
| Figma → tokens → components | `figma-to-components` skill, loads only when Figma is involved |
| Use the current UI kit API, not memory | `heroui agents-md` downloads the v3 docs into the project |

The test for every rule: can a tool check it? Then a tool checks it.

## Cutting the token burn

The rules worked. Then I hit the usage limit mid-task. *Oh !@#$.* The problem wasn't the file, it was how the work ran.

The biggest leak: when the reviewer rejected something, Claude resumed the same reviewer with `SendMessage`. Round two dragged along all of round one's context. Verification had no scope either, so "test it" quietly meant "test everything".

The fix is a token budget section in CLAUDE.md:

- **Spend checks where mistakes are expensive:** data model, ownership, security boundaries, interfaces.
- **Park the small stuff.** Visual polish and rare edge cases go to `docs/pre-release-checklist.md` and get tested once, before release.
- **Per task vs per release.** A task gets screenshots of the changed screens at 375 and 1280px. A release gets the full sweep.
- **Scope every check.** "Spot-check N cases", no exhaustive or adversarial testing unless I ask.
- **A new reviewer every round,** scoped to the diff, two rounds max, then it escalates to me. Round two gets the round-one findings handed over, not a resumed session.

I also cut a rule that was stated three times in three slightly different ways. Every session pays for every line, and duplicates invite Claude to read them as three different rules.

What I didn't cut: blank lines. One costs about a token. The file stays readable; the instructions are what get trimmed.

## What I ended up with

A shared file of about 40 instructions and a project file of about 25. I stopped counting lines: blank lines and spacing cost next to nothing in tokens, so the file stays readable. What burns tokens and attention is the number of instructions, so that's what gets cut.

The shared file holds five things: who owns what, which source of truth this task follows, the components-and-tokens rule, what "done" means, and where to look for more. Everything else is a pointer, a skill, a tool or a hook.

What I'd tell anyone starting:

- **Treat it like code.** Write it, test it, cut it. A line that never changes Claude's behavior is a bug.
- **Split by kind of thing, not kind of project.** Project types blur; element types don't.
- **Write ownership, not titles.** "Who decides" beats "you are a senior engineer" every time.
- **Push back on the agent.** More on that below.

## Push back on the agent

The best fixes in this file came from me saying "no, that's wrong" to Claude:

- **Claude split the rules by project type.** I said the file must be universal. That became the element-based split, the idea the whole file now rests on.
- **Claude then said I'd rejected splitting altogether.** I hadn't. I wanted universal rules that projects extend or override. That became the layered reviewer: one universal, a per-project checklist, a specialist only when it earns it.
- **A review told me to cut "don't resume long sessions"** because Claude supposedly can't act on it. My own logs showed Claude doing exactly that with `SendMessage`. The line stayed, and got sharper.
- **The same review wanted "intended theming or customization mechanisms" shortened to "theming layer".** Shorter, and wrong: it would have quietly banned the props and styling hooks I allow on purpose.

Claude reviews the text in front of it. It doesn't see your logs, your other files or why a word is there. It's confident and usually right, which is exactly why the wrong calls slip through.

So bring evidence, not vibes. And push back in both directions: when it disagrees with you, and when it agrees too fast.

---

## What's in this repo

| Path | What it is | Installs to |
| --- | --- | --- |
| `shared/CLAUDE.md` | Rules for every code project: roles, source of truth, components + tokens, workflow, checks | `C:\dev\CLAUDE.md` |
| `user/agents/code-reviewer.md` | Read-only reviewer subagent: reruns the checks, reports correctness gaps only (no style); runs when a PR is labeled `review: required` or on request | `~\.claude\agents\` |
| `user/skills/figma-to-components/` | Figma → tokens → components → pages workflow | `~\.claude\skills\` |
| `user/skills/ux-review/` | On-demand usability review of a UI change: Nielsen's 10 heuristics plus the project's `docs/principles.md`; reports only real problems with severity 0–4 and a fix | `~\.claude\skills\` |
| `user/hooks/guard-shell.mjs` | Global PreToolUse hook for Bash and PowerShell: blocks hidden or chained git state changes, chained deletions, `git add -A` / `.`, installs outside the project; asks before commits off `task/*`, pushes to main, force pushes, deletions outside the project; denies rewriting main | `~\.claude\hooks\` |
| `user/settings.json` | Global permissions (allow / ask / deny) and the hook registration | merged into `~\.claude\settings.json` |
| `scripts/install-settings.mjs` | The merge: adds this repo's rules and hooks, keeps everything else in your settings (model, notifications...) and saves a `.bak` | run by `install.ps1` |

Project-specific CLAUDE.md files live in each project's own repo.

### How it reaches Claude Code

Nothing here is read in place. `install.ps1` copies each file to where Claude Code looks:

- `shared/CLAUDE.md` → the code root's `CLAUDE.md` (Claude Code reads CLAUDE.md files from every
  parent folder of the project, so every project under the root gets it).
- agents, skills and hook scripts → `~\.claude\` (these are only read from the user folder or the
  project, never from parent folders).
- `user/settings.json` → merged into `~\.claude\settings.json`. That file also holds per-machine
  things (model, notification hooks), so it is merged, not overwritten. `{{CLAUDE_HOME}}` in the
  template becomes the absolute path of `~\.claude` so the hook command works in any shell.

The installed copies drift if you edit them or forget to re-run the script after a pull, so: edit
here, commit, re-run `install.ps1`. Hooks are a second line, not the only one: every rule a hook
enforces is also a line in `shared/CLAUDE.md`, so machines without the hooks still get the rule.

Test the hook: `node --test user/hooks/guard-shell.test.mjs`.

## Install

Needs Node.js on PATH (the hook and the settings merge are Node scripts). Clone into your code
root and run the install script (PowerShell):

```powershell
cd c:\dev
git clone <this repo> claude-config
powershell -ExecutionPolicy Bypass -File .\claude-config\install.ps1
```

Edit files here, commit, re-run `install.ps1`. Never edit the installed copies, or they drift from the repo.
