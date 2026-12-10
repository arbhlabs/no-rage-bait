#!/usr/bin/env bash
# Install or update the no-rage-bait skill, its lint and the triggers template.
# Usage: curl -fsSL https://raw.githubusercontent.com/arbhlabs/no-rage-bait/main/install.sh | bash
set -Eeuo pipefail

BASE_URL='https://raw.githubusercontent.com/arbhlabs/no-rage-bait/main'
DEST="${1:-$HOME/.claude/skills/no-rage-bait}"
TMP=$(mktemp -d)
trap 'rm -rf -- "$TMP"' EXIT

curl -fsSL "$BASE_URL/skills/no-rage-bait/SKILL.md" -o "$TMP/SKILL.md"
curl -fsSL "$BASE_URL/scripts/lint-reply.mjs" -o "$TMP/lint-reply.mjs"
curl -fsSL "$BASE_URL/templates/TRIGGERS.md" -o "$TMP/TRIGGERS.md"
curl -fsSL "$BASE_URL/hooks/claude-code-stop.mjs" -o "$TMP/claude-code-stop.mjs"

mkdir -p -- "$DEST/scripts" "$DEST/hooks"
install -m 0644 "$TMP/SKILL.md" "$DEST/SKILL.md"
install -m 0755 "$TMP/lint-reply.mjs" "$DEST/scripts/lint-reply.mjs"
install -m 0755 "$TMP/claude-code-stop.mjs" "$DEST/hooks/claude-code-stop.mjs"
# Never overwrite the user's own triggers.
[ -f "$DEST/TRIGGERS.md" ] || install -m 0644 "$TMP/TRIGGERS.md" "$DEST/TRIGGERS.md"

printf 'no-rage-bait installed/updated at %s\n' "$DEST"
printf 'lint: node %s/scripts/lint-reply.mjs draft.md\n' "$DEST"
printf 'optional auto-check: add the Stop hook from the README (hooks/claude-code-stop.mjs)\n'
