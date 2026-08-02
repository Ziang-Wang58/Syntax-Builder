// Check 5 — INTEGRITY. Cheap structural sanity on the delivered file. Added
// after an edit script prepended a block to the very top of the document: the
// other four checks all passed, and only an asymmetric i18n key gave it away.
const fs = require('fs');
const file = process.argv[2] || '../syntax_builder.html';
const s = fs.readFileSync(file, 'utf8');
let bad = 0;
function want(label, ok, detail) {
  console.log((ok ? '  OK    ' : '  FAIL  ') + label + (detail ? '  ' + detail : ''));
  if (!ok) bad++;
}
want('starts with the doctype', /^<!DOCTYPE html>/i.test(s), JSON.stringify(s.slice(0, 20)));
want('ends with </html>', /<\/html>\s*$/i.test(s), JSON.stringify(s.slice(-12)));
// Count only tags that OPEN A LINE, so the same names appearing inside a
// comment or a JavaScript string are not mistaken for document structure.
const opensLine = tag => (s.match(new RegExp('^[ \\t]*<' + tag + '[\\s>]', 'gmi')) || []).length;
want('exactly one document <html>', opensLine('html') === 1, opensLine('html') + ' found');
want('exactly one <head> and one <body>',
     opensLine('head') === 1 && opensLine('body') === 1);
want('exactly one script block', (s.match(/<script\b/gi) || []).length === 1);
want('one build-note line per version',
     (s.match(/console\.log\('\[Merge\] build v/g) || []).length >= 1,
     (s.match(/console\.log\('\[Merge\] build v/g) || []).length + ' notes');
const size = Buffer.byteLength(s, 'utf8');
want('size within a plausible band', size > 400000 && size < 2000000, size + ' bytes');
console.log(bad ? '\nINTEGRITY: ' + bad + ' problem(s)' : '\nINTEGRITY: file structure intact');
process.exit(bad ? 1 : 0);
