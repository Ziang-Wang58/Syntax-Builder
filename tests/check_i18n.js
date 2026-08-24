// Check 4 — I18N. Every key passed to t() must exist in both languages, and
// the two dictionaries must define the same set of keys. This is the check
// that would have caught tree.omitBar being shown raw in the menu.
const fs = require('fs');
const file = process.argv[2] || '../index.html';
const html = require('./srcprep.js').loadSource(file);
const body = /<script\b[^>]*>([\s\S]*?)<\/script>/i.exec(html)[1];

const { stripCommentsOnly, objectRange } = require('./srcprep.js');
const clean = stripCommentsOnly(body);

// Keys may share a line, so anchor on the preceding { or , rather than on the
// line start.
function keysOf(block) {
  const keys = new Set();
  const re = /[{,]\s*'([A-Za-z0-9_.\-]+)'\s*:/g;
  let m;
  while ((m = re.exec(block))) keys.add(m[1]);
  return keys;
}

const en = keysOf(objectRange(clean, '    en: {'));
const zh = keysOf(objectRange(clean, '    zh: {'));

// LANGUAGES BEING FILLED IN ARE HELD TO A DIFFERENT RULE. English and Chinese
// are complete and must stay symmetric with each other; Spanish and Japanese
// are being translated a batch at a time, and t() falls back to English for a
// key it has not reached yet, so a partial dictionary is usable rather than
// broken. What must hold for them is that every key they DO define exists in
// English — a key defined only in Spanish is a typo, not work in progress.
const PARTIAL = ['es', 'ja'];
const partials = {};
PARTIAL.forEach(function (code) {
  // Absent is fine: a language that has not been started yet is not a fault.
  let block = null;
  try { block = objectRange(clean, '    ' + code + ': {'); } catch (e) { block = null; }
  if (block) partials[code] = keysOf(block);
});

// Keys requested at runtime. A key built by concatenation — t('hint.empty.' +
// side) — is recorded as a PREFIX and checked differently: at least one
// defined key must extend it.
const used = new Set(), prefixes = new Set();
let m;
const re = /\bt\(\s*'([A-Za-z0-9_.\-]+)'(\s*\+)?/g;
while ((m = re.exec(clean))) {
  if (m[2]) prefixes.add(m[1]); else used.add(m[1]);
}

let bad = 0;
function report(title, list) {
  if (!list.length) return;
  bad += list.length;
  console.log('  FAIL  ' + title + ':');
  list.forEach(k => console.log('          ' + k));
}
report('keys used but undefined in EN', [...used].filter(k => !en.has(k)));
report('keys used but undefined in ZH', [...used].filter(k => !zh.has(k)));
report('defined in EN only', [...en].filter(k => !zh.has(k)));
report('defined in ZH only', [...zh].filter(k => !en.has(k)));
Object.keys(partials).forEach(function (code) {
  report('defined in ' + code.toUpperCase() + ' but not in EN',
    [...partials[code]].filter(k => !en.has(k)));
});

// SPANISH AND JAPANESE ARE COMPLETE AS OF v263e, so they are held to the same
// symmetry as the other two from here on. Kept in PARTIAL rather than moved
// because the distinction is what allows the next language to be filled in a
// batch at a time — what changes is that these two no longer have anything
// missing, and a key dropped from either is now a regression rather than work
// not yet done.
Object.keys(partials).forEach(function (code) {
  report('missing from ' + code.toUpperCase(),
    [...en].filter(k => !partials[code].has(k)));
});
report('dynamic key prefixes matching nothing',
       [...prefixes].filter(p => ![...en].some(k => k.startsWith(p))));

// AMERICAN SPELLING IN THE ENGLISH STRINGS. The program had drifted into a
// mixture — colour beside color, labelled beside labeled — which reads as
// carelessness in a tool meant for linguists, and mixed spelling in one
// interface is worse than either convention consistently applied.
//
// Only the VALUES are checked. Key names are internal identifiers and are not
// renamed for spelling: view.traceStyle.grey stays as it is, while the label a
// reader sees says Gray.
{
  const BRITISH = [
    [/\bcolour/i, 'color'], [/\bbehaviour/i, 'behavior'], [/\bcentre\b/i, 'center'],
    [/\bgrey\b/i, 'gray'], [/\banalyse/i, 'analyze'], [/\banalysing/i, 'analyzing'],
    [/\banalysed/i, 'analyzed'], [/\brecognis/i, 'recogniz'], [/\bnormalis/i, 'normaliz'],
    [/\blabelled/i, 'labeled'], [/\bcancelled/i, 'canceled'], [/\bapologis/i, 'apologiz'],
    [/\borganis/i, 'organiz'], [/\bfavour/i, 'favor'], [/\bdefence/i, 'defense'],
    [/\bcatalogue/i, 'catalog'], [/\bmodelled/i, 'modeled'], [/\btravelling/i, 'traveling'],
    [/\bartefact/i, 'artifact'], [/\bprogramme\b/i, 'program']
  ];
  const enBlock = (function () {
    const i = html.indexOf('    en: {');
    const j = html.indexOf('\n    zh: {', i);
    return i < 0 || j < 0 ? '' : html.slice(i, j);
  })();
  const found = [];
  enBlock.split('\n').forEach(line => {
    const value = line.replace(/^\s*'[^']*':\s*/, '');
    BRITISH.forEach(([re, want]) => {
      if (re.test(value)) found.push(line.trim().slice(0, 90) + '   → ' + want);
    });
  });
  report('British spelling in English strings (use American)', found);
}

if (!bad) {
  const partialNote = Object.keys(partials).map(function (c) {
  return c + ' ' + partials[c].size + '/' + en.size;
}).join(', ');
console.log('I18N: ' + en.size + ' keys, complete and symmetric in both languages; ' +
              used.size + ' literal keys requested at runtime, all defined; ' +
              prefixes.size + ' dynamic prefix(es) resolve');
} else {
  console.log('\nI18N: ' + bad + ' problem(s)');
  process.exit(1);
}
