  // ============================================================
  // Export: labeled bracket notation (plain + LaTeX forest)
  // ============================================================

  // Clean a label to plain text: strip rich-text tags, keep primes (T'), and
  // strip any trailing index (we re-append indices ourselves).
  function bracketLabelText(node) {
    var s = String(node.label || '').replace(/<[^>]*>/g, '').trim();
    return s;
  }
  // Clean a word to plain text (strip italics etc.). Keeps ∅ and the like.
  function bracketWordText(node) {
    var raw = effectiveWordHtml ? effectiveWordHtml(node) : (node.word || '');
    return String(raw || '').replace(/<[^>]*>/g, '').trim();
  }
  // Build the subscript string from movement + referential indices.
  // Single index → _i ; multiple → _{j,1}. Empty → ''.
  function bracketSubscript(node) {
    var parts = [];
    if (node.movementGroup) parts.push(String(node.movementGroup));
    if (node.refIndex) parts.push(String(node.refIndex));
    if (!parts.length) return '';
    return parts.length === 1 ? ('_' + parts[0]) : ('_{' + parts.join(',') + '}');
  }

  // ---- Unicode helpers for the plain-TEXT bracket export (paste into Word) ----
  // Category labels are conventionally set in SMALL CAPS in linguistics papers
  // ([DP], [CP]…). Unicode has small-cap letters for most of the alphabet; where
  // a letter has none (X) we fall back to the plain capital. The theoretically
  // distinct little-v (vP, v′) keeps its lowercase v — v vs V is a real category
  // distinction, so we never fold it into small-cap V.
  var SMALLCAPS_MAP = {
    'A':'ᴀ','B':'ʙ','C':'ᴄ','D':'ᴅ','E':'ᴇ','F':'ꜰ','G':'ɢ','H':'ʜ','I':'ɪ',
    'J':'ᴊ','K':'ᴋ','L':'ʟ','M':'ᴍ','N':'ɴ','O':'ᴏ','P':'ᴘ','Q':'ǫ','R':'ʀ',
    'S':'ꜱ','T':'ᴛ','U':'ᴜ','V':'ᴠ','W':'ᴡ','X':'X','Y':'ʏ','Z':'ᴢ'
  };
  function labelToSmallCaps(L) {
    var out = '';
    for (var i = 0; i < L.length; i++) {
      var ch = L[i];
      // Preserve a leading little-v (vP, v′, v) as lowercase.
      if (ch === 'v' && i === 0) { out += 'v'; continue; }
      var up = ch.toUpperCase();
      if (up >= 'A' && up <= 'Z' && SMALLCAPS_MAP[up]) out += SMALLCAPS_MAP[up];
      else out += ch;  // primes, digits, lowercase (non-initial) etc. stay as-is
    }
    return out;
  }
  // Unicode subscript characters for the index that rides on a WORD/trace.
  // Not every letter has a subscript form; the linguistics indices i,j,k,l,m,n
  // and digits all do. A comma between double indices has no clean subscript
  // glyph, so we keep a normal-baseline comma between subscript letters.
  var SUBSCRIPT_MAP = {
    'a':'ₐ','e':'ₑ','h':'ₕ','i':'ᵢ','j':'ⱼ','k':'ₖ','l':'ₗ','m':'ₘ','n':'ₙ',
    'o':'ₒ','p':'ₚ','r':'ᵣ','s':'ₛ','t':'ₜ','u':'ᵤ','v':'ᵥ','x':'ₓ',
    '0':'₀','1':'₁','2':'₂','3':'₃','4':'₄','5':'₅','6':'₆','7':'₇','8':'₈','9':'₉'
  };
  function toSubscriptText(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (SUBSCRIPT_MAP[ch]) out += SUBSCRIPT_MAP[ch];
      else out += ch;  // comma and any exotic char keep baseline
    }
    return out;
  }
  // The index list ('i' or 'j,1') from a node, without the leading underscore.
  function bracketIndexList(node) {
    var parts = [];
    if (node.movementGroup) parts.push(String(node.movementGroup));
    if (node.refIndex) parts.push(String(node.refIndex));
    return parts.join(',');
  }

  // Recursively convert a subtree to labeled brackets, in one of two styles
  // (both follow the small-caps-label + subscript-index paper convention):
  //   opts.mode === 'text'  → plain TEXT with Unicode small-caps + subscripts,
  //                           ready to paste into Word ([ᴅᴘ Johnⱼ …]).
  //   opts.mode === 'latex' → LaTeX SOURCE using \textsubscript{\textsc{dp}}
  //                           for the label and $_{…}$ for the index, so the
  //                           label truly drops to subscript position on paste
  //                           into a LaTeX document.
  //   opts.indent : pretty-print with newlines + indentation.
  // Conventions in both: a trace is written [ᴅᴘ tᵢ] / [\textsc{dp} $t_i$];
  // an empty terminal is [e] (null category, per the reference figures);
  // the index rides on the WORD when there is one (Johnⱼ), else on the label.
  function treeToBrackets(rootId, opts) {
    opts = opts || {};
    var indent = !!opts.indent;
    var mode = opts.mode || 'text';   // 'text' | 'latex'
    var isLatex = (mode === 'latex');

    // LaTeX special-char escape (only used in latex mode).
    function escTex(s) {
      return String(s)
        .replace(/\\/g, '\\textbackslash{}')
        .replace(/([&%#_{}$])/g, '\\$1')
        .replace(/~/g, '\\textasciitilde{}')
        .replace(/\^/g, '\\textasciicircum{}');
    }
    // Render a category label in the chosen style, italicizing a leading
    // little-v (vP, v', v) to distinguish it from big V.
    function fmtLabel(rawLabel) {
      if (!rawLabel) return '';
      var hasLittleV = (rawLabel[0] === 'v');
      if (isLatex) {
        // \textsubscript{…}: little-v as \textit{v}, the rest in \textsc.
        if (hasLittleV) {
          var rest = rawLabel.slice(1);
          var restTex = rest ? ('\\textsc{' + escTex(rest.toLowerCase()) + '}') : '';
          return '\\textsubscript{\\textit{v}' + restTex + '}';
        }
        return '\\textsubscript{\\textsc{' + escTex(rawLabel.toLowerCase()) + '}}';
      }
      // Text mode: labelToSmallCaps already keeps a leading v lowercase; swap it
      // for the Unicode italic math v (𝑣) so it reads as little-v.
      var sc = labelToSmallCaps(rawLabel);
      if (hasLittleV) sc = '\uD835\uDC63' + sc.slice(1);  // U+1D463 MATH ITALIC v
      return sc;
    }
    // Render the index that rides on a word/label. idxList like 'i' or 'j,1'.
    function fmtIndex(idxList) {
      if (!idxList) return '';
      if (isLatex) return '$_{' + idxList + '}$';
      return toSubscriptText(idxList);
    }
    // Render a word (leaf terminal).
    function fmtWord(w) {
      return isLatex ? escTex(w) : w;
    }
    // The empty-category terminal.
    var EMPTY = '[e]';

    function walk(id, depth) {
      var n = nodes[id];
      if (!n) return '';
      var rawLabel = bracketLabelText(n);
      var label = fmtLabel(rawLabel);
      var idxList = bracketIndexList(n);

      // A trace: [ᴅᴘ tᵢ] — label, then t + its movement index.
      if (n.isTrace) {
        var tIdx = n.movementGroup ? String(n.movementGroup) : '';
        var traceCore = isLatex
          ? ('$t' + (tIdx ? ('_{' + tIdx + '}') : '') + '$')
          : ('t' + (tIdx ? toSubscriptText(tIdx) : ''));
        return '[' + label + ' ' + traceCore + ']';
      }

      var isLeaf = !n.children || n.children.length === 0;
      if (isLeaf) {
        var wRaw = bracketWordText(n);
        // Empty / null terminal → [e]  (null category, per reference figures).
        var isEmpty = !wRaw || wRaw === '∅' || wRaw === 'Ø' || wRaw === 'e';
        if (isEmpty) {
          // Index (if any) still rides on the label for an empty terminal.
          return '[' + label + (idxList ? fmtIndex(idxList) : '') + ' ' +
                 (isLatex ? '$e$' : 'e') + ']';
        }
        // Index rides on the word.
        return '[' + label + ' ' + fmtWord(wRaw) + fmtIndex(idxList) + ']';
      }

      // Internal node — index rides on the label (DPᵢ).
      var kids = [];
      for (var i = 0; i < n.children.length; i++) kids.push(walk(n.children[i], depth + 1));
      var headLabel = label + (idxList ? fmtIndex(idxList) : '');
      if (indent) {
        var childIndent = new Array(depth + 2).join('  ');
        return '[' + headLabel + '\n' + childIndent + kids.join('\n' + childIndent) + ']';
      }
      return '[' + headLabel + ' ' + kids.join(' ') + ']';
    }
    return walk(rootId, 0);
  }

  // Rich-HTML labeled brackets for pasting into Word with TRUE subscripts.
  // The category label is emitted as normal capitals inside <sub>…</sub>, and
  // the index likewise — so Word renders exactly the "small subscripted caps"
  // convention ([DP], Johnⱼ) that native Word subscript formatting produces,
  // which the Unicode small-cap glyphs could not match.
  // Returns { html, preview }:
  //   html    — rich HTML written to the clipboard's text/html channel.
  //   preview — a readable Unicode approximation shown in the textarea (the
  //             textarea is plain-text, so it can't show real subscripts).
  function treeToBracketsRich(rootId, opts) {
    opts = opts || {};
    var indent = !!opts.indent;

    function esc(s) {
      return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    }
    // Render a category label, italicizing a leading little-v (vP, v', v).
    // little-v is set in italics by convention to distinguish it from big V
    // (V°, VP), which stays upright — a real category distinction.
    function labelHtmlOf(rawLabel) {
      if (!rawLabel) return '';
      var body;
      if (rawLabel[0] === 'v') {
        body = '<i>v</i>' + esc(rawLabel.slice(1));
      } else {
        body = esc(rawLabel);
      }
      return '<sub>' + body + '</sub>';
    }
    function walkHtml(id, depth) {
      var n = nodes[id];
      if (!n) return '';
      var rawLabel = bracketLabelText(n);
      var labelHtml = labelHtmlOf(rawLabel);
      var idxList = bracketIndexList(n);
      var idxHtml = idxList ? ('<sub>' + esc(idxList) + '</sub>') : '';

      if (n.isTrace) {
        var tIdx = n.movementGroup ? String(n.movementGroup) : '';
        var traceHtml = '<i>t</i>' + (tIdx ? ('<sub>' + esc(tIdx) + '</sub>') : '');
        return '[' + labelHtml + '&nbsp;' + traceHtml + ']';
      }
      var isLeaf = !n.children || n.children.length === 0;
      if (isLeaf) {
        var wRaw = bracketWordText(n);
        var isEmpty = !wRaw || wRaw === '∅' || wRaw === 'Ø' || wRaw === 'e';
        if (isEmpty) {
          return '[' + labelHtml + idxHtml + '&nbsp;<i>e</i>]';
        }
        return '[' + labelHtml + '&nbsp;' + esc(wRaw) + idxHtml + ']';
      }
      var kids = [];
      for (var i = 0; i < n.children.length; i++) kids.push(walkHtml(n.children[i], depth + 1));
      var headHtml = labelHtml + idxHtml;
      if (indent) {
        var ci = '&nbsp;&nbsp;';
        var pad = '';
        for (var d = 0; d < depth + 1; d++) pad += ci;
        return '[' + headHtml + '<br>' + pad + kids.join('<br>' + pad) + ']';
      }
      return '[' + headHtml + '&nbsp;' + kids.join('&nbsp;') + ']';
    }
    // The on-screen preview reuses the Unicode text renderer.
    var preview = treeToBrackets(rootId, { mode: 'text', indent: indent });
    var inner = walkHtml(rootId, 0);
    // Wrap so Word keeps it as one run of body text.
    var html = '<div style="font-family:Times New Roman,serif;">' + inner + '</div>';
    return { html: html, preview: preview };
  }

  // Recursively convert a subtree to LaTeX `forest` syntax. Uses the common,
  // robust convention where a terminal is written as [Label \\ word] so the
  // label sits above the word. Subscripts use math mode; a trace is
  // [Label \\ \textit{t}$_i$]. Special LaTeX chars in words/labels are escaped
  // so it compiles cleanly on Overleaf.
  //
  // Three information-preserving features (added v167):
  //   1. Triangles — a leaf toggled to triangle notation, or a collapsed
  //      internal node, is exported with the `roof` option (from forest's
  //      `linguistics` library), drawing a triangle over its yield.
  //   2. Empty elements — a null/empty terminal (∅, Ø) is rendered BLANK
  //      (nothing under the label), matching the on-canvas convention the
  //      user chose, rather than printing a symbol.
  //   3. Movement arrows — trace and mover(landing) nodes get forest `name=`
  //      anchors, and \draw[->] commands are appended after the tree to
  //      connect each trace up to its landing site (one arrow per hop, so
  //      successive-cyclic chains read as a series of hops). This mirrors the
  //      hand-written forest convention (\path ... coordinate + to[out=,in=]).
  //
  // NOTE: the output now requires `\usepackage[linguistics]{forest}` (for the
  // roof triangles) and TikZ's `arrows.meta` (for the arrowheads). A comment
  // header listing these is prepended so the export is self-documenting.
  function treeToForest(rootId, opts) {
    opts = opts || {};

    function esc(s) {
      // Escape LaTeX specials. Backslash first, then the rest.
      return String(s)
        .replace(/\\/g, '\\textbackslash{}')
        .replace(/([&%#_{}$])/g, '\\$1')
        .replace(/~/g, '\\textasciitilde{}')
        .replace(/\^/g, '\\textasciicircum{}');
    }
    // Subscript in math mode from movement + referential indices.
    function subMath(node) {
      var parts = [];
      if (node.movementGroup) parts.push(String(node.movementGroup));
      if (node.refIndex) parts.push(String(node.refIndex));
      if (!parts.length) return '';
      return '$_{' + parts.map(esc).join(',') + '}$';
    }
    // A label may legitimately contain a prime (T'); keep it, escape the rest.
    function escLabel(s) {
      return esc(s);
    }
    // A word that should render as an empty terminal (drawn blank).
    function isBlankWord(w) {
      if (!w) return true;
      var s = String(w).trim();
      return s === '' || s === '∅' || s === 'Ø';
    }

    // ---- Pass 1: collect movement chains and assign forest anchor names ----
    // For each movementGroup we gather its trace(s) and its mover (the highest
    // copy = landing site). Each participating node gets an auto name so the
    // \draw commands can reference it. Only complete chains (mover + >=1 trace)
    // get arrows.
    var groups = {};        // movementGroup -> { traces:[], mover:null }
    (function collect(id) {
      var n = nodes[id];
      if (!n) return;
      if (n.movementGroup && (n.isTrace || n.isCopy)) {
        if (!groups[n.movementGroup]) groups[n.movementGroup] = { traces: [], mover: null };
        if (n.isTrace) groups[n.movementGroup].traces.push(n);
        else if (n.isCopy) groups[n.movementGroup].mover = n;
      }
      // Do not descend into collapsed nodes: their internal traces/movers are
      // abstracted away inside the triangle, so no arrows are drawn for them.
      if (!isCollapsed(n) && n.children) {
        for (var i = 0; i < n.children.length; i++) collect(n.children[i]);
      }
    })(rootId);

    // DFS pre-order index, used to sequence a chain deepest(base)-first.
    var dfsOrder = {}, _oi = 0;
    (function idx(id) {
      var n = nodes[id]; if (!n) return;
      dfsOrder[id] = _oi++;
      if (!isCollapsed(n) && n.children) for (var i = 0; i < n.children.length; i++) idx(n.children[i]);
    })(rootId);

    var anchorName = {};    // node.id -> forest name
    var anchorSeq = 0;
    function nameFor(node) {
      if (anchorName[node.id]) return anchorName[node.id];
      var nm = 'mv' + (anchorSeq++);
      anchorName[node.id] = nm;
      return nm;
    }
    var drawGroups = [];
    Object.keys(groups).forEach(function(gk) {
      var g = groups[gk];
      if (!g.mover || !g.traces.length) return;       // incomplete chain
      var members = g.traces.slice();
      // Order traces deepest-first by DFS position (later in pre-order = deeper
      // / more embedded here), mover always last (the highest landing site).
      members.sort(function(a, b) { return (dfsOrder[b.id] || 0) - (dfsOrder[a.id] || 0); });
      members.push(g.mover);
      for (var i = 0; i < members.length; i++) nameFor(members[i]);
      var hops = [];
      for (var j = 0; j < members.length - 1; j++) hops.push({ from: members[j], to: members[j + 1] });
      drawGroups.push({ key: gk, hops: hops });
    });

    // ---- Pass 2: emit the forest body ----
    // Node options (name / roof) must follow the node CONTENT in forest, e.g.
    //   [DP \\ John,name=mv1]      [DP \\ himself,roof,name=mv2]
    // For internal nodes carrying a subscript AND a name, the content is braced
    // ({DP$_k$}) so the subscript isn't swallowed by the name key.
    function walk(id, depth) {
      var n = nodes[id];
      if (!n) return '';
      var label = escLabel(bracketLabelText(n));
      var nm = anchorName[n.id];
      var nameOpt = nm ? (',name=' + nm) : '';

      // Trace terminal: [Label \\ \textit{t}$_i$,name=...]
      if (n.isTrace) {
        var ts = n.movementGroup ? ('$_{' + esc(String(n.movementGroup)) + '}$') : '';
        return '[' + label + ' \\\\ \\textit{t}' + ts + nameOpt + ']';
      }

      // Triangle / collapsed → roof. Correct forest idiom (matches the user's
      // working sample): the yield sits as its OWN child leaf and `roof` is put
      // on THAT leaf, e.g.  [DP [the artist,roof]]  or  [DP {[+wh]} [who,roof]].
      // Putting roof on the parent label ([DP,roof [..]]) makes forest draw an
      // over-wide triangle that bleeds into sibling branches — that was the bug.
      // The movement `name` anchor also rides on the yield leaf so arrows target
      // the triangle's word, exactly like the sample ([who,roof,name=2]).
      if (showsTriangle(n)) {
        var yieldTxt = bracketWordText(n);   // collapsed: yield; leaf: word
        var yTex = isBlankWord(yieldTxt) ? '' : esc(yieldTxt);
        var ysub = subMath(n);               // index rides on the yield line
        var leafOpt = ',roof' + nameOpt;     // roof + name both on the leaf
        return '[' + label + ' [' + yTex + ysub + leafOpt + ']]';
      }

      var isLeaf = !n.children || n.children.length === 0;
      if (isLeaf) {
        var wRaw = bracketWordText(n);
        var sub = subMath(n);
        if (wRaw && !isBlankWord(wRaw)) {
          return '[' + label + ' \\\\ ' + esc(wRaw) + sub + nameOpt + ']';
        }
        // Blank/empty terminal: render nothing under the label. Keep a subscript
        // on the (otherwise empty) content line if the node carries one.
        if (sub) return '[' + label + ' \\\\ ' + sub + nameOpt + ']';
        return '[' + label + nameOpt + ']';
      }

      // Internal node.
      var kids = [];
      for (var i = 0; i < n.children.length; i++) kids.push(walk(n.children[i], depth + 1));
      var ci = new Array(depth + 2).join('  ');
      var isub = subMath(n);
      var head = isub ? ('{' + label + isub + '}' + nameOpt) : (label + nameOpt);
      return '[' + head + '\n' + ci + kids.join('\n' + ci) + ']';
    }
    var body = walk(rootId, 0);

    // ---- Pass 3: emit \draw arrows for each movement hop ----
    // Match the user's working convention: connect trace name → landing name
    // directly (no intermediate coordinate). Direction is kept uniform since
    // per-arrow hand-tuning isn't feasible in an auto-exporter.
    var draws = [];
    drawGroups.forEach(function(dg) {
      dg.hops.forEach(function(hop) {
        var fromNm = anchorName[hop.from.id];
        var toNm = anchorName[hop.to.id];
        if (!fromNm || !toNm) return;
        draws.push('  \\draw[->] (' + fromNm + ') to[out=south west,in=south] (' + toNm + ');');
      });
    });

    var header =
      '% Requires: \\usepackage[linguistics]{forest}\n' +
      '%   forest — draws the whole tree (the forest environment & bracket syntax).\n' +
      '%   [linguistics] option — adds roof (the triangle abbreviation) used above.\n';
    var tail = draws.length ? ('\n' + draws.join('\n')) : '';
    return header + '\\begin{forest}\n' + body + tail + '\n\\end{forest}';
  }

  // ============================================================
  // Labelled-bracket IMPORT — the inverse of treeToBrackets.
  //
  // Grammar (STRICT: the importer builds what was written and refuses to
  // supply what was not):
  //
  //     node     := '[' LABEL ( node node? | WORD )? ']'
  //
  // Every terminal must therefore sit inside its own labelled bracket. Text
  // left bare beside a bracket, as in the partially bracketed lines a handout
  // uses, is an ERROR rather than a nameless leaf, and for a concrete reason:
  // an unlabelled leaf counts as a head under isSyntacticHead and as a
  // CONTENTFUL GOVERNOR under isContentfulGovernor, so it would silently move
  // the governing category and change the very verdicts the import exists to
  // test. A node may have one or two daughters — one because doProject really
  // does build single-daughter projections, and course trees are full of
  // them — but never three, since no operation in this program produces that.
  //
  // The result is reported, never applied: { nodes, rootId, errors, warnings },
  // with messages as i18n keys so the dialog can render them in either
  // language.
  // ============================================================

  // Uppercase letters written as Unicode small caps by the text export, and
  // Unicode subscripts, are mapped back so that the program's own output can be
  // read in again.
  var SMALLCAPS_INVERSE = (function() {
    var inv = {};
    for (var k in SMALLCAPS_MAP) if (SMALLCAPS_MAP.hasOwnProperty(k)) inv[SMALLCAPS_MAP[k]] = k;
    return inv;
  })();
  var SUBSCRIPT_INVERSE = (function() {
    var inv = {};
    for (var k in SUBSCRIPT_MAP) if (SUBSCRIPT_MAP.hasOwnProperty(k)) inv[SUBSCRIPT_MAP[k]] = k;
    return inv;
  })();

