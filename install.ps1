# Copies this repo's config to where Claude Code reads it. Safe to re-run after every pull.
# Assumes the repo lives inside your code root, e.g. C:\dev\claude-config. Needs Node.js on PATH.
# Run: powershell -ExecutionPolicy Bypass -File .\install.ps1

$repo = $PSScriptRoot
$devRoot = Split-Path $repo -Parent
$claudeHome = Join-Path $HOME ".claude"

# Shared rules -> code root (picked up by every project inside it)
Copy-Item "$repo\shared\CLAUDE.md" "$devRoot\CLAUDE.md" -Force

# Agents, skills and hook scripts -> user folder (Claude Code doesn't look for them in parent folders)
New-Item -ItemType Directory -Force "$claudeHome\agents", "$claudeHome\skills", "$claudeHome\hooks" | Out-Null
Copy-Item "$repo\user\agents\*" "$claudeHome\agents\" -Force
Copy-Item "$repo\user\skills\*" "$claudeHome\skills\" -Recurse -Force
Copy-Item "$repo\user\hooks\*" "$claudeHome\hooks\" -Exclude "*.test.*" -Force

# Permissions and hooks -> merged into ~/.claude/settings.json (other keys there are kept)
node "$repo\scripts\install-settings.mjs" "$claudeHome"
if ($LASTEXITCODE -ne 0) { throw "Merging settings.json failed" }

Write-Host "Installed:"
Write-Host "  $devRoot\CLAUDE.md"
Write-Host "  $claudeHome\agents\, skills\, hooks\"
Write-Host "  $claudeHome\settings.json (permissions + hooks merged)"
