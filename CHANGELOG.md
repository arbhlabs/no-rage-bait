# Changelog

## 1.0.0 (2026-12-10)
- First public release: pre-send checklist (19 rules), signal table, recovery loop, `TRIGGERS.md` template.
- `scripts/lint-reply.mjs`: deterministic lint for draft replies (10 checks, quoted text and code skipped, BLOCK exits 1), with tests.
- Installers for macOS/Linux and Windows; CI runs the lint tests, a privacy scan and ShellCheck.
