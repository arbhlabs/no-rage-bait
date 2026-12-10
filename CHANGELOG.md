# Changelog

## 1.0.0 (2026-12-10)
- First public release: pre-send checklist (19 rules), signal table, recovery loop, `TRIGGERS.md` template.
- `scripts/lint-reply.mjs`: deterministic lint for draft replies (10 checks, quoted text and code skipped, BLOCK exits 1), with tests.
- `hooks/claude-code-stop.mjs`: optional Stop hook that lints every final reply and hands BLOCKs back once; never loops.
- Proof includes commit hashes, measured numbers and honest "not tested yet" lines; 0 false BLOCKs on 60 real session replies.
- Installers for macOS/Linux and Windows; CI runs the lint tests, a privacy scan and ShellCheck.
