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
// Both prefixes count. The program was called Merge and the notes written then
// keep that name; nothing reads the marker, so the old ones were relabelled with
// the rest, but a check that insists on exactly one spelling would break again
// the next time the product is renamed.
const NOTE = /console\.log\('\[(?:Merge|Syntax Builder)\] build v/g;

// An unescaped apostrophe inside a build note breaks the whole script block:
// the note is itself a single-quoted string literal. The syntax gate catches it,
// but only after the fact and with a message about a missing parenthesis a
// hundred lines away. This says which line and which word. Twice in one build
// was twice too many.
{
  const bad = [];
  s.split('\n').forEach((line, i) => {
    if (!/console\.log\('\[(?:Merge|Syntax Builder)\] build v/.test(line)) return;
    const body = line.slice(line.indexOf("('") + 2);
    // every apostrophe not preceded by a backslash, except the closing one
    const hits = [];
    for (let k = 0; k < body.length; k++) {
      if (body[k] === "'" && body[k - 1] !== '\\') hits.push(k);
    }
    if (hits.length > 1) {
      bad.push('line ' + (i + 1) + ': …' + body.slice(Math.max(0, hits[0] - 24), hits[0] + 12) + '…');
    }
  });
  want('no unescaped apostrophe in a build note',
       bad.length === 0, bad.length ? bad[0] : 'clean');
}
want('one build-note line per version',
     (s.match(NOTE) || []).length >= 1,
     (s.match(NOTE) || []).length + ' notes');
const size = Buffer.byteLength(s, 'utf8');
want('size within a plausible band', size > 400000 && size < 2000000, size + ' bytes');
console.log(bad ? '\nINTEGRITY: ' + bad + ' problem(s)' : '\nINTEGRITY: file structure intact');
process.exit(bad ? 1 : 0);
