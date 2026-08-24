  // Bring the many ways of writing the same thing to one form: small caps to
  // capitals, the maths italic v back to v, both prime characters to the
  // apostrophe, a superscript zero or a bare 0 after a category letter to the
  // degree sign the engine strips, and every subscript to _x notation.
  function normaliseBracketSource(src) {
    var out = '';
    var s = String(src == null ? '' : src);
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (SMALLCAPS_INVERSE[ch]) { out += SMALLCAPS_INVERSE[ch]; continue; }
      if (SUBSCRIPT_INVERSE[ch]) {
        // Gather a whole run of subscripts into one _{...} group.
        var run = '';
        while (i < s.length && SUBSCRIPT_INVERSE[s[i]]) { run += SUBSCRIPT_INVERSE[s[i]]; i++; }
        i--;
        out += (run.length > 1 ? ('_{' + run + '}') : ('_' + run));
        continue;
      }
      if (ch === '\u2032') { out += "'"; continue; }        // PRIME
      if (ch === '\u2070') { out += '\u00B0'; continue; }   // SUPERSCRIPT ZERO
      out += ch;
    }
    // Maths italic v (U+1D463), written by the text export for little-v.
    out = out.replace(/\uD835\uDC63/g, 'v');
    // Drop an example number and any grammaticality mark at the very start.
    // Well-formedness is for the engine to decide, not for the input to assert.
    out = out.replace(/^\s*\(\s*\d+\s*\)\s*/, '');
    out = out.replace(/^\s*[a-h][.)]\s*/, '');
    out = out.replace(/^\s*[*?#%]+\s*/, '');
    return out.trim();
  }

  // Does this look like a category label at all? The first word inside a
  // bracket is always read as the label, so when a line is only partly
  // bracketed the first WORD of the sentence lands in that position. A shape
  // test tells the two apart well enough to name the real cause: categories are
  // short, and any longer one ends in P, a prime or a degree sign.
  function labelLooksCategorial(label) {
    var plain = String(label || '').trim();
    if (!plain) return false;
    return /^[A-Za-z]{1,4}(P|['\u2032\u00B0])?$/.test(plain);
  }

  var INDEX_LETTER_RE = /[ijklmnpqrs]/;
  // A word may END in what was a subscript before the formatting was lost —
  // copying from a handout gives PROj rather than PRO_j. Nothing is rewritten
  // on that suspicion; the reader is told and decides. A fixed symbol followed
  // by a single letter can only be an index. Otherwise a capitalised token
  // ending in j qualifies, since no English word does, and one ending in i or k
  // only when that letter is already in use as an explicit index elsewhere,
  // which keeps ordinary words such as Mark and the book out of it.
  function suspectedLostSubscript(token, explicitIndices) {
    var w = String(token || '').trim();
    if (w.length < 2) return null;
    var last = w.charAt(w.length - 1), base = w.slice(0, -1);
    if (!INDEX_LETTER_RE.test(last)) return null;
    if (/^(PRO|pro|t|e|Op)$/.test(base)) return { base: base, letter: last };
    if (!/^[A-Z][A-Za-z]{2,}$/.test(base)) return null;
    if (last === 'j') return { base: base, letter: last };
    return explicitIndices[last] ? { base: base, letter: last } : null;
  }

  // A run of loose text that is nothing but a CATEGORY SYMBOL — T0, T⁰, v⁰,
  // D°, and the same with the hyphen adjunction notation glues on — names a
  // head with no exponent, not an English word. Reading it that way is reading
  // the notation, not guessing the syntax. A DEGREE MARKER is required: without
  // it, ordinary short words such as `to`, `for` and `left` would qualify.
  function asCategorySymbol(text) {
    var t = String(text || '').trim().replace(/^[-\u2010-\u2015]+/, '').trim();
    if (!t || /\s/.test(t)) return null;
    var m = /^([A-Za-z]{1,4})(?:\u00B0|\u2070|0)$/.exec(t);
    if (!m) return null;
    return m[1] + '\u00B0';
  }

  // A label that names a head position: no prime, and not a phrase.
  function labelIsHeadShaped(label) {
    var plain = String(label || '').replace(/[\u00B0]/g, '').trim();
    if (!plain) return false;
    // ? is the absence of a stated category, never a head. Without this an
    // implicit root whose daughters all happened to be heads would be taken
    // for a complex X-zero, and being the root it m-commands everything.
    if (plain === '?') return false;
    if (/['\u2032\u2033]$/.test(plain)) return false;
    if (plain.length > 1 && /P$/.test(plain)) return false;
    if (plain === 'S') return false;                 // a clause, not a head
    return true;
  }

  // Split a trailing index off a label or a word: John_j, DP_i, XP_{j,k}.
  // Returns { text: <without the index>, indices: [] }.
  function splitTrailingIndex(text) {
    var s = String(text == null ? '' : text);
    // Primes may follow the index: t_j″ and t_j′ mark the intermediate landing
    // sites of successive-cyclic movement. They are notation for the reader —
    // this model tells the members of a chain apart by position, not by name —
    // so they are read and dropped.
    var m = /_\{\s*([A-Za-z0-9]+(?:\s*,\s*[A-Za-z0-9]+)*)\s*\}['\u2032\u2033]*\s*$/.exec(s);
    if (!m) m = /_([A-Za-z0-9]+)['\u2032\u2033]*\s*$/.exec(s);
    if (!m) return { text: s.trim(), indices: [] };
    var list = m[1].split(',').map(function(x) { return x.trim(); }).filter(Boolean);
    return { text: s.slice(0, m.index).trim(), indices: list };
  }

  function bracketLabelCategory(label) {
    return categoryLetterOf({ label: String(label || '') });
  }
  function bracketLabelIsPhrase(label) {
    var plain = String(label || '').replace(/[\u00B0]/g, '').trim();
    return plain.length > 1 && /P$/.test(plain) && !/['\u2032\u2033]$/.test(plain);
  }

  // Is this token a trace symbol with an index — t_j, t_j′, t_j″?
  function isTraceToken(tok) {
    var sp = splitTrailingIndex(tok);
    return sp.indices.length > 0 && sp.text === 't';
  }

  // A trace is necessarily a WHOLE constituent: it cannot be part of a larger
  // word. So a run of loose text beginning with one can be cut there without
  // inventing anything, and the bracket has already said both pieces are
  // inside this node. The cut is only made when it yields the
  // specifier-head-complement pattern, which is the case the notation is
  // actually eliding: [CP t_j″ that [TP …]] is [CP Spec C TP] with both the
  // bar level and the specifier's brackets left out.
  function splitLeadingTrace(ph) {
    if (!ph || !ph.placeholder) return null;
    var toks = String(ph.word || '').trim().split(/\s+/);
    if (toks.length < 2 || !isTraceToken(toks[0])) return null;
    return [{ label: '?', word: toks[0], kids: [], pos: ph.pos, placeholder: true },
            { label: '?', word: toks.slice(1).join(' '), kids: [], pos: ph.pos, placeholder: true }];
  }
  // PRO glued to the words after it, as in [IP PRO_j should invite Mary]. Like
  // a trace, PRO is necessarily a WHOLE constituent and cannot be part of a
  // larger word, so cutting it off the front invents nothing. And the leading
  // element of a clause bracket is its SUBJECT, with everything else the rest
  // of the projection — so unlike the trailing cut of v205 this asserts what
  // the structure really is, not a convenient approximation.
  //
  // It is given the label DP rather than left as a ? placeholder. PRO is a
  // nominal on every account, so that is reading the notation rather than
  // guessing, and a ? here would suspend the very check the cut exists to make
  // possible.
  function splitLeadingPro(n) {
    // A bracket holding nothing but text is a TERMINAL, so that is where the
    // run lives, not in a child.
    if (!n || n.kids.length || !n.word || n.implicit) return null;
    var cat = bracketLabelCategory(n.label);
    // I and T are the same category under different notations; S is the older label.
    if (cat !== 'T' && cat !== 'I' && cat !== 'S') return null;   // a clause: PRO is its subject
    var toks = String(n.word).trim().split(/\s+/);
    if (toks.length < 2) return null;
    if (bareSymbolOf(splitTrailingIndex(toks[0]).text) !== 'PRO') return null;
    return [{ label: 'DP', word: toks[0], kids: [], pos: n.pos },
            { label: '?', word: toks.slice(1).join(' '), kids: [], pos: n.pos, placeholder: true }];
  }

  function splittableTraceAt(n) {
    if (!n || n.kids.length !== 2) return null;
    var parts = splitLeadingTrace(n.kids[0]);
    if (!parts) return null;
    var probe = { label: n.label, word: '', kids: [parts[0], parts[1], n.kids[1]] };
    return elidedBarLevelAt(probe) ? parts : null;
  }

  // [XP Spec Head Complement] written flat, with the X' layer left out, is the
  // ordinary way a paper prints it. The layer can be put back only where the
  // head is identifiable: the daughter whose category is the phrase's own, or
  // one whose category is not stated at all. It must be the MIDDLE daughter,
  // since that is what makes the reading specifier-head-complement. A head
  // sitting FIRST is a flat phrase that might be a shell or an adjunction, and
  // which of those it is cannot be read off the notation, so those are refused.
  function elidedBarLevelAt(n) {
    if (!n || n.kids.length !== 3) return null;
    if (!bracketLabelIsPhrase(n.label)) return null;
    var cat = bracketLabelCategory(n.label);
    if (!cat) return null;
    var cands = [];
    for (var i = 0; i < 3; i++) {
      var k = n.kids[i];
      // A trace is what MOVED into the specifier, never the head.
      if (k.placeholder) { if (!isTraceToken(k.word)) cands.push(i); continue; }
      if (k.isTrace) continue;
      if (bracketLabelCategory(k.label) === cat && !bracketLabelIsPhrase(k.label)) cands.push(i);
    }
    if (cands.length !== 1 || cands[0] !== 1) return null;
    return { cat: cat, bar: cat + "'" };
  }

  // Cut a trace off the END of a run so that it becomes a node of its own.
  //
  // Unlike the leading-trace cut, this ASSERTS something the notation did not:
  // that the trace is a sister of the text to its left. In
  // [TP his daughter would read t_j] the trace is really the object inside the
  // VP, two layers down. The claim is made anyway, on request and never on its
  // own initiative, because a DERIVATION cannot be shown without it: Present
  // places the mover at each position in turn, and a glyph inside another
  // node's word is not a position, having no layout slot to put the mover in.
  // The accurate structure remains the one the user writes out; this is a way
  // to see the movement before that work is done.
  function splitTrailingTrace(n) {
    if (!n || n.kids.length || n.implicit) return null;
    var toks = String(n.word || '').trim().split(/\s+/);
    if (toks.length < 2) return null;
    if (!isTraceToken(toks[toks.length - 1])) return null;
    return { rest: toks.slice(0, -1).join(' '), trace: toks[toks.length - 1] };
  }

  // The trace takes the category of whatever moved, which the same parse
  // already knows; failing that it is left for the chain to label when the
  // tree is built.
  function rewriteInWordTraces(rawText) {
    var p = parseLabelledBrackets(rawText);
    if (!p.tree) return null;
    var labelOf = {};
    for (var k in (p.nodes || {})) {
      if (!p.nodes.hasOwnProperty(k)) continue;
      var nd = p.nodes[k];
      if (nd.isCopy && nd.movementGroup && !labelOf[nd.movementGroup]) labelOf[nd.movementGroup] = nd.label;
    }
    var count = 0;
    (function walk(node) {
      for (var i = 0; i < node.kids.length; i++) walk(node.kids[i]);
      var sp = splitTrailingTrace(node);
      if (!sp) return;
      var idx = splitTrailingIndex(sp.trace).indices[0];
      var lab = (idx && labelOf[idx]) || '?';
      node.word = '';
      node.kids = [{ label: '?', word: sp.rest, kids: [], pos: node.pos, placeholder: true },
                   { label: lab, word: sp.trace, kids: [], pos: node.pos }];
      count++;
    })(p.tree);
    return count ? serialiseBracketTree(p.tree) : null;
  }

  // Put the layer back, and label the head while doing it: once the middle
  // daughter has been identified as the head of XP, its category IS X.
  function insertElidedBarLevels(root) {
    var count = 0;
    (function walk(node) {
      for (var i = 0; i < node.kids.length; i++) walk(node.kids[i]);
      var proParts = splitLeadingPro(node);
      if (proParts) { node.word = ''; node.kids = proParts; count++; }
      var parts = splittableTraceAt(node);
      if (parts) node.kids = [parts[0], parts[1], node.kids[1]];
      var info = elidedBarLevelAt(node);
      if (!info) return;
      var head = node.kids[1];
      if (head.placeholder) head = { label: info.cat, word: head.word, kids: [], pos: head.pos };
      node.kids = [node.kids[0],
                   { label: info.bar, word: '', kids: [head, node.kids[2]], pos: node.pos }];
      count++;
    })(root);
    return count;
  }

  // Write an intermediate tree back out as brackets. A placeholder returns to
  // being bare text, which is what it was, and the implicit outermost node adds
  // no bracket of its own.
  function serialiseBracketTree(n) {
    if (n.placeholder) return n.word;
    var idx = n.postIndex && n.postIndex.length ? ('_' + n.postIndex.join(',')) : '';
    if (!n.kids.length) {
      if (n.implicit) return n.word;
      return '[' + n.label + (n.word ? ' ' + n.word : '') + ']' + idx;
    }
    var parts = [];
    for (var i = 0; i < n.kids.length; i++) parts.push(serialiseBracketTree(n.kids[i]));
    return n.implicit ? parts.join(' ') : ('[' + n.label + ' ' + parts.join(' ') + ']' + idx);
  }

  // Hand back the text with every recoverable bar level restored, for the user
  // to look at before importing. Returns null when there is nothing to do.
  function rewriteElidedBarLevels(rawText) {
    var p = parseLabelledBrackets(rawText);
    if (!p.tree) return null;
    if (!insertElidedBarLevels(p.tree)) return null;
    return serialiseBracketTree(p.tree);
  }

  // A subscript written _x in the source survives into a WORD wherever it was
  // not taken as the node's own index. It is still a subscript, so it is marked
  // up as one instead of being left showing an underscore; the word already
  // renders as rich text, so <sub> is all it takes.
  function wordWithSubscripts(text) {
    var src = String(text || '');
    if (src.indexOf('_') < 0) return src;
    var out = '', i = 0;
    while (i < src.length) {
      var m = /^_\{([A-Za-z0-9,]+)\}|^_([A-Za-z0-9]+)/.exec(src.slice(i));
      if (m) { out += '<sub>' + escapeXml(m[1] || m[2]) + '</sub>'; i += m[0].length; }
      else { out += escapeXml(src.charAt(i)); i++; }
    }
    return out;
  }

  function parseLabelledBrackets(rawText) {
    var errors = [], warnings = [];
    function err(key, params, pos) { errors.push({ key: key, params: params || {}, pos: pos }); }
    function warn(key, params, pos) { warnings.push({ key: key, params: params || {}, pos: pos }); }

    var text = normaliseBracketSource(rawText);
    if (!text) { err('brackets.import.err.empty'); return { nodes: null, rootId: null, errors: errors, warnings: warnings }; }

    // Which indices were written out explicitly? Used below to judge whether a
    // letter clinging to the end of a word was once a subscript.
    var explicitIndices = {};
    var idxScan = /_\{?([A-Za-z0-9,\s]+?)\}?(?=[\s\]\[]|$)/g, idxHit;
    while ((idxHit = idxScan.exec(text)) !== null) {
      idxHit[1].split(',').forEach(function(x) { x = x.trim(); if (x) explicitIndices[x] = true; });
    }

    // ---- syntax: build an intermediate tree of {label, word, indices, kids} --
    var pos = 0;
    function skipWs() { while (pos < text.length && /\s/.test(text[pos])) pos++; }
    function readUntilDelim() {
      var start = pos;
      while (pos < text.length && text[pos] !== '[' && text[pos] !== ']') pos++;
      return text.slice(start, pos);
    }

    function parseNode(isImplicitRoot) {
      var open = pos;
      if (!isImplicitRoot) pos++;                // consume '['
      var head = readUntilDelim();
      var labelPart = head, wordPart = '';
      if (isImplicitRoot) { labelPart = ''; wordPart = head; }
      else {
        var sp = head.search(/\s/);
        if (sp >= 0) { labelPart = head.slice(0, sp); wordPart = head.slice(sp + 1); }
        else wordPart = '';
      }
      var node = { label: labelPart.trim(), word: '', kids: [], pos: open };
      if (isImplicitRoot) {
        // The supplied outermost node has an UNSTATED category, which is the
        // same situation as any other loose material, so it is marked the same
        // way: ? rather than blank. Blank rendered as nothing at all, which
        // looked like a fault rather than like something waiting to be filled
        // in, and it also kept the node out of the count that suspends
        // judgement while the tree is only part specified.
        node.label = '?';
        node.implicit = true;
      }
      else if (!node.label) err('brackets.import.err.noLabel', {}, open);

      // Text runs and bracketed daughters are collected TOGETHER so that their
      // order in the source is preserved: [CP whether [IP …]] must put whether
      // on the left of the clause, not wherever the loop happened to add it.
      var items = [];
      if (wordPart.trim()) items.push({ text: wordPart.trim(), pos: open });

      for (;;) {
        if (pos >= text.length) {
          if (!isImplicitRoot) err('brackets.import.err.unclosed', { label: node.label }, open);
          break;
        }
        if (text[pos] === ']') {
          if (isImplicitRoot) { err('brackets.import.err.extraClose', {}, pos); pos++; continue; }
          pos++; break;
        }
        if (text[pos] === '[') {
          var child = parseNode(false);
          // An index written straight after the closing bracket belongs to the
          // constituent that bracket closed: [V° gave]_j is the standard way of
          // indexing a whole node.
          // [V° gave]_j, and also [NP Which book]j with the underscore missing
          // because the subscript formatting was lost in copying. The second
          // form is read rather than merely reported, unlike Maryi: a lone
          // index letter glued to a closing bracket cannot be a word of the
          // sentence, since words do not attach to ] without a space. Primes
          // may follow, marking an intermediate landing site.
          var rest = text.slice(pos);
          var pm = /^_\{?([A-Za-z0-9]+(?:\s*,\s*[A-Za-z0-9]+)*)\}?['\u2032\u2033]*/.exec(rest);
          if (!pm) pm = /^([ijklmnpqrs])['\u2032\u2033]*(?=[\s\[\]]|$)/.exec(rest);
          if (pm) {
            child.postIndex = pm[1].split(',').map(function(x) { return x.trim(); }).filter(Boolean);
            pos += pm[0].length;
          }
          items.push({ node: child });
          continue;
        }
        var at = pos, stray = readUntilDelim();
        if (stray.trim()) items.push({ text: stray.trim(), pos: at });
      }

      // A bracket holding nothing but text is an ordinary terminal. Otherwise
      // each run of loose text becomes a PLACEHOLDER daughter labelled ?, which
      // the user fills in: the material is real, its category is simply not
      // stated yet, and inventing one would be doing the analysis for them.
      if (items.length === 1 && items[0].text !== undefined) {
        node.word = items[0].text;
        return node;
      }
      for (var it = 0; it < items.length; it++) {
        if (items[it].node) node.kids.push(items[it].node);
        else {
          var sym = asCategorySymbol(items[it].text);
          if (sym) node.kids.push({ label: sym, word: '\u2205', kids: [], pos: items[it].pos });
          else node.kids.push({ label: '?', word: items[it].text, kids: [],
                                pos: items[it].pos, placeholder: true });
        }
      }
      return node;
    }

    // Is the whole text ONE bracket? A paper writes John tried [CP ...] with the
    // outermost constituent — the sentence — left implicit, and reading it that
    // way is right. So when the text does not begin with a bracket, or when the
    // first bracket closes before the end, an implicit outermost node is
    // supplied. Its label is left BLANK rather than guessed at: naming the
    // sentence is an analysis. Blank is also the safe choice, since an
    // unlabelled INTERNAL node counts neither as a head nor as a governor,
    // unlike an unlabelled leaf, which counts as both.
    skipWs();
    var wholeIsOneBracket = false;
    if (text[pos] === '[') {
      var d = 0, q = pos;
      for (; q < text.length; q++) {
        if (text[q] === '[') d++;
        else if (text[q] === ']') { d--; if (d === 0) { q++; break; } }
      }
      while (q < text.length && /\s/.test(text[q])) q++;
      wholeIsOneBracket = (d === 0 && q >= text.length);
    }
    var implicitTop = !wholeIsOneBracket;
    var root = parseNode(implicitTop);
    if (!implicitTop) {
      skipWs();
      if (pos < text.length) {
        err(text[pos] === ']' ? 'brackets.import.err.extraClose'
                              : 'brackets.import.err.trailing', { text: text.slice(pos, pos + 30) }, pos);
      }
    }

    // ---- shape checks ----------------------------------------------------
    var barLevelsFound = 0, traceNodesFound = 0;
    (function checkShape(n) {
      var tail = splitTrailingTrace(n);
      if (tail) {
        traceNodesFound++;
        warn('brackets.import.warn.traceAtRunEnd', { text: tail.trace }, n.pos);
      }
      if (splitLeadingPro(n)) {
        barLevelsFound++;
        warn('brackets.import.warn.proInRun', {}, n.pos);
      }
      if (splittableTraceAt(n)) {
        barLevelsFound++;
        warn('brackets.import.warn.traceInRun', { text: String(n.kids[0].word).split(/\s+/)[0] }, n.pos);
      }
      if (n.kids.length > 2) {
        var elided = elidedBarLevelAt(n);
        if (elided) {
          barLevelsFound++;
          err('brackets.import.err.elidedBarLevel',
              { label: n.label, bar: elided.bar }, n.pos);
        } else {
          err('brackets.import.err.tooManyChildren', { label: n.label, n: n.kids.length }, n.pos);
        }
      }
      // The first word inside a bracket is always read as the label, so a line
      // that was only partly bracketed puts an ordinary word in that position.
      // It cannot be corrected without knowing the analysis, but it is said.
      if (n.kids.length && n.label && !n.implicit && !labelLooksCategorial(n.label)) {
        warn('brackets.import.warn.likelyPartial', { label: n.label }, n.pos);
      }
      for (var i = 0; i < n.kids.length; i++) checkShape(n.kids[i]);
    })(root);

    // Lost subscripts are reported even when the parse FAILS, because a line
    // pasted straight out of a handout usually does both: it is only partly
    // bracketed, and its subscripts became ordinary letters on the way. Every
    // token is examined, not just the last, since a whole clause may sit
    // unbracketed in one terminal.
    // A first pass over the fixed symbols — t, PRO, pro, e, Op — settles which
    // letters were subscripts in this text, since a letter clinging to one of
    // those can be nothing else. Those letters then count as known indices for
    // the general test, which is what lets Mary_i be spotted in a line where
    // EVERY subscript was lost and so none was written out: t_i establishes i,
    // and Maryi follows.
    var knownIndices = {};
    for (var ei in explicitIndices) if (explicitIndices.hasOwnProperty(ei)) knownIndices[ei] = true;
    var eachToken = function(n, fn) {
      var w = splitTrailingIndex(n.word);
      if (w.text) {
        var toks = w.text.split(/\s+/);
        for (var i = 0; i < toks.length; i++) fn(toks[i], n);
      }
      for (var k = 0; k < n.kids.length; k++) eachToken(n.kids[k], fn);
    };
    var stripPrimes = function(tok) {
      var pm = /['\u2032\u2033]+$/.exec(tok);
      return { core: pm ? tok.slice(0, -pm[0].length) : tok, primes: pm ? pm[0] : '' };
    };
    eachToken(root, function(tok) {
      var m = /^(?:PRO|pro|t|e|Op)([ijklmnpqrs])$/.exec(stripPrimes(tok).core);
      if (m) knownIndices[m[1]] = true;
    });
    var subscriptSeen = {};
    eachToken(root, function(tok, n) {
      if (subscriptSeen[tok]) return;
      var sp = stripPrimes(tok);
      var lost = suspectedLostSubscript(sp.core, knownIndices);
      if (lost) {
        subscriptSeen[tok] = true;
        warn('brackets.import.warn.lostSubscript',
             { word: tok, letter: lost.letter,
               fixed: lost.base + '_' + lost.letter + sp.primes }, n.pos);
      }
    });

    if (root.implicit && !root.kids.length) {
      err('brackets.import.err.noBrackets', { text: text.slice(0, 30) }, 0);
    }
    if (errors.length) return { nodes: null, rootId: null, errors: errors, warnings: warnings,
                                tree: root, barLevels: barLevelsFound, traceNodes: traceNodesFound };

    // ---- build program nodes --------------------------------------------
    var built = {};
    var inWordChainIndices = {};
    var nextLocalId = 1;
    var byIndex = {};        // index letter → [node ids]

    function build(n, parentId) {
      var id = nextLocalId++;
      var lab = splitTrailingIndex(n.label);
      var wrd = splitTrailingIndex(n.word);
      // An index ending a MULTI-WORD run belongs to the symbol it is written
      // on, not to this node, when that symbol is a trace or another empty
      // category: [TP his daughter would read t_j] is not a TP indexed j, it is
      // a TP containing a trace. Taking it as the node's index put the whole
      // clause into the chain and drew the subscript after the entire string.
      // A genuine multi-word constituent keeps its index — [DP each other_i]
      // ends in an ordinary word, not a symbol.
      if (wrd.indices.length) {
        var toks = wrd.text.split(/\s+/);
        if (toks.length > 1 && /^(t|PRO|pro|e|Op)['\u2032\u2033]*$/.test(toks[toks.length - 1])) {
          wrd = { text: n.word, indices: [] };
        }
      }
      var isLeaf = (n.kids.length === 0);
      // The export writes the index on the word when there is one, otherwise on
      // the label, so both places are read and either will do.
      var indices = wrd.indices.length ? wrd.indices
                  : (lab.indices.length ? lab.indices : (n.postIndex || []));

      var word = wrd.text;
      var isTrace = false;
      if (isLeaf && word === 't') { isTrace = true; word = ''; }
      var isEmpty = (word === 'e' || word === '\u2205' || word === '\u00D8' || word === '');

      var node = {
        id: id, label: lab.text, word: '',
        aboveWords: [], belowWords: [], triangle: false, triangleScale: 1.0,
        parentId: parentId, children: [],
        isLeaf: isLeaf,
        isHead: isLeaf ? true : false
      };
      if (isLeaf) {
        // A trace written inside a run still names a movement chain, even
        // though it gets no node: the index has to be read as a chain index or
        // the mover would be marked as merely coindexed with something.
        if (!isTrace) {
          var wtoks = String(word || '').split(/\s+/);
          for (var wt = 0; wt < wtoks.length; wt++) {
            if (isTraceToken(wtoks[wt])) {
              var wsp = splitTrailingIndex(wtoks[wt]);
              for (var wi = 0; wi < wsp.indices.length; wi++) inWordChainIndices[wsp.indices[wi]] = true;
            }
          }
        }
        node.word = isTrace ? '' : (isEmpty ? '\u2205' : wordWithSubscripts(word));
        if (isTrace) node.isTrace = true;
        if (isTrace && !indices.length) warn('brackets.import.warn.traceNoIndex', {}, n.pos);
        // A word identical to its own category letter is how one customarily writes
        // an abstract head, as in [D° D]; taken literally it would be a
        // CONTENTFUL governor and would change the judgement, so it is flagged.
        if (!isTrace && !isEmpty && word === lab.text.replace(/[\u00B0]/g, '')) {
          warn('brackets.import.warn.categoryWord', { label: n.label, word: word }, n.pos);
        }
        // A PHRASE label sitting directly over a word abbreviates the
        // structure below it — [DP Bill] stands for a D plus an NP — so it is
        // drawn as a triangle, which states exactly that. PRO, an empty
        // category and a trace abbreviate nothing and take none.
        // A placeholder abbreviates something only when it holds more than one
        // word; a single terminal of unknown category hides nothing.
        if (n.placeholder && /\s/.test(node.word)) node.triangle = true;
        var plainLab = lab.text.replace(/[\u00B0]/g, '');
        if (!isTrace && !isEmpty && node.word !== 'PRO' &&
            plainLab.length > 1 && /P$/.test(plainLab) && !/['\u2032\u2033]$/.test(plainLab)) {
          node.triangle = true;
        }
      }
      if (/^[a-z]{3,}$/.test(lab.text) && ['pro'].indexOf(lab.text) < 0) {
        warn('brackets.import.warn.lowercaseLabel', { label: lab.text }, n.pos);
      }
      built[id] = node;

      for (var i = 0; i < n.kids.length; i++) node.children.push(build(n.kids[i], id));

      // An internal node is a complex X° — head adjunction — when its own label
      // names a head position AND every daughter is one too. Otherwise it is a
      // phrasal projection, as doMerge and doProject build them.
      if (!isLeaf) {
        var allHeads = true;
        for (var j = 0; j < node.children.length; j++) {
          if (!built[node.children[j]].isHead) { allHeads = false; break; }
        }
        node.isHead = labelIsHeadShaped(lab.text) && allHeads;
      }
      for (var k = 0; k < indices.length; k++) {
        if (!byIndex[indices[k]]) byIndex[indices[k]] = [];
        byIndex[indices[k]].push(id);
      }
      return id;
    }
    var rootId = build(root, null);

    // ---- indices: chain or reference? ------------------------------------
    // The notation itself decides. An index appearing on a trace names a
    // MOVEMENT CHAIN, so its members share a movementGroup and the one that is
    // not a trace is the mover; any other index is a REFERENTIAL index. The two
    // are kept apart deliberately (§2.7) and must never be merged.
    var readings = [];
    for (var idx in byIndex) {
      if (!byIndex.hasOwnProperty(idx)) continue;
      var ids = byIndex[idx];
      var traces = [], others = [];
      for (var a = 0; a < ids.length; a++) (built[ids[a]].isTrace ? traces : others).push(ids[a]);
      if (traces.length || inWordChainIndices[idx]) {
        for (var b = 0; b < ids.length; b++) built[ids[b]].movementGroup = idx;
        if (!others.length) warn('brackets.import.warn.chainNoAntecedent', { idx: idx });
        else {
          for (var c = 0; c < others.length; c++) built[others[c]].isCopy = true;
          if (others.length > 1) warn('brackets.import.warn.chainManyMovers', { idx: idx, n: others.length });
        }
        // A trace is the same category as the thing that moved, so it takes its
        // label from the antecedent when it has none of its own (§5.4).
        if (others.length === 1) {
          var mover = built[others[0]];
          for (var e = 0; e < traces.length; e++) {
            var tn = built[traces[e]];
            if (!tn.label || tn.label === '?') {
              tn.label = mover.label;
              tn.isHead = mover.isHead;
            }
          }
        }
        readings.push({ idx: idx, kind: 'chain' });
      } else {
        for (var d = 0; d < ids.length; d++) built[ids[d]].refIndex = idx;
        readings.push({ idx: idx, kind: 'reference' });
      }
    }

    return { nodes: built, rootId: rootId, errors: errors, warnings: warnings,
             readings: readings, tree: root, barLevels: barLevelsFound, traceNodes: traceNodesFound };
  }


  // How many ? placeholders remain in this subtree. A ? stands for material
  // whose category has not been stated, and it takes part in government exactly
  // as a contentful head does, so while any remain the binding verdict would
  // rest on a tree the user has not finished.
  function placeholderCount(rootId) {
    var n = 0;
    (function walk(id) {
      var node = nodes[id];
      if (!node) return;
      if (plainLabelOf(node) === '?') n++;
      for (var i = 0; i < (node.children || []).length; i++) walk(node.children[i]);
    })(rootId);
    return n;
  }

  // Merge a parsed tree into the document. Ids are reassigned from nextId so
  // they cannot collide with what is already present, and the tree arrives as a
  // SEPARATE root: when a main tree already exists the new one is flagged as a
  // holding-area root, so importing never disturbs work in progress.
  function applyImportedTree(parsed) {
    var keys = Object.keys(parsed.nodes);
    var map = {};
    for (var i = 0; i < keys.length; i++) map[keys[i]] = nextId++;
    var existingMain = findMainTreeId();
    var hadMain = (existingMain !== null && existingMain !== undefined && nodes[existingMain]);
    for (var j = 0; j < keys.length; j++) {
      var src = parsed.nodes[keys[j]];
      var n = {};
      for (var f in src) if (src.hasOwnProperty(f)) n[f] = src[f];
      n.id = map[keys[j]];
      n.parentId = (src.parentId === null || src.parentId === undefined) ? null : map[src.parentId];
      n.children = [];
      for (var c = 0; c < src.children.length; c++) n.children.push(map[src.children[c]]);
      nodes[n.id] = n;
    }
    var newRoot = map[parsed.rootId];
    if (hadMain) nodes[newRoot].isStashRoot = true;
    selectedIds = [];
    snapshot();
    render();
    return { rootId: newRoot, count: keys.length, toStash: !!hadMain };
  }

  // Put back the subscripts the scan identified. Only the tokens it actually
  // reported are touched, and only where they stand as whole words, so the
  // rewrite is the one the reader has already seen spelled out. The result goes
  // back into the box rather than straight into a tree: it is the user's text,
  // and they should see what changed.
  function applySubscriptFixes(text, fixes) {
    var out = String(text || '');
    for (var i = 0; i < fixes.length; i++) {
      var from = fixes[i].word, to = fixes[i].fixed;
      if (!from || !to) continue;
      var esc = from.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&');
      out = out.replace(new RegExp('(^|[\\s\\[\\]])' + esc + '(?=[\\s\\[\\]]|$)', 'g'), '$1' + to);
    }
    return out;
  }

