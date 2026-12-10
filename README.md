# No Rage Bait

**A pre-send checklist and lint for AI agents, so they stop making the people they work for angry.**

Not about provocative posts online. "Rage bait" here means an agent behaviour that predictably
infuriates its owner: asking for a login it already has, saying "done" when it isn't, handing over a
five-step click path, making them repeat a request, or burying the result under narration.

Every rule in this skill came from a real moment that made someone angry, while running a small
company's work through AI coding agents every day. Built by [ARBH Labs](https://arbhlabs.com).
Companion to [Consequences](https://github.com/arbhlabs/consequences), the ship gate for AI agents.

## Why it exists

Most agent frustration is not a capability problem. The agent could have checked the connected tool,
tested on the real device, or run the command itself. It just didn't think about the person reading
the reply. These are send-time mistakes, so the skill runs **before the reply is sent**, not after
the person is already angry.

## How it works

```mermaid
flowchart LR
  A[Draft reply] --> B[Pre-send checklist]
  B --> C[lint-reply.mjs]
  C -->|BLOCK| D[Fix the reply or the work]
  D --> B
  C -->|clean| E[Send]
  E -->|they get angry anyway| F[Own it in one line]
  F --> G[Fix it this turn]
  G --> H[Add one line to TRIGGERS.md]
  H --> B
```

1. **The one test.** Does this reply make them do, repeat, re-check or decode anything the agent could have handled?
2. **A signal table** that maps frustration ("I already told you", "just do it", "where?") to the miss behind it and what to do now.
3. **19 pre-send rules** in five groups: asking, claiming done, handing over, scope, and tone.
4. **A recovery loop.** Own it in one line, fix it in the same turn, and record the trigger in your own `TRIGGERS.md` so it never happens twice.
5. **A lint.** A deterministic script that checks the draft for the patterns that most often cause anger.
6. **An optional Claude Code hook** that runs the lint on every final reply, automatically.

Full text: [`skills/no-rage-bait/SKILL.md`](skills/no-rage-bait/SKILL.md). Real before/after replies: [`examples/before-after.md`](examples/before-after.md).

## The lint

```bash
node scripts/lint-reply.mjs draft.md
```

```text
WARN  apology             line 1    Sorry about that! Fixed the config, it should work now.
      fix: One line owning the miss is enough. State the fix and do it.
BLOCK unverified-claim    line 1    Sorry about that! Fixed the config, it should work now.
      fix: Test it and report what you tested, or say plainly that it is unverified.
BLOCK done-without-proof  line 1    Sorry about that! Fixed the config, it should work now.
      fix: Say what you tested, on which device or path, or do not claim it is done.
no-rage-bait: 2 block, 1 warn
```

| Check | Level | Catches |
|---|---|---|
| `done-without-proof` | BLOCK | "done", "fixed" or "ready" with no tested / verified / pass line anywhere |
| `unverified-claim` | BLOCK | "should work now", "probably fixed" |
| `apology` | WARN | "sorry", "my mistake", "I apologise" |
| `ask-to-do` | WARN | "can you run / paste / check / restart…", unless it is a human-only step (payment, passkey, one-time code, physical) |
| `click-path` | WARN | "Go to Settings > Advanced > Sync…" |
| `as-i-said` | WARN | "as I said", "as mentioned" |
| `reinterpret` | WARN | "what you really mean", "you probably want" |
| `opening-narration` | WARN | Replies that open with "Let me…" or "First, I'll…" |
| `many-questions` | WARN | More than one question |
| `too-long` | WARN | Over 250 words of prose (`--max-words N`) |

Code blocks, inline code and quoted text are skipped. `--json` gives machine-readable output. Exit code 1 on any BLOCK, so it can
run in a hook or a CI step on agent transcripts.

Proof means a tested / verified / pass line, a commit hash, a measured number, or an honest
"not tested yet". Checked against the final replies of 60 real agent sessions: 0 false BLOCKs.

## Run it on every reply (Claude Code)

The optional Stop hook lints the agent's final reply before the turn ends. On a BLOCK it hands the
findings back to the agent once, so it fixes the claim or the work. Warnings never block, and it can
never loop. Add to `~/.claude/settings.json`:

```json
{
  "hooks": {
    "Stop": [
      { "hooks": [ { "type": "command", "command": "node ~/.claude/skills/no-rage-bait/hooks/claude-code-stop.mjs" } ] }
    ]
  }
}
```

**What it cannot do.** It reads words, not work. It cannot tell whether your proof line is true (one "tested" anywhere in the reply clears the done check),
whether a step really was human-only, or whether the agent tested the device the person actually uses.
Passing the lint is the floor. The checklist is the bar.

## Install

**macOS / Linux**

```bash
curl -fsSL https://raw.githubusercontent.com/arbhlabs/no-rage-bait/main/install.sh | bash
```

**Windows (PowerShell)**

```powershell
irm https://raw.githubusercontent.com/arbhlabs/no-rage-bait/main/install.ps1 | iex
```

Both install to `~/.claude/skills/no-rage-bait` (pass another folder as the first argument). Updates
never overwrite your own `TRIGGERS.md`. The lint needs Node 18 or newer.

For Codex, Cursor or other agents, copy `skills/no-rage-bait/SKILL.md` wherever that agent reads its
instructions (for example, reference it from `AGENTS.md`).

## Make it yours

The skill stays generic. Your own triggers go in `TRIGGERS.md`, one numbered line each: the date, what
they said, what the agent did, and the rule. The agent reads it before replying in a frustrated
thread. After a month it is the most accurate description of how you like to work that you will ever have.

To add consequences for agents that keep repeating a trigger, pair this skill with the
[strike ladder](https://github.com/arbhlabs/consequences/tree/main/addons/strike-ladder) from Consequences.

## Tests

```bash
node tests/test-lint.mjs     # lint regression tests
node tests/test-hook.mjs     # Stop hook tests
bash tests/test-privacy.sh   # no secrets or personal paths in the repo
```

## License

MIT
