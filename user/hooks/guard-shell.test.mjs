// Run: node --test user/hooks/
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blockReason, permissionFor } from './guard-shell.mjs';

const blocks = (cmd) => assert.ok(blockReason(cmd), `should block: ${cmd}`);
const allows = (cmd) => assert.equal(blockReason(cmd), null, `should allow: ${cmd}`);

test('git state changes: hidden output or chained is blocked', () => {
  blocks('git push 2>&1 | tail -5');
  blocks('git commit -q -m "x"');
  blocks('git push --quiet');
  blocks('git push > out.txt');
  blocks('git push 2>$null');
  blocks('git push | Out-Null');
  blocks('npm run check && git commit -m "x"');
  blocks('git commit -m "x"; git push');
  blocks('git -C ../repo rebase main | head');
  blocks('git tag v1.0 && git push --tags');
  allows('git commit -m "fix: a; b && c | d"');
  allows('git push -u origin task/enforcement');
  allows('git push 2>&1');
  allows('git tag -l | grep v1');
  allows('git log --oneline | head -5');
  allows(`git commit -m "$(cat <<'EOF'\nTitle; with semicolon\n\nBody | pipe\nEOF\n)"`);
  allows("git commit -m @'\nTitle; don't chain\n'@");
});

test('chained deletions are blocked', () => {
  blocks('rm -rf dist && npm run build');
  blocks('git rm old.ts; git status');
  blocks('Remove-Item tmp -Recurse; ls');
  blocks('find . -name "*.tmp" | xargs rm');
  allows('rm -rf dist');
  allows('git rm old.ts');
  allows('npm run clean && npm run build');
});

test('git add -A / . is blocked', () => {
  blocks('git add -A');
  blocks('git add .');
  blocks('git add --all');
  allows('git add src/a.ts docs/b.md');
  allows('git add ./src/a.ts');
});

test('installs outside the project are blocked', () => {
  blocks('winget install Gitleaks.Gitleaks');
  blocks('choco install jq');
  blocks('npm install -g knip');
  blocks('npm i --global typescript');
  blocks('pip install requests');
  blocks('python -m pip install requests');
  allows('npm install -D knip');
  allows('npm ci');
  allows('.venv/bin/pip install requests');
  allows('.venv\\Scripts\\pip install requests');
  allows('winget list');
});

const ctx = { branch: 'task/x', cwd: '/repo', projectDir: '/repo' };
const decision = (cmd, over = {}) => permissionFor(cmd, { ...ctx, ...over })?.decision ?? 'allow';

test('branch-aware permissions', () => {
  assert.equal(decision('git commit -m "x"'), 'allow');
  assert.equal(decision('git commit -m "x"', { branch: 'main' }), 'ask');
  assert.equal(decision('git push -u origin task/x'), 'allow');
  assert.equal(decision('git push'), 'allow');
  assert.equal(decision('git push origin main'), 'ask');
  assert.equal(decision('git push', { branch: 'main' }), 'ask');
  assert.equal(decision('git push --force-with-lease'), 'allow');
  assert.equal(decision('git push --force-with-lease origin task/x'), 'allow');
  assert.equal(decision('git push --force-with-lease origin task/other'), 'ask');
  assert.equal(decision('git push --force'), 'ask');
  assert.equal(decision('git push -f origin task/x'), 'ask');
  assert.equal(decision('git push --force origin main'), 'deny');
  assert.equal(decision('git push origin +main'), 'deny');
  assert.equal(decision('git rebase origin/main', { branch: 'main' }), 'deny');
  assert.equal(decision('git rebase origin/main'), 'allow');
  assert.equal(decision('git commit --amend --no-edit', { branch: 'main' }), 'deny');
  assert.equal(decision('git reset --hard HEAD~1', { branch: 'main' }), 'deny');
  assert.equal(decision('git filter-branch --tree-filter x'), 'deny');
});

test('deleting outside the project asks', () => {
  assert.equal(decision('rm -rf ../other'), 'ask');
  assert.equal(decision('rm -rf /etc/x'), 'ask');
  assert.equal(decision('rm -rf dist'), 'allow');
  assert.equal(decision('rm -rf ./dist/../build'), 'allow');
});
