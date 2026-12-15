/**
 * Claude Code PreToolUse hook for Bash and PowerShell (installed globally by install.ps1).
 *
 * Blocks (exit 2, reason on stderr, Claude sees it and must change course):
 *   1. git commit / push / merge / tag / rebase with hidden or filtered output (-q, --quiet, a pipe,
 *      a > redirect) or chained with other commands (; && || or a new line).
 *   2. Deletions (rm, git rm, Remove-Item, del, rmdir...) chained with other commands.
 *   3. git add -A / --all / . : stage files by name.
 *   4. Installing software outside the project (winget, choco, scoop, npm -g, pip without a venv...).
 *
 * Asks the user (JSON permissionDecision "ask") instead of running silently:
 *   - commit or push while not on a task/* branch, push to main/master, a force push (except
 *     --force-with-lease to the current task/* branch), deleting a path outside the project.
 * Denies (JSON permissionDecision "deny"):
 *   - rewriting history on main/master: force push to it, rebase, commit --amend or reset --hard
 *     while on it, filter-branch / filter-repo.
 *
 * Quoted text (commit messages, here-docs, PowerShell here-strings) is ignored, so a ";" inside
 * a message is not a chain. The script never throws on odd input: unknown means allow.
 */
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Removes quoted text, here-docs and here-strings, so only shell syntax is left.
 * Each removed piece becomes a single placeholder word "Q".
 * @param {string} command
 * @returns {string}
 */
export function stripQuoted(command) {
  // PowerShell here-strings: @' ... '@ and @" ... "@ (the closer starts a line).
  let s = command.replace(/@(['"])[\s\S]*?\n\1@/g, ' Q ');
  // Bash here-docs: <<EOF, <<-'EOF', <<"EOF": drop the body up to the terminator line.
  s = s.replace(/<<-?\s*(['"]?)(\w+)\1([^\n]*)\n[\s\S]*?\n\s*\2\s*(?=\n|$)/g, ' Q$3 ');
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "'") {
      const end = s.indexOf("'", i + 1);
      if (end === -1) break;
      out += ' Q ';
      i = end;
    } else if (c === '"') {
      let j = i + 1;
      while (j < s.length && s[j] !== '"') j += s[j] === '\\' || s[j] === '`' ? 2 : 1;
      out += ' Q ';
      i = j;
    } else {
      out += c;
    }
  }
  return out;
}

/**
 * Splits a stripped command into simple commands at ; && || & | and new lines.
 * @param {string} stripped
 * @returns {string[]}
 */
export function segments(stripped) {
  return stripped
    .split(/;|&&|\|\||\||\n|(?<![<>&\d])&(?![>&\d])/)
    .map((part) => part.replace(/^[\s({]+|[\s)}]+$/g, '').trim())
    .filter(Boolean);
}

/** Global git options that come before the subcommand. */
const GIT_PREFIX = String.raw`\bgit(?:\.exe)?(?:\s+(?:-C|-c)\s+\S+|\s+--[\w-]+(?:=\S+)?)*\s+`;
const GIT_STATE = new RegExp(`${GIT_PREFIX}(commit|push|merge|tag|rebase)\\b(.*)`, 'i');

/**
 * Finds a state-changing git command in a simple command.
 * @param {string} segment
 * @returns {{ sub: string, args: string } | null}
 */
function gitState(segment) {
  const m = GIT_STATE.exec(segment);
  if (!m) return null;
  const sub = m[1].toLowerCase();
  const args = m[2];
  // `git tag`, `git tag -l`, `git tag --list` only list tags.
  if (sub === 'tag' && (!args.trim() || /(^|\s)(-l|--list|-n\d*)\b/.test(args))) return null;
  return { sub, args };
}

const DELETE_WORD = /^(?:rm|rmdir|rd|del|erase|unlink|shred|remove-item|ri|rimraf|git(?:\.exe)?\s+(?:-C\s+\S+\s+)?rm)\b/i;

/**
 * Reason to block the command, or null to let it through.
 * @param {string} command
 * @returns {string | null}
 */
export function blockReason(command) {
  if (typeof command !== 'string' || !command.trim()) return null;
  const stripped = stripQuoted(command);
  const parts = segments(stripped);
  const chained = parts.length > 1;

  // 1. Git commands that change state: full, visible output, alone.
  const git = parts.map(gitState).find(Boolean);
  if (git) {
    if (chained)
      return (
        `git ${git.sub} must run alone, not chained with other commands (; && || | or a new ` +
        'line). Run the checks first, read the result, then run the git command by itself.'
      );
    if (/(?<![\w-])(?:-q|--quiet|-[a-z]*q[a-z]*)(?![\w-])/i.test(git.args) && git.sub !== 'tag')
      return `git ${git.sub} must show its full output: drop -q / --quiet.`;
    if (/(?<![\d&])>|\b\d>(?!&1\b)|\*>|\bout-null\b/i.test(stripped))
      return `git ${git.sub} must show its full output: no redirect (>, 2>$null, Out-Null). A failure must be visible.`;
  }

  // 2. Deletions alone, so a failed earlier step can't change what gets deleted.
  if (chained && parts.some((p) => DELETE_WORD.test(p) || /\bxargs\s+(?:-\S+\s+)*rm\b/i.test(p)))
    return (
      'Deletions must run alone: no rm / git rm / Remove-Item combined with other commands ' +
      '(; && || |). Run the deletion as its own command and check what it removes.'
    );

  for (const part of parts) {
    // 3. Stage by name.
    const add = new RegExp(`${GIT_PREFIX}add\\b(.*)`, 'i').exec(part);
    if (add && /(?:^|\s)(?:-A|--all|\.|\.\/|:\/|\*|--no-ignore-removal)(?=\s|$)/.test(add[1]))
      return 'Stage files by name: git add <file> <file>. git add -A / --all / . sweeps in drafts, inbox files and anything private.';

    // 4. Software installs outside the project.
    const install = installReason(part, command);
    if (install) return install;
  }
  return null;
}

/**
 * @param {string} part one simple command, quotes stripped
 * @param {string} raw the full original command
 * @returns {string | null}
 */
function installReason(part, raw) {
  const outside =
    'Installing software outside the project is blocked: ask the owner to install it (or say ' +
    'which command to run in their own terminal). Project dependencies go through the project ' +
    'package manager.';
  if (/^(?:winget|choco|chocolatey|scoop|brew|apt|apt-get|dnf|yum|pacman|snap)(?:\.exe)?\s+(?:install|upgrade|add)\b/i.test(part))
    return outside;
  if (/^(?:sudo\s+)/i.test(part) && /\binstall\b/i.test(part)) return outside;
  if (/^(?:install-module|install-package|install-script)\b/i.test(part)) return outside;
  if (/^(?:cargo|go|gem|dotnet\s+tool)\s+install\b/i.test(part)) return outside;
  if (
    /^(?:npm|pnpm|yarn|bun)(?:\.cmd)?\s/i.test(part) &&
    /\b(?:install|i|add|update|up|upgrade|link)\b/i.test(part) &&
    /(?:^|\s)(?:-g|--global|--location[= ]global)(?=\s|$)|\byarn\s+global\b/i.test(part)
  )
    return outside;
  // pip: allowed only through a project venv (.venv/bin/pip, venv\Scripts\pip) or an active one.
  if (/^(?:\S*[\\/])?(?:pip3?|python3?|py)(?:\.exe)?\s/i.test(part) && /\bpip3?\b[^\n]*\binstall\b/i.test(part)) {
    const venvPath = /(?:^|[\\/\s])\.?venv[\\/]/i.test(raw);
    if (!venvPath && !process.env.VIRTUAL_ENV)
      return 'pip install outside a project venv is blocked: create one (python -m venv .venv) and use .venv/bin/pip (Windows: .venv\\Scripts\\pip).';
    if (/(?:^|\s)--user(?=\s|$)/.test(part)) return outside;
  }
  return null;
}

/**
 * The current branch of the repo the command runs in, or '' when unknown.
 * @param {string} cwd
 * @param {string} stripped
 */
function currentBranch(cwd, stripped) {
  const dashC = /\bgit\s+-C\s+(\S+)/.exec(stripped);
  const dir = dashC ? resolve(cwd, dashC[1]) : cwd;
  try {
    return execFileSync('git', ['-C', dir, 'branch', '--show-current'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 3000,
    }).trim();
  } catch {
    return '';
  }
}

const PROTECTED = /^(?:main|master)$/;

/**
 * Permission decision for commands that are allowed to run but need the owner (ask) or never
 * (deny). Pure apart from `branch`, which the caller supplies.
 * @param {string} command
 * @param {{ branch: string, cwd: string, projectDir: string }} ctx
 * @returns {{ decision: 'ask' | 'deny', reason: string } | null}
 */
export function permissionFor(command, { branch, cwd, projectDir }) {
  if (typeof command !== 'string') return null;
  const stripped = stripQuoted(command);
  const onMain = PROTECTED.test(branch);
  const onTask = /^task\//.test(branch);

  for (const part of segments(stripped)) {
    if (/\bgit\b.*\bfilter-(?:branch|repo)\b/i.test(part))
      return { decision: 'deny', reason: 'Rewriting git history (filter-branch / filter-repo) is not allowed.' };

    const sub = new RegExp(`${GIT_PREFIX}(\\S+)(.*)`, 'i').exec(part);
    if (sub) {
      const verb = sub[1].toLowerCase();
      const args = ` ${sub[2]} `;
      if (onMain && (verb === 'rebase' || (verb === 'commit' && /\s--amend\s/.test(args)) || (verb === 'reset' && /\s--hard\s/.test(args))))
        return { decision: 'deny', reason: `Rewriting history on ${branch} is not allowed (git ${verb}). Work on a task branch.` };

      if (verb === 'push') {
        const force = /\s(?:--force(?!-with-lease|-if-includes)\S*|-[a-z]*f[a-z]*)\s/.test(args) || /\s\+\S+/.test(args);
        const lease = /\s--force-with-lease(?:=\S+)?\s/.test(args);
        const refs = args.split(/\s+/).filter((a) => a && !a.startsWith('-'));
        const targets = refs.slice(1).map((r) => r.replace(/^\+/, '').split(':').pop());
        const toMain = targets.some((t) => PROTECTED.test(t.replace(/^refs\/heads\//, ''))) || (!targets.length && onMain);
        if (toMain && (force || lease))
          return { decision: 'deny', reason: 'Force-pushing main/master rewrites its history: not allowed.' };
        if (toMain) return { decision: 'ask', reason: 'Push to main/master: the owner confirms.' };
        if (force) return { decision: 'ask', reason: 'Force push: the owner confirms (only --force-with-lease to the current task branch runs without asking).' };
        if (lease && !(onTask && targets.every((t) => t === branch || t === 'HEAD')))
          return { decision: 'ask', reason: '--force-with-lease outside the current task branch: the owner confirms.' };
        if (!onTask && !targets.every((t) => /^task\//.test(t)))
          return { decision: 'ask', reason: `Push from "${branch || 'unknown branch'}" (not a task/* branch): the owner confirms.` };
      }
      if (verb === 'commit' && !onTask)
        return { decision: 'ask', reason: `Commit on "${branch || 'unknown branch'}" (not a task/* branch): the owner confirms.` };
    }

    if (DELETE_WORD.test(part)) {
      const outside = deletionTargets(part).filter((p) => isOutside(p, cwd, projectDir));
      if (outside.length)
        return { decision: 'ask', reason: `Deletes outside the project: ${outside.join(', ')}. The owner confirms.` };
    }
  }
  return null;
}

/** Path arguments of a deletion command (flags and the command word dropped). */
function deletionTargets(part) {
  const words = part.replace(DELETE_WORD, '').trim().split(/\s+/).filter(Boolean);
  return words.filter((w) => !/^-/.test(w) && w !== 'Q' && !/^\d?>/.test(w));
}

/**
 * True when the path resolves outside the project and outside the temp folder.
 * @param {string} p
 * @param {string} cwd
 * @param {string} projectDir
 */
function isOutside(p, cwd, projectDir) {
  let path = p.replace(/^~(?=[\\/]|$)/, process.env.HOME || process.env.USERPROFILE || '~');
  // Git Bash style /d/foo -> D:/foo on Windows.
  if (process.platform === 'win32') path = path.replace(/^\/([a-z])(?=\/|$)/i, (_, d) => `${d.toUpperCase()}:`);
  // A variable can't be resolved here; the permission rules still apply to it.
  if (path.includes('$')) return false;
  const full = resolve(cwd, path);
  const inside = (root) => {
    if (!root) return false;
    const rel = relative(resolve(root), full);
    return !rel.startsWith('..') && !isAbsolute(rel);
  };
  return !inside(projectDir || cwd) && !inside(tmpdir());
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  let input = '';
  for await (const chunk of process.stdin) input += chunk;
  let payload;
  try {
    payload = JSON.parse(input);
  } catch {
    process.exit(0);
  }
  const command = payload?.tool_input?.command;
  const reason = blockReason(command);
  if (reason) {
    process.stderr.write(`Blocked by guard-shell: ${reason}\n`);
    process.exit(2);
  }
  const cwd = payload?.cwd || process.cwd();
  const stripped = typeof command === 'string' ? stripQuoted(command) : '';
  const needsBranch = /\bgit\b/.test(stripped);
  const decision = permissionFor(command, {
    branch: needsBranch ? currentBranch(cwd, stripped) : '',
    cwd,
    projectDir: process.env.CLAUDE_PROJECT_DIR || cwd,
  });
  if (decision) {
    process.stdout.write(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: decision.decision,
          permissionDecisionReason: `guard-shell: ${decision.reason}`,
        },
      }),
    );
  }
  process.exit(0);
}
