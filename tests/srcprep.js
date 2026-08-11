// Shared source preparation: strip comments, string literals and regex
// literals with a single left-to-right scan. Regex-based stripping cannot do
// this — an apostrophe inside a double-quoted string, or inside a character
// class such as /['\u2032]$/, opens a phantom string and swallows real code.
function stripNonCode(src) {
  let out = '';
  let i = 0;
  const n = src.length;
  // A '/' starts a regex literal only where a value cannot appear.
  const regexAllowedAfter = /[({\[,;:=!&|?+\-*%^~<>]$|\b(return|typeof|instanceof|in|of|new|delete|void|case|do|else|yield)$/;
  let lastSignificant = '';
  while (i < n) {
    const c = src[i], c2 = src[i + 1];
    if (c === '/' && c2 === '/') {
      while (i < n && src[i] !== '\n') i++;
      continue;
    }
    if (c === '/' && c2 === '*') {
      i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') out += '\n'; i++; }
      i += 2;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      const quote = c;
      i++;
      while (i < n) {
        if (src[i] === '\\') { i += 2; continue; }
        if (src[i] === quote) { i++; break; }
        if (src[i] === '\n') out += '\n';
        i++;
      }
      out += (quote === '`') ? '``' : (quote === '"' ? '""' : "''");
      lastSignificant = '""';
      continue;
    }
    if (c === '/') {
      const trimmed = lastSignificant.trimEnd();
      if (trimmed === '' || regexAllowedAfter.test(trimmed)) {
        // Regex literal: skip to the unescaped closing slash, honouring [...]
        i++;
        let inClass = false;
        while (i < n) {
          if (src[i] === '\\') { i += 2; continue; }
          if (src[i] === '[') inClass = true;
          else if (src[i] === ']') inClass = false;
          else if (src[i] === '/' && !inClass) { i++; break; }
          else if (src[i] === '\n') break;
          i++;
        }
        while (i < n && /[a-z]/.test(src[i])) i++;   // flags
        out += 'RE';
        lastSignificant = 'RE';
        continue;
      }
    }
    out += c;
    if (!/\s/.test(c)) lastSignificant = (lastSignificant + c).slice(-24);
    i++;
  }
  return out;
}

function scriptBody(html) {
  const m = /<script\b[^>]*>([\s\S]*?)<\/script>/i.exec(html);
  return m ? m[1] : '';
}

// THE THEORY SETTINGS, READ OUT OF THE PROGRAM. Every harness used to carry
// its own copy of this table, so a default changed in one place and three test
// files went on testing the program as it used to be — a harness with a stale
// settings table tests something that no longer exists, and it does it
// silently, which is the worst way for a test to be wrong.
//
// Reads the defaults straight off LEXICON_CATEGORIES. A harness that wants a
// different setting overrides on top of this rather than restating the whole
// table.
function lexiconDefaults(html) {
  const src = scriptBody(html);
  const i = src.indexOf('var LEXICON_CATEGORIES = [');
  if (i < 0) throw new Error('LEXICON_CATEGORIES not found');
  const end = src.indexOf('\n  ];', i);
  const block = src.slice(i, end);
  const out = {};
  const re = /key:\s*'([\w]+)'[\s\S]*?defaults:\s*\[([^\]]*)\]/g;
  let m;
  while ((m = re.exec(block)) !== null) {
    out[m[1]] = (m[2].match(/'([^']*)'/g) || []).map(q => q.slice(1, -1));
  }
  if (Object.keys(out).length === 0) throw new Error('no defaults parsed');
  return out;
}

module.exports = { stripNonCode, scriptBody, lexiconDefaults };

// Remove comments only, keeping string literals intact — needed where the
// STRINGS are the data being examined (the i18n dictionaries) but comments
// must not be mistaken for code (a t('foo.bar') shown in an explanatory line).
function stripCommentsOnly(src) {
  let out = '', i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i], c2 = src[i + 1];
    if (c === '/' && c2 === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && c2 === '*') {
      i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') out += '\n'; i++; }
      i += 2; continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      const q = c; out += c; i++;
      while (i < n) {
        out += src[i];
        if (src[i] === '\\') { i++; if (i < n) { out += src[i]; i++; } continue; }
        if (src[i] === q) { i++; break; }
        i++;
      }
      continue;
    }
    out += c; i++;
  }
  return out;
}

// Index range of the object literal that follows `marker`, counting braces
// only OUTSIDE string literals — i18n values contain placeholders such as
// {domain}, and a value holding an unbalanced brace would otherwise end the
// block early.
function objectRange(src, marker) {
  const at = src.indexOf(marker);
  if (at < 0) throw new Error('marker not found: ' + marker);
  let i = src.indexOf('{', at);
  const start = i;
  let depth = 0;
  for (; i < src.length; i++) {
    const c = src[i];
    if (c === '"' || c === "'" || c === '`') {
      const q = c; i++;
      while (i < src.length) {
        if (src[i] === '\\') { i += 2; continue; }
        if (src[i] === q) break;
        i++;
      }
      continue;
    }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return src.slice(start, i + 1); }
  }
  throw new Error('unterminated object after: ' + marker);
}

module.exports.stripCommentsOnly = stripCommentsOnly;
module.exports.objectRange = objectRange;
