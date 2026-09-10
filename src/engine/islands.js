  // ============================================================
  // ISLANDS THAT ARE NOT COUNTED, BUT RECOGNISED
  // ============================================================
  // Three constraints from the Ross tradition, each stated over a configuration
  // rather than over a count of crossed nodes. They are reported under their own
  // names and not attributed to any deeper principle: the handout derives them
  // from Subjacency and the CED, but the CED rests on proper government, proper
  // government rests on Minimality, and the handout's own Minimality is revised
  // two sections later. Naming what is on the page costs nothing that a later
  // revision could take back.

  // A LEFT BRANCH: the first daughter of a nominal projection when it is not the
  // head — a possessive phrase, an attributive adjective. A determiner is a head
  // and so is not one; a subject is the specifier of a clause, not of a nominal,
  // and belongs to a different constraint.
  function isLeftBranchNode(n) {
    if (!n) return false;
    var par = nodes[n.parentId];
    if (!par) return false;
    var pc = categoryLetterOf(par);
    if (!sameCategory(pc, 'N') && !sameCategory(pc, 'D')) return false;
    if ((par.children || [])[0] !== n.id) return false;
    // A TRACE IS NEVER A HEAD POSITION. A node built on the canvas often has a
    // word and no label, and a bare label reads as a head, so the trace left by
    // a moved modifier was being excluded as though it were the noun itself —
    // and the handout draws exactly that, an unlabelled t under N-bar.
    if (!n.isTrace && isSyntacticHead(n)) return false;
    // NOT A BAR LEVEL. N-bar is the first daughter of NP and is not a head, so
    // the shape alone would call it a left branch; but it is a link in the
    // projection line, not something sitting on a branch beside it.
    //
    // Two nearby tests both fail here and are worth recording. Category will not
    // separate them, since a possessive is itself nominal. Nor will asking
    // whether the node is a maximal projection: maxProjectionOf walks up through
    // same-category parents, so in [NP [NP possessive] [N-bar noun]] it reads
    // the two independent nominals as one projection line and reports the outer
    // NP for the inner one. What does separate them is the bar mark itself,
    // which is the notation's own way of saying `not a maximal projection`.
    return barLevelOfLabel(plainLabelOf(n)) !== 1;
  }

  // The left branch a node sits in, itself included. The handout's own two
  // examples both move the WHOLE modifier, and its prose says extraction FROM
  // one; covering only the prose would catch neither example, so both count.
  function leftBranchContaining(nodeId) {
    var c = nodeId;
    while (c !== null && c !== undefined && nodes[c]) {
      if (isLeftBranchNode(nodes[c])) return nodes[c];
      c = nodes[c].parentId;
    }
    return null;
  }

  function isCoordinationNode(n) {
    if (!n) return false;
    var lab = plainLabelOf(n);
    if (!lab) return false;
    var list = specialLexicon.coordinationLabels || [];
    for (var i = 0; i < list.length; i++) if (lab === String(list[i])) return true;
    return false;
  }

  // The conjunct a node sits in: walk up to the coordinate structure and take
  // the daughter we came through.
  function conjunctContaining(nodeId) {
    var c = nodeId, prev = null;
    while (c !== null && c !== undefined && nodes[c]) {
      if (isCoordinationNode(nodes[c])) return { coord: nodes[c], conjunct: prev };
      prev = nodes[c];
      c = nodes[c].parentId;
    }
    return null;
  }

  // THE CONJUNCTS of a coordinate structure: what hangs off the coordination
  // projection that is not the projection itself. Under the head analysis the
  // first conjunct is the specifier of &P and the second the complement of
  // &-bar, so the walk goes down through every skeleton node — &P, &-bar, and
  // the & head, which has no daughters and so contributes nothing — and keeps
  // whatever else it meets. The skeleton is read off the labels the reader
  // registered, as effectiveLabelOf reads it, so a coordination written with
  // ConjP or CoP is walked the same way.
  //
  // A leaf drawn with a word and no label is taken for the coordinator, not
  // for a conjunct: `and` on the canvas is often written just so, and a conjunct
  // that could host a trace has structure. An unlabelled INTERNAL node is a
  // conjunct — the reader elided the label, not the clause.
  function conjunctsOf(coordNode) {
    var out = [];
    var stems = [];
    var list = (specialLexicon && specialLexicon.coordinationLabels) || [];
    for (var si = 0; si < list.length; si++) {
      var stem = String(list[si]).replace(/P$/, '');
      if (stem) stems.push(stem);
    }
    function isSkeleton(lab) {
      for (var j = 0; j < stems.length; j++) {
        if (lab === stems[j] || lab.indexOf(stems[j]) === 0) return true;
      }
      return false;
    }
    (function walk(n) {
      var kids = n.children || [];
      for (var i = 0; i < kids.length; i++) {
        var k = nodes[kids[i]];
        if (!k) continue;
        var lab = plainLabelOf(k);
        if (lab && isSkeleton(lab)) { walk(k); continue; }
        if (!lab && k.isLeaf && !k.isTrace) continue;   // an unlabelled word: the coordinator
        out.push(k);
      }
    })(coordNode);
    return out;
  }

  // ACROSS THE BOARD. The Coordinate Structure Constraint forbids extraction
  // from ONE conjunct; a movement that leaves a trace of the same chain in
  // EVERY conjunct — `What does John like t but Mary hate t` — is not subject
  // to it. The handout uses the exemption to argue for one analysis of
  // pseudogapping; what the program takes from it is only the exemption
  // itself, which is a fact of the tree: one mover, and a trace in each
  // conjunct. Two conjuncts at least, or there is no board to move across.
  function acrossTheBoard(coordNode, group) {
    var conj = conjunctsOf(coordNode);
    if (conj.length < 2) return false;
    var keys = Object.keys(nodes);
    for (var c = 0; c < conj.length; c++) {
      var found = false;
      for (var i = 0; i < keys.length && !found; i++) {
        var o = nodes[keys[i]];
        if (o && o.isTrace && o.movementGroup === group &&
            (o.id === conj[c].id || isAncestor(conj[c].id, o.id))) found = true;
      }
      if (!found) return false;
    }
    return true;
  }

  // A MOVED CONSTITUENT the node sits inside: a member of some OTHER chain that
  // is not itself a trace, i.e. the moved element in its derived position.
  function frozenHostOf(nodeId, group) {
    var c = nodes[nodeId] ? nodes[nodeId].parentId : null;
    while (c !== null && c !== undefined && nodes[c]) {
      var h = nodes[c];
      if (h.movementGroup && h.movementGroup !== group && !h.isTrace) return h;
      c = h.parentId;
    }
    return null;
  }

