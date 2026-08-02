// Check 4 — I18N. Every key passed to t() must exist in both languages, and
// the two dictionaries must define the same set of keys. This is the check
// that would have caught tree.omitBar being shown raw in the menu.
const fs = require('fs');
const file = process.argv[2] || '../syntax_builder.html';
const html = fs.readFileSync(file, 'utf8');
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
report('dynamic key prefixes matching nothing',
       [...prefixes].filter(p => ![...en].some(k => k.startsWith(p))));

if (!bad) {
  console.log('I18N: ' + en.size + ' keys, complete and symmetric in both languages; ' +
              used.size + ' literal keys requested at runtime, all defined; ' +
              prefixes.size + ' dynamic prefix(es) resolve');
} else {
  console.log('\nI18N: ' + bad + ' problem(s)');
  process.exit(1);
}
