// Check 1 — SYNTAX. Parse every piece of JavaScript the page loads.
//
// Until v276 that was one inline <script> block. It is now fifty-five files
// named by index.html, and the point of parsing them SEPARATELY rather than
// parsing the reconstruction is the error message: a stray brace used to be
// reported as "unexpected end of input" at line 22000 of one file, and is now
// reported against the file that contains it.
const fs = require('fs');
const path = require('path');
const { scriptSources } = require('./srcprep.js');
const file = process.argv[2] || '../index.html';
const html = fs.readFileSync(file, 'utf8');
const dir = path.dirname(path.resolve(file));

let bad = 0, n = 0;
function parse(label, body) {
  n++;
  try {
    new Function(body);
    console.log('  OK    ' + label + ', ' + body.split('\n').length + ' lines');
  } catch (e) {
    bad++;
    console.log('  FAIL  ' + label + ': ' + e.message);
  }
}

scriptSources(file).forEach(function (rel) {
  parse(rel, fs.readFileSync(path.join(dir, rel), 'utf8'));
});

// Inline blocks too, if any are ever added back to the page.
const re = /<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
let m, i = 0;
while ((m = re.exec(html)) !== null) {
  i++;
  parse('inline script block #' + i + ' (line ' + html.slice(0, m.index).split('\n').length + ')', m[1]);
}

console.log(bad ? '\nSYNTAX: ' + bad + ' file(s) failed' : '\nSYNTAX: all ' + n + ' file(s) parse');
process.exit(bad ? 1 : 0);
