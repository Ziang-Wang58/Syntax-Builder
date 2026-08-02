// Check 3 — ORDER. Function declarations sitting inside a BARE block { ... }
// are block-scoped in strict mode and hoist unreliably; calling them from
// outside that block is the fault that crashed syncBindingAccordion.
const fs = require('fs');
const { stripNonCode, scriptBody } = require('./srcprep.js');
const file = process.argv[2] || '../syntax_builder.html';
const src = stripNonCode(scriptBody(fs.readFileSync(file, 'utf8')));

// Walk the brace structure, recording for every `function NAME` the chain of
// enclosing blocks and whether the innermost one is a BARE block (a `{` that
// is not the body of a function, if/else, for, while, switch, try/catch, or an
// object literal).
const chars = src.split('');
const stack = [];          // { bare, start, end }
const decls = [];          // { name, bareBlock }
let depthOfBare = 0;

function openerKind(idx) {
  // Look back from '{' for the construct that introduces it.
  let j = idx - 1;
  while (j >= 0 && /\s/.test(chars[j])) j--;
  if (j < 0) return 'bare';
  const c = chars[j];
  if (c === ')') return 'paren';                   // function/if/for/while/catch/switch
  if (c === '=' || c === '(' || c === ',' || c === ':' || c === '[') return 'object';
  const before = src.slice(Math.max(0, j - 12), j + 1);
  if (/\b(else|do|try|finally)$/.test(before)) return 'paren';
  if (/\breturn$/.test(before)) return 'object';
  if (c === ';' || c === '{' || c === '}') return 'bare';
  return 'other';
}

for (let i = 0; i < chars.length; i++) {
  const c = chars[i];
  if (c === '{') {
    const kind = openerKind(i);
    const bare = (kind === 'bare');
    stack.push({ bare });
    if (bare) depthOfBare++;
  } else if (c === '}') {
    const f = stack.pop();
    if (f && f.bare) depthOfBare--;
  } else if (c === 'f' && /^function\s+([A-Za-z_$][\w$]*)/.test(src.slice(i))) {
    const name = /^function\s+([A-Za-z_$][\w$]*)/.exec(src.slice(i))[1];
    decls.push({ name, insideBare: depthOfBare > 0, at: i });
  }
}

const risky = decls.filter(d => d.insideBare);
if (!risky.length) {
  console.log('ORDER: no function declarations inside bare blocks (' + decls.length + ' declarations examined)');
} else {
  console.log('ORDER: ' + risky.length + ' function declaration(s) inside a bare block:');
  risky.forEach(d => {
    const line = src.slice(0, d.at).split('\n').length;
    console.log('  WARN  ' + d.name + ' (~line ' + line + ' of script body)');
  });
}
