// Check 2 — SCOPE. Identifiers that are CALLED but declared nowhere in the
// file. Catches the class of fault that produced two white screens
// (scheduleRender, forExport).
const fs = require('fs');
const file = process.argv[2] || '../syntax_builder.html';
const html = fs.readFileSync(file, 'utf8');
const { stripNonCode, scriptBody } = require('./srcprep.js');
const src = stripNonCode(scriptBody(html));

// Everything declared anywhere: function decls, var/let/const, params,
// function expressions assigned to names, catch params, labels.
const declared = new Set();
const add = n => { if (n) declared.add(n); };

let r;
r = /\bfunction\s+([A-Za-z_$][\w$]*)/g;
let x; while ((x = r.exec(src))) add(x[1]);
r = /\b(?:var|let|const)\s+([A-Za-z_$][\w$]*)/g;
while ((x = r.exec(src))) add(x[1]);
// Additional names in comma-separated declarations.
r = /\b(?:var|let|const)\s+([^;{}\n]+)/g;
while ((x = r.exec(src))) {
  x[1].split(',').forEach(part => {
    const mm = /^\s*([A-Za-z_$][\w$]*)/.exec(part);
    if (mm) add(mm[1]);
  });
}
// Parameter lists of every function.
r = /\bfunction\s*[A-Za-z_$\w$]*\s*\(([^)]*)\)/g;
while ((x = r.exec(src))) x[1].split(',').forEach(p => {
  const mm = /^\s*([A-Za-z_$][\w$]*)/.exec(p); if (mm) add(mm[1]);
});
// Arrow-function parameter lists.
r = /\(([^()]*)\)\s*=>/g;
while ((x = r.exec(src))) x[1].split(',').forEach(p => {
  const mm = /^\s*([A-Za-z_$][\w$]*)/.exec(p); if (mm) add(mm[1]);
});
r = /\bcatch\s*\(\s*([A-Za-z_$][\w$]*)/g;
while ((x = r.exec(src))) add(x[1]);
// Object-literal keys that hold functions get called as obj.key(), not bare,
// so they need no entry here.

const GLOBALS = new Set([
  'window','document','console','Math','JSON','Object','Array','String','Number','Boolean',
  'Date','RegExp','Error','Function','Promise','Set','Map','WeakMap','parseInt','parseFloat',
  'isNaN','isFinite','setTimeout','clearTimeout','setInterval','clearInterval','alert','confirm',
  'prompt','encodeURIComponent','decodeURIComponent','requestAnimationFrame','cancelAnimationFrame',
  'localStorage','sessionStorage','navigator','location','getComputedStyle','Blob','URL','FileReader',
  'Image','XMLHttpRequest','fetch','CustomEvent','Event','MutationObserver','ResizeObserver',
  'DOMParser','XMLSerializer','ClipboardItem','Intl','Symbol','Proxy','Reflect','structuredClone',
  'btoa','atob','escape','unescape','performance','crypto','TextEncoder','TextDecoder','history',
  'screen','matchMedia','SVGElement','HTMLElement','Node','NodeList','Element','CSS','queueMicrotask'
]);
const KEYWORDS = new Set([
  'if','for','while','switch','catch','return','typeof','instanceof','new','delete','void','in','of',
  'do','else','case','default','break','continue','function','var','let','const','this','super',
  'class','extends','try','finally','throw','yield','await','async','null','true','false','undefined'
]);

// Every bare call site: NAME( not preceded by . or a word character.
const called = new Map();
const lines = src.split('\n');
lines.forEach((line, idx) => {
  const rr = /(^|[^\w$.])([A-Za-z_$][\w$]*)\s*\(/g;
  let mm;
  while ((mm = rr.exec(line))) {
    const name = mm[2];
    if (KEYWORDS.has(name) || GLOBALS.has(name)) continue;
    if (!called.has(name)) called.set(name, idx + 1);
  }
});

const missing = [];
for (const [name, line] of called) if (!declared.has(name)) missing.push(name + ' (first call ~line ' + line + ')');

if (missing.length) {
  console.log('SCOPE: ' + missing.length + ' undeclared identifier(s) called:');
  missing.forEach(x => console.log('  FAIL  ' + x));
  process.exit(1);
}
console.log('SCOPE: all ' + called.size + ' called identifiers are declared somewhere');
