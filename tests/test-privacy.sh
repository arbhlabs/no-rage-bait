#!/usr/bin/env bash
# Fail if any tracked file carries an obvious secret or personal detail. Run from the repo root.
set -Eeuo pipefail
patterns='ghp_[A-Za-z0-9]{20,}|github_pat_|sk-[A-Za-z0-9]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY|AKIA[0-9A-Z]{16}|\b192\.168\.[0-9]+\.[0-9]+|\b10\.[0-9]+\.[0-9]+\.[0-9]+\b|[A-Z]:\\Users\\|/home/[a-z]+/|/Users/[A-Za-z]+/|[A-Za-z0-9._%+-]+@(gmail|outlook|hotmail|yahoo|icloud)\.com'
files=$(git ls-files 2>/dev/null || find . -type f -not -path './.git/*')
# shellcheck disable=SC2086
if grep -nE "$patterns" $files | grep -vE '^(\./)?tests/test-privacy.sh:'; then
  echo 'privacy: FAIL (see lines above)'; exit 1
fi
echo 'privacy: clean'
