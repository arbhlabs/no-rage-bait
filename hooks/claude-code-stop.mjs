#!/usr/bin/env node
// Claude Code Stop hook: lint the agent's final reply with no-rage-bait before the turn ends.
// On a BLOCK finding it sends the findings back to the agent once, so it fixes the reply (or the work).
// Warnings never block. A second stop in a row (stop_hook_active) always passes, so it cannot loop.
// Settings: { "hooks": { "Stop": [ { "hooks": [ { "type": "command",
//   "command": "node ~/.claude/skills/no-rage-bait/hooks/claude-code-stop.mjs" } ] } ] } }
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const { lint } = await import(pathToFileURL(join(here, '..', 'scripts', 'lint-reply.mjs')).href);

export function lastReply(jsonl) {
  const entries = jsonl.split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i];
    if (e.type !== 'assistant' || !Array.isArray(e.message?.content)) continue;
    const texts = e.message.content.filter(c => c.type === 'text' && c.text?.trim());
    if (!texts.length) continue;
    // One reply can be split over several entries with the same message id.
    const id = e.message.id;
    const parts = entries.filter(x => x.type === 'assistant' && x.message?.id === id)
      .flatMap(x => x.message.content.filter(c => c.type === 'text').map(c => c.text));
    return parts.join('\n');
  }
  return '';
}

function main() {
  let input = {};
  try { input = JSON.parse(readFileSync(0, 'utf8') || '{}'); } catch { process.exit(0); }
  if (input.stop_hook_active || !input.transcript_path) process.exit(0);
  let reply = '';
  try { reply = lastReply(readFileSync(input.transcript_path, 'utf8')); } catch { process.exit(0); }
  const blocks = lint(reply, { maxWords: Number(process.env.NO_RAGE_BAIT_MAX_WORDS) || 250 }).filter(f => f.level === 'BLOCK');
  if (!blocks.length) process.exit(0);
  const reason = 'no-rage-bait blocked this reply:\n' +
    blocks.map(f => `- ${f.id} (line ${f.line}): ${f.text}\n  fix: ${f.fix}`).join('\n') +
    '\nFix the work or the claim, then send the corrected reply.';
  process.stdout.write(JSON.stringify({ decision: 'block', reason }) + '\n');
}

if (process.argv[1]?.endsWith('claude-code-stop.mjs')) main();
