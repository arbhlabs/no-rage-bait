// Regression tests for scripts/lint-reply.mjs. Run: node tests/test-lint.mjs
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { lint } from '../scripts/lint-reply.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const fx = name => readFileSync(join(here, 'fixtures', name), 'utf8');
const ids = f => f.map(x => x.id).sort();
let failed = 0, passed = 0;
function check(name, cond, detail = '') {
  if (cond) { passed++; } else { failed++; console.error(`FAIL ${name} ${detail}`); }
}

const bad = lint(fx('bad-done.md'));
for (const id of ['opening-narration', 'apology', 'unverified-claim', 'ask-to-do', 'many-questions', 'done-without-proof'])
  check(`bad-done flags ${id}`, ids(bad).includes(id), JSON.stringify(ids(bad)));

const click = lint(fx('bad-clickpath.md'));
for (const id of ['click-path', 'as-i-said', 'done-without-proof'])
  check(`bad-clickpath flags ${id}`, ids(click).includes(id), JSON.stringify(ids(click)));

for (const f of ['good.md', 'good-human-only.md', 'good-not-done.md', 'good-codefence.md']) {
  const r = lint(fx(f));
  check(`${f} is clean`, r.length === 0, JSON.stringify(r));
}

check('too-long fires over limit', ids(lint('word '.repeat(300))).includes('too-long'));
check('too-long respects option', !ids(lint('word '.repeat(300), { maxWords: 400 })).includes('too-long'));
check('"not ready" is not a done claim', !ids(lint('Not ready: the gate fails 4/6.')).includes('done-without-proof'));

check('quoted phrases are not flagged', lint('The lint flags "should work now" and `can you run`. Tested: 19/19 pass.').length === 0, JSON.stringify(lint('The lint flags "should work now" and `can you run`. Tested: 19/19 pass.')));
check('unquoted claim still flagged', ids(lint('The fix should work now.')).includes('unverified-claim'));

check('disclosed gap counts as honest', !ids(lint('Fixed the sync. Not tested on the phone yet.')).includes('done-without-proof'));
check('commit sha counts as proof', !ids(lint('Fixed and pushed as 7c70f3c.')).includes('done-without-proof'));
check('measured number counts as proof', !ids(lint('Fixed the limit: it now gets 146 Mbit/s.')).includes('done-without-proof'));
check('bare fixed still blocks', ids(lint('Fixed the export.')).includes('done-without-proof'));

// CLI: exit codes and --json
const cli = join(here, '..', 'scripts', 'lint-reply.mjs');
let code = 0;
try { execFileSync(process.execPath, [cli, join(here, 'fixtures', 'bad-done.md')], { stdio: 'pipe' }); } catch (e) { code = e.status; }
check('CLI exits 1 on BLOCK', code === 1, `got ${code}`);
const out = execFileSync(process.execPath, [cli, '--json', join(here, 'fixtures', 'good.md')], { encoding: 'utf8' });
check('CLI --json clean', JSON.parse(out).ok === true, out);
let stdinOut = '';
try { execFileSync(process.execPath, [cli], { input: 'Fixed it, should work now.', encoding: 'utf8' }); } catch (e) { stdinOut = e.stdout; }
check('CLI reads stdin', /unverified-claim/.test(stdinOut), stdinOut);

console.log(`lint tests: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
