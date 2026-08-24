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

