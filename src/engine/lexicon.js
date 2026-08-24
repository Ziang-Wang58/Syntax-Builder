  function lexiconCategory(key) {
    for (var i = 0; i < LEXICON_CATEGORIES.length; i++) {
      if (LEXICON_CATEGORIES[i].key === key) return LEXICON_CATEGORIES[i];
    }
    return null;
  }

  // ------------------------------------------------------------------
  // A NOTE ON EVERY `merge.` KEY BELOW, AND WHY NONE OF THEM IS RENAMED.
  //
  // The program used to be called Merge. The name survives in the storage keys
  // and nowhere else that matters, and it stays there. A key is an ADDRESS, not
  // a name: rename one and the value at the old address is not moved, it is
  // abandoned. Renaming all of them would silently reset every switch, discard
  // whatever theory settings the reader had built up, and orphan the autosaved
  // tree — a tidier-looking file bought with other people's work.
  //
  // The saved-file label was a different matter and was changed, because the
  // loader never read it and nothing was addressed by it.
  // ------------------------------------------------------------------
  var SPECIAL_LEXICON_KEY = 'merge.specialLexicon.v1';
  var specialLexicon = {};
  LEXICON_CATEGORIES.forEach(function(c) { specialLexicon[c.key] = c.defaults.slice(); });
  (function loadSpecialLexicon() {
    try {
      var raw = localStorage.getItem(SPECIAL_LEXICON_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      LEXICON_CATEGORIES.forEach(function(c) {
        if (Array.isArray(parsed[c.key])) specialLexicon[c.key] = parsed[c.key].slice();
      });
    } catch (e) {}
  })();
  function saveSpecialLexicon() {
    try { localStorage.setItem(SPECIAL_LEXICON_KEY, JSON.stringify(specialLexicon)); } catch (e) {}
  }
  // Has the user changed this category away from its shipped defaults?
  function lexiconCategoryModified(cfg) {
    var cur = specialLexicon[cfg.key] || [];
    if (cur.length !== cfg.defaults.length) return true;
    var d = cfg.defaults.map(function(x) { return String(x).toLowerCase(); }).sort();
    var c = cur.map(function(x) { return String(x).toLowerCase(); }).sort();
    for (var i = 0; i < d.length; i++) if (d[i] !== c[i]) return true;
    return false;
  }
  function lexiconItemIsDefault(cfg, item) {
    return cfg.defaults.some(function(x) { return String(x).toLowerCase() === String(item).toLowerCase(); });
  }

  // May this node carry a binding annotation (referential index / nominal
  // type)? Governed by the user-editable bindingLabels list above, so a
  // framework that treats some other category as an argument can add it.
  function canCarryBinding(node) {
    if (!node) return false;
    var lab = stripZeroMarks(plainLabelOf(node));
    if (!lab) return false;
    var list = specialLexicon.bindingLabels || [];
    for (var i = 0; i < list.length; i++) {
      if (String(list[i]).toLowerCase() === lab.toLowerCase()) return true;
    }
    return false;
  }

  // Plain (tag-free, index-free) text of a node's label.
  function plainLabelOf(node) {
    if (!node) return '';
    var plain = String(node.label || '').replace(/<[^>]*>/g, '').trim();
    return plain.replace(/[ᵢⱼₖₗₘₙ₀-₉]/g, '').trim();
  }
  // Category "letter" of a label: strips bar-level primes, ° markers and a
  // trailing projection P. "TP"→"T", "T'"→"T", "T°"→"T", "vP"→"v", "AdvP"→"Adv",
  // "PP"→"P", "P"→"P", "CP"→"C", "NP"→"N".
  // THE MARKS THAT SAY "HEAD" OR "BAR LEVEL", in every spelling a reader might
  // type or paste. A zero-level head is written X0, X° or X⁰ depending on the
  // keyboard and on the source it was copied from, and a bar level with a
  // straight or a typographic prime. Handling only some of them made a label
  // look like a category of its own: V⁰ was not read as V, so it had no
  // projection line, and everything that asks what category a node belongs to
  // answered wrongly for it — thirty call sites, of which the m-command probe
  // was merely the one that showed.
  // The pattern is inlined rather than kept in a shared constant: the test
  // harnesses lift functions out by name and cannot pick up a `var` beside
  // them, so a constant here would be a function that works in the program and
  // throws in every test.
  // ZERO MARKS ONLY. A bar mark is NOT stripped here: X0, X° and X⁰ all name
  // the same head, but X′ is a different node from X and stripping the prime
  // would make every bar level look like a head position.
  function stripZeroMarks(str) {
    var s = String(str || '').replace(/[°\u2070]/g, '').trim();
    // A trailing digit zero counts too, but only after letters, so a label
    // genuinely named with a number is left alone.
    return /^[A-Za-z]+0$/.test(s) ? s.slice(0, -1) : s;
  }

  function categoryLetterOf(node) {
    // Bar marks go too, but only here: a bar level belongs to the same CATEGORY
    // as its head, which is a different question from whether it IS a head.
    var s = stripZeroMarks(plainLabelOf(node)).replace(/['\u2032\u2033]+$/, '').trim();
    if (!s) return '';
    if (s.length > 1 && /P$/.test(s)) s = s.slice(0, -1);
    return s;
  }
  function sameCategory(a, b) {
    if (!a || !b) return false;
    // T and I name the same functional category across textbook generations.
    var norm = function(c) { return (c === 'I') ? 'T' : c; };
    return norm(a) === norm(b);
  }
  function plainWordOf(node) {
    if (!node) return '';
    return String(node.word || '').replace(/<[^>]*>/g, '').trim();
  }

  // Is this node the empty category PRO? Like a trace, PRO is not something the
  // user annotates: writing PRO on the node IS the declaration, and a separate
  // nominal-type tick would state the same thing twice. Nor does PRO belong on
  // that dimension at all — anaphor, pronoun and R-expression partition the
  // OVERT nominals, and exactly one applies to a given word, whereas PRO is a
  // designated empty category with no phonological form.
  //
  // The test is case-SENSITIVE. Little pro is a different
  // category carrying the opposite requirement: it occupies a Case position and
  // must therefore BE governed, so it must never be caught here.
  //
  // Either the label or the word may carry it, since PRO is drawn both as a
  // leaf labelled PRO and as a DP leaf whose word is PRO.
  //
  // An index written INTO the label or the word must not defeat recognition.
  // Subscripted material is an index, not part of the symbol, so a <sub>
  // element is removed WHOLE rather than merely unwrapped, and Unicode
  // subscripts and a trailing _i / -i go with it. PRO_arb, the arbitrary-control notation, is
  // therefore recognised as well. This normalisation is deliberately local to
  // PRO recognition: the shared plainLabelOf, whose own subscript set is
  // narrower, is left untouched.
  function bareSymbolOf(text) {
    return String(text || '')
      .replace(/<sub\b[^>]*>[\s\S]*?<\/sub>/gi, '')
      .replace(/<[^>]*>/g, '')
      .replace(/[\u2080-\u209C\u1D62-\u1D6A\u2C7C]/g, '')
      .replace(/[_-][A-Za-z0-9]+$/, '')
      .replace(/\u00A0/g, ' ')
      .trim();
  }
  // The null operator of a that-relative. Like PRO and like a trace, Op is a
  // designated empty category: it is recognised by what it IS rather than by
  // an annotation, so writing Op on the node is the whole declaration. The
  // test is case-sensitive for the same reason PRO's is — these are distinct
  // categories, not spellings of one.
  //
  // What it requires is structural. An operator binds a variable from an
  // A-bar position, so Op must stand in one; and it must have a variable to
  // bind, since an operator binding nothing quantifies over nothing.
  function isNullOperatorNode(node) {
    if (!node) return false;
    return bareSymbolOf(node.label) === 'Op' || bareSymbolOf(node.word) === 'Op';
  }

  function isProNode(node) {
    if (!node) return false;
    if (node.nominalType === 'PRO') return true;   // trees saved by v187
    return bareSymbolOf(node.label) === 'PRO' || bareSymbolOf(node.word) === 'PRO';
  }

  // The maximal projection of a node: walk up while the parent is a projection
  // of the same category (X° → X' → XP); return the highest same-category node.
  function maxProjectionOf(nodeId) {
    var n = nodes[nodeId];
    if (!n) return nodeId;
    var cat = categoryLetterOf(n);
    var cur = nodeId;
    var pid = n.parentId;
    while (pid !== null && pid !== undefined && nodes[pid]) {
      if (!sameCategory(categoryLetterOf(nodes[pid]), cat)) break;
      cur = pid;
      pid = nodes[pid].parentId;
    }
    return cur;
  }

