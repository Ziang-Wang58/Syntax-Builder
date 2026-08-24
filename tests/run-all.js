// Run every gate that must pass before a build is handed over.
//
//     node run-all.js                    (checks ../index.html)
//     node run-all.js path/to/file.html
//
// Written in Node rather than as a shell script so it runs the same on Windows,
// macOS and Linux — Node is already required by the checks themselves.
const { execFileSync } = require('child_process');
const path = require('path');

const target = process.argv[2] || path.join(__dirname, '..', 'index.html');
const gates = [
  ['check_syntax.js',    '语法'],
  ['check_refs.js',      '作用域'],
  ['check_order.js',     '时序'],
  ['check_i18n.js',      'i18n'],
  ['check_integrity.js', '完整性'],
  ['check_loadorder.js', '加载顺序'],
  ['regress.js',         '回归'],
  ['corpus.js',          '语料'],
  ['check_wiring.js',    '接线'],
  ['check_examples.js',  '例句树'],
  ['check_richtext.js',  '富文本链'],
  ['check_domainshade.js','域底纹'],
  ['check_corpus_trees.js','树库基线']
];

let failed = 0;
for (const [script, label] of gates) {
  let out = '', ok = true;
  try {
    out = execFileSync(process.execPath, [path.join(__dirname, script), target],
                       { encoding: 'utf8' });
  } catch (e) {
    ok = false;
    out = (e.stdout || '') + (e.stderr || '');
  }
  const lines = out.trim().split('\n').filter(Boolean);
  console.log((ok ? '  通过  ' : '  失败  ') + label.padEnd(6) + '  ' +
              (lines[lines.length - 1] || '(no output)'));
  if (!ok) {
    failed++;
    // Show the detail: a failure is the point of running this.
    lines.slice(0, -1).forEach(l => console.log('          ' + l));
  }
}

console.log('');
if (failed) {
  console.log('有 ' + failed + ' 关未通过，不要交付这一版。');
  process.exit(1);
}
console.log('十三关全部通过，可以交付。');
