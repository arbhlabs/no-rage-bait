# Install or update the no-rage-bait skill, its lint and the triggers template.
# Usage: irm https://raw.githubusercontent.com/arbhlabs/no-rage-bait/main/install.ps1 | iex
$ErrorActionPreference = 'Stop'
$base = 'https://raw.githubusercontent.com/arbhlabs/no-rage-bait/main'
$dest = if ($args.Count -gt 0) { $args[0] } else { Join-Path $HOME '.claude\skills\no-rage-bait' }
New-Item -ItemType Directory -Force -Path (Join-Path $dest 'scripts'), (Join-Path $dest 'hooks') | Out-Null
Invoke-WebRequest "$base/skills/no-rage-bait/SKILL.md" -OutFile (Join-Path $dest 'SKILL.md') -UseBasicParsing
Invoke-WebRequest "$base/scripts/lint-reply.mjs" -OutFile (Join-Path $dest 'scripts\lint-reply.mjs') -UseBasicParsing
Invoke-WebRequest "$base/hooks/claude-code-stop.mjs" -OutFile (Join-Path $dest 'hooks\claude-code-stop.mjs') -UseBasicParsing
$triggers = Join-Path $dest 'TRIGGERS.md'
if (-not (Test-Path $triggers)) { Invoke-WebRequest "$base/templates/TRIGGERS.md" -OutFile $triggers -UseBasicParsing }  # never overwrite the user's own
Write-Host "no-rage-bait installed/updated at $dest"
Write-Host "lint: node `"$dest\scripts\lint-reply.mjs`" draft.md"
Write-Host "optional auto-check: add the Stop hook from the README (hooks\claude-code-stop.mjs)"
