// Check 5 — INTEGRITY. Cheap structural sanity on what gets delivered. Added
// after an edit script prepended a block to the very top of the document: the
// other four checks all passed, and only an asymmetric i18n key gave it away.
//
// v276 split the single file into index.html + css/app.css + 55 files under
// src/. The fault this gate was built for did not go away with the split — a
// script that writes to the wrong offset can still land a block above the
// doctype — so the questions are the same, asked of the folder: is index.html
// still a document, is every file it names actually there, and does the whole
// thing still weigh what a whole program weighs.
const fs = require('fs');
const path = require('path');
const { loadSource, scriptSources } = require('./srcprep.js');
const file = process.argv[2] || '../index.html';
const s = fs.readFileSync(file, 'utf8');
const dir = path.dirname(path.resolve(file));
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

// THE PIECES. index.html is a manifest now, so the ways it can be wrong are:
// a file it names but which is not there, a file loaded twice, or a stray
// inline block that no gate and no reader would ever think to look in.
const srcs = scriptSources(file);
want('index.html names the program files', srcs.length >= 50, srcs.length + ' files');
const missing = srcs.filter(f => !fs.existsSync(path.join(dir, f)));
want('every file named actually exists', missing.length === 0, missing.join(', ') || 'all present');
const dupes = srcs.filter((f, i) => srcs.indexOf(f) !== i);
want('no file loaded twice', dupes.length === 0, dupes.join(', ') || 'none');
want('the stylesheet is there', fs.existsSync(path.join(dir, 'css', 'app.css')));
// The other direction, and the quieter one. A file that exists under src/ but
// is not named in index.html loads nowhere, and every gate here would go on
// passing: loadSource() assembles what index.html names, so an unwired file is
// invisible to all of them at once. That is the same shape as a token defined
// by every skin and read by nobody.
{
  const onDisk = [];
  const walk = (rel) => fs.readdirSync(path.join(dir, rel), { withFileTypes: true }).forEach(e => {
    if (e.isDirectory()) walk(rel + '/' + e.name);
    else if (e.name.endsWith('.js')) onDisk.push(rel + '/' + e.name);
  });
  try { walk('src'); } catch (e) { /* no src/ dir: single-file copy */ }
  const unwired = onDisk.filter(f => srcs.indexOf(f) === -1);
  want('no file under src/ left out of index.html',
       unwired.length === 0, unwired.join(', ') || onDisk.length + ' files, all wired');
}
want('no inline script block in the page',
     (s.match(/<script\b(?![^>]*\bsrc=)/gi) || []).length === 0);

const src = loadSource(file);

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
  src.split('\n').forEach((line, i) => {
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
     (src.match(NOTE) || []).length >= 1,
     (src.match(NOTE) || []).length + ' notes');
const size = Buffer.byteLength(src, 'utf8');
want('assembled size within a plausible band', size > 400000 && size < 2000000, size + ' bytes');
console.log(bad ? '\nINTEGRITY: ' + bad + ' problem(s)' : '\nINTEGRITY: file structure intact');
process.exit(bad ? 1 : 0);
