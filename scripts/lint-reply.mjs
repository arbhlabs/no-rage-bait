#!/usr/bin/env node
// no-rage-bait: lint a draft agent reply for behaviours that predictably anger the person it is for.
// Deterministic, no network, no model. Exit 1 on any BLOCK finding, 0 otherwise.
// Usage: node lint-reply.mjs [--json] [--max-words N] [file]   (reads stdin when no file is given)
import { readFileSync } from 'node:fs';

const PROOF = /\b(tested|verified|ran |run:|exit(ed)? (code )?0|pass(ed|es)?\b|\d+\/\d+|screenshot|screen grab|log:|proof:|checked on|confirmed|played|reproduced|output:|showed|measured|committed( as)? [0-9a-f]{7,}|[0-9a-f]{7,40}\b|\d+(\.\d+)? ?(ms|s|fps|%|mbit\/s|mb\/s|gb|mb|kb))/i;
// Naming what is NOT proven is the honest alternative to proof.
const DISCLOSED = /\b(not (yet )?(tested|verified|confirmed|seen|measured|checked)|haven'?t (yet )?(tested|verified|confirmed|seen|measured|checked|re-checked)|couldn'?t (confirm|verify|test)|unverified|untested|still needs?)\b/i;
const HUMAN_ONLY = /\b(passkey|one-time code|2fa|otp|payment|pay |sign the|legal|physical(ly)?|plug|unplug|only you can|human-only)\b/i;

export const RULES = [
  {
    id: 'apology', level: 'WARN',
    test: l => /\b(sorry|apologi[sz]e|my (bad|mistake)|i was wrong to)\b/i.test(l),
    fix: 'One line owning the miss is enough. State the fix and do it.',
  },
  {
    id: 'unverified-claim', level: 'BLOCK',
    test: l => /\b(should (now )?(work|be (fixed|working|fine|good))|probably (works|fixed)|i think (it'?s|it is) (fixed|working)|ought to work)\b/i.test(l),
    fix: 'Test it and report what you tested, or say plainly that it is unverified.',
  },
  {
    id: 'as-i-said', level: 'WARN',
    test: l => /\b(as i (said|mentioned|explained)|like i said|as (previously|already) (mentioned|stated))\b/i.test(l),
    fix: 'If they missed it, it was not clear. Say it again, plainly, without the reminder.',
  },
  {
    id: 'reinterpret', level: 'WARN',
    test: l => /\b(what you (really|actually) (mean|want)|i think you (meant|mean)|you probably (meant|mean|want))\b/i.test(l),
    fix: 'Do what they asked. Raise a real concern once, plainly, as one question.',
  },
  {
    id: 'ask-to-do', level: 'WARN',
    test: l => /\b(can|could|would) you (please )?(run|paste|send|check|copy|open|restart|install|upload|download|confirm|look|try|click|log ?in|sign ?in)\b|^\s*please (run|paste|send|check|copy|open|restart|install|upload|click|log ?in|sign ?in)\b/i.test(l) && !HUMAN_ONLY.test(l),
    fix: 'Do it yourself if any tool can. Ask only for human-only steps, batched in one list.',
  },
  {
    id: 'click-path', level: 'WARN',
    test: l => /\b(click|tap|go to|open|select|navigate to)\b[^.\n]*?(\s(>|→|->)\s)[^.\n]*?(\s(>|→|->)\s)/i.test(l),
    fix: 'Do the switch-on yourself and say it is on, or give one command.',
  },
];

const NARRATION = /^\s*(let me|i'?ll (now |first )?(start|begin|take a look|look|check)|first,? i('ll| will)|now i('ll| will)|okay,? (so|let me)|great question|sure!? (let me|i'?ll))/i;
const DONE = /\b(done|fixed|ready|all set|works now|working now|is working|shipped|resolved|complete[d]?)\b/i;

export function lint(text, { maxWords = 250 } = {}) {
  const findings = [];
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  let inFence = false;
  const prose = [];
  lines.forEach((line, i) => {
    if (/^\s*```/.test(line)) { inFence = !inFence; return; }
    if (!inFence) prose.push({ n: i + 1, line });
  });
  const add = (rule, n, line, fix) => findings.push({ level: rule.level ?? rule, id: rule.id ?? rule, line: n, text: line.trim().slice(0, 120), fix });

  // Quoted text and inline code are examples or citations, not the agent's own words.
  const unquote = l => l.replace(/`[^`]*`|"[^"\n]*"|\u201c[^\u201d\n]*\u201d/g, ' ');
  for (const { n, line } of prose) {
    const own = unquote(line);
    for (const r of RULES) if (r.test(own)) add(r, n, line, r.fix);
  }

  const firstProse = prose.find(p => p.line.trim());
  if (firstProse && NARRATION.test(firstProse.line)) {
    add({ id: 'opening-narration', level: 'WARN' }, firstProse.n, firstProse.line, 'Lead with the result, not with what you are about to do.');
  }

  const doneHit = prose.find(p => DONE.test(p.line) && !/\bnot (yet )?(done|ready|fixed)\b/i.test(p.line));
  if (doneHit && !PROOF.test(text) && !DISCLOSED.test(text)) {
    add({ id: 'done-without-proof', level: 'BLOCK' }, doneHit.n, doneHit.line, 'Say what you tested, on which device or path, or do not claim it is done.');
  }

  const questions = prose.filter(p => /\?\s*$/.test(p.line.trim()));
  if (questions.length > 1) {
    add({ id: 'many-questions', level: 'WARN' }, questions[1].n, questions[1].line, `Ask one question, on the last line (found ${questions.length}).`);
  }

  const words = prose.map(p => p.line).join(' ').split(/\s+/).filter(Boolean).length;
  if (words > maxWords) {
    add({ id: 'too-long', level: 'WARN' }, 1, `${words} words`, `Cut to the result, what is unproven, and the one decision (limit ${maxWords}).`);
  }
  return findings;
}

function main() {
  const args = process.argv.slice(2);
  const json = args.includes('--json');
  const mwIdx = args.indexOf('--max-words');
  const maxWords = mwIdx >= 0 ? Number(args[mwIdx + 1]) : 250;
  const file = args.find((a, i) => !a.startsWith('--') && (mwIdx < 0 || i !== mwIdx + 1));
  const text = file ? readFileSync(file, 'utf8') : readFileSync(0, 'utf8');
  const findings = lint(text, { maxWords });
  const blocks = findings.filter(f => f.level === 'BLOCK').length;
  if (json) {
    process.stdout.write(JSON.stringify({ ok: blocks === 0, blocks, warnings: findings.length - blocks, findings }, null, 2) + '\n');
  } else if (!findings.length) {
    process.stdout.write('no-rage-bait: clean\n');
  } else {
    for (const f of findings) process.stdout.write(`${f.level.padEnd(5)} ${f.id.padEnd(19)} line ${String(f.line).padEnd(4)} ${f.text}\n      fix: ${f.fix}\n`);
    process.stdout.write(`no-rage-bait: ${blocks} block, ${findings.length - blocks} warn\n`);
  }
  process.exit(blocks ? 1 : 0);
}

if (process.argv[1]?.endsWith('lint-reply.mjs')) main();
