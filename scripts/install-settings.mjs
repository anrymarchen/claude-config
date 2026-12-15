/**
 * Merges user/settings.json (permissions and hooks versioned in this repo) into
 * ~/.claude/settings.json without touching anything else there (model, notification hooks...).
 *
 * - permissions.allow / ask / deny: the repo's rules are added; rules already there are kept.
 * - hooks: entries that run a file from ~/.claude/hooks/ that this repo ships are replaced by the
 *   repo's version; every other hook is kept.
 * - The old file is saved as settings.json.bak first.
 * Usage: node scripts/install-settings.mjs [claudeHome]
 */
import { copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const claudeHome = process.argv[2] || join(homedir(), '.claude');
const target = join(claudeHome, 'settings.json');
const home = claudeHome.replace(/\\/g, '/');

const template = JSON.parse(
  readFileSync(join(repo, 'user', 'settings.json'), 'utf8').replaceAll('{{CLAUDE_HOME}}', home),
);
const current = existsSync(target) ? JSON.parse(readFileSync(target, 'utf8')) : {};
const shipped = readdirSync(join(repo, 'user', 'hooks')).filter((f) => !f.includes('.test.'));
const isShipped = (hook) => shipped.some((f) => hook?.command?.includes(`/hooks/${f}`));

const merged = { ...current };
if (template.$schema) merged.$schema = template.$schema;

merged.permissions = { ...current.permissions };
for (const key of ['allow', 'ask', 'deny']) {
  const rules = [...(current.permissions?.[key] ?? [])];
  for (const rule of template.permissions[key]) if (!rules.includes(rule)) rules.push(rule);
  merged.permissions[key] = rules;
}

merged.hooks = { ...current.hooks };
for (const [event, groups] of Object.entries(template.hooks)) {
  const kept = (current.hooks?.[event] ?? [])
    .map((g) => ({ ...g, hooks: (g.hooks ?? []).filter((h) => !isShipped(h)) }))
    .filter((g) => g.hooks.length);
  merged.hooks[event] = [...kept, ...groups];
}

if (existsSync(target)) copyFileSync(target, `${target}.bak`);
writeFileSync(target, JSON.stringify(merged, null, 2) + '\n');
console.log(`Merged permissions and hooks into ${target} (previous copy: settings.json.bak)`);
