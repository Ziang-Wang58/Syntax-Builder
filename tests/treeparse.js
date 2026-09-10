// A compact bracket notation for building test trees, deliberately close to
// the bracketing the lecture itself uses. Deep nested function calls were
// producing paren errors that had nothing to do with the syntax being tested.
//
//   node  := SPEC '[' node (';' node)* ']'      internal
//          | SPEC                               leaf
//   SPEC  := label (':' word)? ('{' attrs '}')?
//   attrs := comma-separated: ana | pron | rexpr | PRO | i=<index>
//                             mg=<group> | copy | trace
//
// Example:
//   IP[ DP:the two managers{i=i} ; I'[ I:0 ; VP[ V'[ V:expected ; ... ] ] ] ]
let uid = 0;

function parseTree(text) {
  uid = 0;
  const store = {};
  let pos = 0;

  function ws() { while (pos < text.length && /\s/.test(text[pos])) pos++; }

  function readSpec() {
    let s = '';
    while (pos < text.length && text[pos] !== '[' && text[pos] !== ']' && text[pos] !== ';') s += text[pos++];
    return s.trim();
  }

  function applyAttrs(node, attrText) {
    attrText.split(',').map(x => x.trim()).filter(Boolean).forEach(a => {
      if (a === 'ana') node.nominalType = 'anaphor';
      else if (a === 'pron') node.nominalType = 'pronoun';
      else if (a === 'rexpr') node.nominalType = 'r-expression';
      else if (a === 'PRO') node.nominalType = 'PRO';
      else if (a === 'copy') node.isCopy = true;
      else if (a === 'head') node.isHead = true;   // complex X-zero built by adjunction
      else if (a === 'op') node.scopeBearing = true;   // a scope-bearing operator, as the reader marks it
      else if (a === 'lf') node.lfBorn = true;         // a node built past Spell-Out: the hop into it is covert
      else if (a === 'trace') { node.isTrace = true; node.isLeaf = true; }
      else if (a.startsWith('i=')) node.refIndex = a.slice(2);
      else if (a.startsWith('mg=')) node.movementGroup = a.slice(3);
      else throw new Error('unknown attribute: ' + a);
    });
  }

  function makeNode(spec, parentId) {
    let attrText = '';
    const br = spec.indexOf('{');
    if (br >= 0) {
      const end = spec.indexOf('}', br);
      attrText = spec.slice(br + 1, end);
      spec = spec.slice(0, br) + spec.slice(end + 1);
      spec = spec.trim();
    }
    let label = spec, word = '';
    const colon = spec.indexOf(':');
    if (colon >= 0) { label = spec.slice(0, colon).trim(); word = spec.slice(colon + 1).trim(); }
    if (word === '0') word = '\u2205';           // 0 is a convenient stand-in for the null exponent
    const node = {
      id: 'n' + (++uid), label: label, word: word,
      children: [], parentId: parentId,
      isLeaf: false, isHead: false,
      aboveWords: [], belowWords: [], triangle: false, triangleScale: 1.0
    };
    store[node.id] = node;
    if (attrText) applyAttrs(node, attrText);
    return node;
  }

  function node(parentId) {
    ws();
    const spec = readSpec();
    ws();
    if (text[pos] === '[') {
      pos++;
      const n = makeNode(spec, parentId);
      for (;;) {
        ws();
        if (text[pos] === ']') { pos++; break; }
        const child = node(n.id);
        n.children.push(child.id);
        ws();
        if (text[pos] === ';') { pos++; continue; }
        if (text[pos] === ']') { pos++; break; }
        if (pos >= text.length) {
          var opens = (text.match(/\[/g) || []).length;
          var closes = (text.match(/\]/g) || []).length;
          throw new Error('unterminated bracket: ' + opens + ' [ vs ' + closes +
                          ' ] in ' + JSON.stringify(text.slice(0, 60)));
        }
      }
      return n;
    }
    const n = makeNode(spec, parentId);
    n.isLeaf = true;
    n.isHead = true;              // matches addLeafNode: leaves are heads by default
    return n;
  }

  const root = node(null);
  ws();
  if (pos < text.length) throw new Error('trailing text at ' + pos + ': ' + text.slice(pos, pos + 40));
  return { store: store, rootId: root.id };
}

module.exports = { parseTree };
