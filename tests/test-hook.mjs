// Tests for hooks/claude-code-stop.mjs. Run: node tests/test-hook.mjs
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { lastReply } from '../hooks/claude-code-stop.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const hook = join(here, '..', 'hooks', 'claude-code-stop.mjs');
const dir = mkdtempSync(join(tmpdir(), 'nrb-'));
let passed = 0, failed = 0;
const check = (n, c, d = '') => { if (c) passed++; else { failed++; console.error(`FAIL ${n} ${d}`); } };
const msg = (id, content) => JSON.stringify({ type: 'assistant', message: { id, role: 'assistant', content } });
const user = t => JSON.stringify({ type: 'user', message: { role: 'user', content: t } });

function transcript(name, lines) { const p = join(dir, name); writeFileSync(p, lines.join('\n') + '\n'); return p; }
function run(input) { return execFileSync(process.execPath, [hook], { input: JSON.stringify(input), encoding: 'utf8' }); }

const bad = transcript('bad.jsonl', [
  user('fix the export'),
  msg('m1', [{ type: 'text', text: 'Let me look.' }, { type: 'tool_use', id: 't', name: 'Bash', input: {} }]),
  msg('m2', [{ type: 'text', text: 'Fixed the export, it should work now.' }]),
]);
const good = transcript('good.jsonl', [
  user('fix the export'),
  msg('m1', [{ type: 'text', text: 'Fixed: exports keep the last row. Tested on the sample, 48/48 pass.' }]),
]);
const split = transcript('split.jsonl', [
  msg('m3', [{ type: 'text', text: 'Fixed the export.' }]),
  msg('m3', [{ type: 'tool_use', id: 'x', name: 'Bash', input: {} }]),
  msg('m3', [{ type: 'text', text: 'Tested: 48/48 pass.' }]),
]);

check('lastReply picks the final message', lastReply(`${msg('a', [{ type: 'text', text: 'one' }])}\n${msg('b', [{ type: 'text', text: 'two' }])}`) === 'two');
check('lastReply joins a split message', /Fixed[\s\S]*Tested/.test(lastReply(`${msg('m3', [{ type: 'text', text: 'Fixed.' }])}\n${msg('m3', [{ type: 'text', text: 'Tested.' }])}`)));
const out = run({ transcript_path: bad, stop_hook_active: false });
check('blocks an unproven done', JSON.parse(out).decision === 'block', out);
check('reason names the check', /unverified-claim/.test(out), out);
check('passes a proven reply', run({ transcript_path: good }) === '');
check('passes a split reply with proof', run({ transcript_path: split }) === '');
check('never loops (stop_hook_active)', run({ transcript_path: bad, stop_hook_active: true }) === '');
check('missing transcript passes', run({ transcript_path: join(dir, 'nope.jsonl') }) === '');
check('bad input passes', execFileSync(process.execPath, [hook], { input: 'not json', encoding: 'utf8' }) === '');

console.log(`hook tests: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
