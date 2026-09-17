  // CASE THEORY: THE CASE FILTER.
  //
  //   *NP, if NP has phonetic content and has no Case.
  //
  // Abstract Case is structural. It is assigned under government by a head
  // that is a Case assigner, and government is what the binding engine was
  // built on: governorOf answers "which head governs this position" with
  // m-command, Minimality and the CP barrier, which is the final formulation
  // of government in the course materials. So the Case Filter is one question
  // put to that engine and a filter on the answer -- is the governor of this
  // overt nominal one of the heads that assign Case?
  //
  // WHO ASSIGNS, and nothing else:
  //   V   to what it governs: its complement, or the subject of a bare TP it
  //       takes (Exceptional Case Marking -- the tree says the clause is a TP
  //       with no CP over it, so the verb reaches in; a CP would stop it).
  //   P   to what it governs.
  //   T   finite only, and ONLY to its own specifier. Nominative goes with
  //       Spec-head agreement, so a finite T that happens to govern some other
  //       nominal -- the subject of an infinitival clause standing in its own
  //       specifier, say -- gives it nothing. A non-finite T is no governor at
  //       all: isContentfulGovernor reads the same list this does.
  //   C   only the complementizers the theory settings name as Case assigners,
  //       `for` by default, to the subject of the TP they take.
  // N and A govern and assign nothing. An empty C governs nothing, which is
  // what leaves the subject of [CP e [TP John to leave]] without Case.
  //
  // WHO NEEDS IT: an overt nominal maximal projection. PRO, little pro, a null
  // operator and a trace have no phonetic content and are exempt -- the other
  // half of the contrast the course opens with, *John to leave against PRO to
  // leave, and one call to governorOf answers both. A nominal INSIDE a nominal
  // is not judged: the NP under D is the same extended projection and shares
  // the Case of its DP, and a possessor in Spec-DP is a genitive the course
  // gives two analyses of, so the program declines rather than picks one.
  //
  // WHAT THE TREE CANNOT SAY. A raising verb drawn with a bare TP complement,
  // seems [TP John to have arrived], looks to the tree exactly like an ECM
  // verb: whether a verb assigns Case is a fact about the verb, not about the
  // shape, and the tree is read as drawn. The sentence passes. That is the
  // same principle as the Subjacency reading of ECM extraction, and it is
  // recorded with the known limits rather than patched with a verb list.
  //
  // ADJACENCY is a parameter, not a universal: English requires a governing
  // Case assigner to stand next to its assignee (*makes frequently mistakes),
  // German does not. It is a switch of its own, on by default, and applies to
  // Case assigned under government only. Nominative, assigned by Spec-head
  // agreement, is exempt -- which is what lets an adverb stand between a
  // subject and its T. The starred strings the course gives for adjacency,
  // V adverb NP, have no binary tree, and the course draws none: the check
  // reads the string, and where it speaks is on trees that CAN be drawn -- a
  // verb raised to T and no longer beside its object, or an adverb adjoined
  // to the TP an ECM verb takes.

  function isNominalLetter(cat) { return cat === 'D' || cat === 'N'; }

  // An overt nominal maximal projection, not sitting inside another nominal.
  function isCaseBearer(node) {
    if (!node) return false;
    if (!isNominalLetter(categoryLetterOf(node))) return false;
    if (isSyntacticHead(node)) return false;                          // N, D
    if (/['\u2032\u2033]\s*$/.test(plainLabelOf(node))) return false;   // N-bar, D-bar
    if (isProNode(node) || isNullOperatorNode(node)) return false;
    if (bareSymbolOf(node.label) === 'pro' || bareSymbolOf(node.word) === 'pro') return false;
    if (!hasOvertContent(node)) return false;                          // a trace, a null sign
    var par = nodes[node.parentId];
    if (par && isNominalLetter(categoryLetterOf(par))) return false;   // inside a nominal
    return true;
  }

  // Is np the specifier of the projection that head heads?
  function isSpecifierOfProjection(npId, headId) {
    var np = nodes[npId];
    if (!np) return false;
    var par = nodes[np.parentId];
    if (!par || !par.children || par.children.length < 2) return false;
    if (par.children[0] !== np.id) return false;
    return maxProjectionOf(headId) === par.id;
  }

  // A head built by head movement is read as the head inside it: a verb
  // raised to T is still the verb that assigns Accusative, and it is no
  // longer next to its object -- which is the argument the course builds on
  // adjacency, that English verbs do not raise. The trace it left is not a
  // governor, so what the government engine finds is the complex head, and
  // this looks inside it. A simple head is its own assigner.
  function assigningHeadOf(govId) {
    var gov = nodes[govId];
    if (!gov || !gov.children || !gov.children.length) return govId;
    var found = null;
    (function walk(id) {
      var n = nodes[id];
      if (!n || found !== null) return;
      if (n.isTrace) return;
      if (!n.children || !n.children.length) {
        var c = categoryLetterOf(n);
        if (c === 'V' || c === 'P') found = id;
        return;
      }
      for (var i = 0; i < n.children.length; i++) walk(n.children[i]);
    })(govId);
    return found === null ? govId : found;
  }

  // Which kind of head assigns Case to np, given its governor; null if none.
  // Nominative is asked first, of the governor as a whole: a subject in the
  // specifier of a finite T gets it from T even when a verb has raised into
  // that T. Everything else is read off the assigning head.
  function caseAssignerKind(govId, npId) {
    var gov = nodes[govId];
    if (!gov) return null;
    var cat = categoryLetterOf(gov);
    if (sameCategory(cat, 'T') && isSpecifierOfProjection(npId, govId)) return 'T';
    var head = nodes[assigningHeadOf(govId)];
    var hc = categoryLetterOf(head);
    if (hc === 'V') return 'V';
    if (hc === 'P') return 'P';
    if (hc === 'C') {
      var w = plainWordOf(head).toLowerCase();
      return (w && specialLexicon.caseComplementisers.indexOf(w) >= 0) ? 'C' : null;
    }
    return null;
  }

  // The overt leaves under a node in linear order. Children are kept in the
  // order they stand on the page, so the walk is the string.
  function overtLeavesInOrder(rootId) {
    var out = [];
    (function walk(id) {
      var n = nodes[id];
      if (!n) return;
      if (!n.children || !n.children.length) { if (hasOvertContent(n)) out.push(id); return; }
      for (var i = 0; i < n.children.length; i++) walk(n.children[i]);
    })(rootId);
    return out;
  }

  // The first overt leaf standing between the assigner and the assignee, or
  // null. Direction-free, so a head-final drawing is judged the same way. A
  // head with a null exponent has no leaf to be adjacent to, so adjacency
  // cannot be broken by it.
  function adjacencyBlockerOf(govId, npId) {
    var top = npId;
    while (nodes[top] && nodes[top].parentId !== null && nodes[top].parentId !== undefined) top = nodes[top].parentId;
    var order = overtLeavesInOrder(top), idx = {};
    for (var i = 0; i < order.length; i++) idx[order[i]] = i;
    var govLeaves = overtLeavesInOrder(govId), npLeaves = overtLeavesInOrder(npId);
    if (!govLeaves.length || !npLeaves.length) return null;
    var g = idx[govLeaves[0]], lo = idx[npLeaves[0]], hi = idx[npLeaves[npLeaves.length - 1]];
    var from, to;
    if (g < lo) { from = g + 1; to = lo - 1; }
    else if (g > hi) { from = hi + 1; to = g - 1; }
    else return null;
    return (from <= to) ? order[from] : null;
  }

  function checkCaseFilter() {
    var out = [], keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var n = nodes[keys[i]];
      if (!isCaseBearer(n)) continue;
      var govId = governorOf(n.id);
      if (govId === null || govId === undefined) {
        out.push({ nodeId: n.id, condition: 'case', reason: 'binding.violation.case.ungoverned' });
        continue;
      }
      var kind = caseAssignerKind(govId, n.id);
      if (!kind) {
        out.push({ nodeId: n.id, condition: 'case', governorId: govId,
                   reason: sameCategory(categoryLetterOf(nodes[govId]), 'T')
                     ? 'binding.violation.case.notSpecOfT'
                     : 'binding.violation.case.noAssigner' });
        continue;
      }
      // Government-assigned Case answers to adjacency where the language has
      // it; Nominative does not, being assigned by Spec-head agreement.
      if (caseAdjacencyEnabled && kind !== 'T') {
        var assigner = assigningHeadOf(govId);
        var blocker = adjacencyBlockerOf(assigner, n.id);
        if (blocker !== null) {
          out.push({ nodeId: n.id, condition: 'case', governorId: assigner, blockerId: blocker,
                     reason: 'binding.violation.case.adjacency' });
        }
      }
    }
    return out;
  }
