# Copies this repo's config to where Claude Code reads it.
# Assumes the repo lives inside your code root, e.g. C:\dev\claude-config.
# Run: powershell -ExecutionPolicy Bypass -File .\install.ps1

$repo = $PSScriptRoot
$devRoot = Split-Path $repo -Parent
$claudeHome = Join-Path $HOME ".claude"

# Shared rules -> code root (picked up by every project inside it)
Copy-Item "$repo\shared\CLAUDE.md" "$devRoot\CLAUDE.md" -Force

# Agents and skills -> user folder (Claude Code doesn't look for them in parent folders)
New-Item -ItemType Directory -Force "$claudeHome\agents", "$claudeHome\skills" | Out-Null
Copy-Item "$repo\user\agents\*" "$claudeHome\agents\" -Force
Copy-Item "$repo\user\skills\*" "$claudeHome\skills\" -Recurse -Force

Write-Host "Installed:"
Write-Host "  $devRoot\CLAUDE.md"
Write-Host "  $claudeHome\agents\"
Write-Host "  $claudeHome\skills\"
