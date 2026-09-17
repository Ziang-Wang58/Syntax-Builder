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

  // A POSITION THE FILTER DOES NOT JUDGE. A nominal inside a nominal is the
  // same extended projection as its DP, or a possessor in Spec-DP, whose
  // genitive the course gives two analyses of. A conjunct takes its Case
  // with the coordination as a whole -- the coordination is what the verb
  // governs, and a conjunction assigns nothing. Asked of a nominal itself and
  // of every position in its chain: a possessor or a conjunct that moved to
  // Spec-CP is not judged either, since where it began is not.
  function insideCoordination(node) {
    var par = node ? nodes[node.parentId] : null;
    if (!par) return false;
    if (isCoordinationNode(par)) return true;
    var list = specialLexicon.coordinationLabels || [], pc = categoryLetterOf(par);
    for (var i = 0; i < list.length; i++) if (pc && sameCategory(pc, categoryLetterOf({ label: String(list[i]) }))) return true;
    return false;
  }
  function unjudgedPosition(node) {
    if (!node) return true;
    var par = nodes[node.parentId];
    if (par && isNominalLetter(categoryLetterOf(par))) return true;   // inside a nominal
    return insideCoordination(node);
  }
  // Is there a clause above this node at all? The Case Filter is a
  // condition on sentences; a VP or a DP drawn on its own for an exercise
  // in phrase structure has no T to give a subject Nominative and no verb
  // above to govern an object, and judging it reports the exercise.
  function underClause(node) {
    var cur = node ? nodes[node.parentId] : null;
    while (cur) {
      var c = categoryLetterOf(cur);
      if (sameCategory(c, 'T') || c === 'C') return true;
      cur = nodes[cur.parentId];
    }
    return false;
  }

  // An overt nominal maximal projection under a clause, in a judged position.
  function isCaseBearer(node) {
    if (!node) return false;
    if (!isNominalLetter(categoryLetterOf(node))) return false;
    // A nominal that is a whole tree is a fragment drawn on its own: there is
    // no clause above it to assign anything, and nothing to judge.
    if (node.parentId === null || node.parentId === undefined) return false;
    if (!underClause(node)) return false;
    if (isSyntacticHead(node)) return false;                          // N, D
    if (/['\u2032\u2033]\s*$/.test(plainLabelOf(node))) return false;   // N-bar, D-bar
    if (isProNode(node) || isNullOperatorNode(node)) return false;
    if (bareSymbolOf(node.label) === 'pro' || bareSymbolOf(node.word) === 'pro') return false;
    if (!hasOvertContent(node)) return false;                          // a trace, a null sign
    if (unjudgedPosition(node)) return false;
    return true;
  }

  // The member of a chain that moved: the one that is not a trace.
  function chainMoverOf(node) {
    if (!node || !node.movementGroup) return null;
    var keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var o = nodes[keys[i]];
      if (o && !o.isTrace && o.movementGroup === node.movementGroup) return o;
    }
    return null;
  }

  // The head of a projection: down the spine to the X-zero, which may be a
  // complex head or a trace.
  function headOfProjection(xpId) {
    var cur = nodes[xpId];
    var cat = cur ? categoryLetterOf(cur) : '';
    var guard = 0;
    while (cur && cur.children && cur.children.length && guard++ < 64) {
      var next = null;
      for (var i = 0; i < cur.children.length; i++) {
        var k = nodes[cur.children[i]];
        if (k && sameCategory(categoryLetterOf(k), cat)) { next = k; if (isSyntacticHead(k)) return k; }
      }
      if (!next) return null;
      cur = next;
    }
    return cur && isSyntacticHead(cur) ? cur : null;
  }

  // Is this T head finite? An empty T is finite by default, as everywhere
  // in the engine; a T that has raised to C answers through its trace, since
  // finiteness is a fact about the chain and not about the position.
  function isFiniteTHead(node) {
    if (!node) return false;
    if (node.isTrace) { var m = chainMoverOf(node); return m ? isFiniteTHead(m) : true; }
    var w = plainWordOf(node);
    if (!w && node.children && node.children.length) w = contentWordsOf(node);
    var words = w.toLowerCase().split(/\s+/);
    for (var i = 0; i < words.length; i++) {
      if (words[i] && specialLexicon.nonfiniteT.indexOf(words[i]) >= 0) return false;
    }
    return true;
  }

  // NOMINATIVE IS SPEC-HEAD AGREEMENT, NOT GOVERNMENT. The course offers two
  // readings of an adverb between subject and T; the program took the second,
  // that Nominative comes by agreement between T and its specifier, and so
  // it is asked here directly, of the position, and never of governorOf:
  // a T that raised to C leaves a trace that governs nothing, and the
  // subject of that question still has its Nominative.
  function isSpecOfFiniteTP(npId) {
    var np = nodes[npId];
    if (!np) return false;
    var par = nodes[np.parentId];
    if (!par || !par.children || par.children.length < 2) return false;
    if (par.children[0] !== np.id) return false;
    if (!sameCategory(categoryLetterOf(par), 'T')) return false;
    return isFiniteTHead(headOfProjection(par.id));
  }

  // A head built by head movement is read as the head inside it: a verb
  // raised to T is still the verb that assigns Accusative, and it is no
  // longer next to its object -- which is the argument the course builds on
  // adjacency, that English verbs do not raise. The trace it left is not a
  // governor, so what the government engine finds is the complex head, and
  // this looks inside it. A simple head is its own assigner.
  function assigningHeadOf(govId) {
    var gov = nodes[govId];
    // The governor found may be one piece of a complex head -- the finite
    // affix beside the raised verb, whose projection reaches the object as
    // well -- so the head is read from the outermost complex head it sits in.
    while (gov && nodes[gov.parentId] && isSyntacticHead(nodes[gov.parentId]) && (nodes[gov.parentId].children || []).length) {
      gov = nodes[gov.parentId]; govId = gov.id;
    }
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

  // Which kind of head assigns Case under government to np, given its
  // governor; null if none. T is not among them: Nominative is Spec-head
  // agreement and is asked before this (isSpecOfFiniteTP), so a finite T
  // that merely governs some other nominal gives it nothing.
  function caseAssignerKind(govId, npId) {
    var gov = nodes[govId];
    if (!gov) return null;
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
    // Measured from the assigner's leaf NEAREST the nominal: a raised verb
    // and its affix are one head, and the affix between them is no blocker.
    var gFirst = idx[govLeaves[0]], gLast = idx[govLeaves[govLeaves.length - 1]];
    var lo = idx[npLeaves[0]], hi = idx[npLeaves[npLeaves.length - 1]];
    var from, to;
    if (gLast < lo) { from = gLast + 1; to = lo - 1; }
    else if (gFirst > hi) { from = hi + 1; to = gFirst - 1; }
    else return null;
    return (from <= to) ? order[from] : null;
  }

  // The traces of a nominal's chain, shallowest first, so the last is the
  // base position, where the nominal is an argument.
  function chainTracePositions(node) {
    if (!node || !node.movementGroup) return [];
    var out = [], keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var o = nodes[keys[i]];
      if (o && o.isTrace && o.movementGroup === node.movementGroup && o.id !== node.id) out.push(o.id);
    }
    function depth(id) { var d = 0, cur = nodes[id]; while (cur && cur.parentId !== null && cur.parentId !== undefined) { cur = nodes[cur.parentId]; d++; } return d; }
    out.sort(function (a, b) { return depth(a) - depth(b); });
    return out;
  }

  // Does this position get Case, and if not, why not. `overt` says the
  // nominal itself stands here, so adjacency can be measured; a trace has
  // no leaf to be adjacent to.
  function caseStatusAt(posId, overt) {
    if (isSpecOfFiniteTP(posId)) return { kind: 'T' };
    var govId = governorOf(posId);
    if (govId === null || govId === undefined) return { reason: 'ungoverned' };
    var kind = caseAssignerKind(govId, posId);
    if (!kind) {
      return { reason: sameCategory(categoryLetterOf(nodes[govId]), 'T') ? 'notSpecOfT' : 'noAssigner', governorId: govId };
    }
    var assigner = assigningHeadOf(govId);
    // Government-assigned Case answers to adjacency where the language has
    // it; Nominative does not, being assigned by Spec-head agreement.
    if (overt && caseAdjacencyEnabled && kind !== 'T') {
      var blocker = adjacencyBlockerOf(assigner, posId);
      if (blocker !== null) return { reason: 'adjacency', governorId: assigner, blockerId: blocker };
    }
    return { kind: kind, governorId: assigner };
  }

  // THE FILTER IS ON THE CHAIN. A nominal that moved has one Case for the
  // whole chain: a wh-phrase in Spec-CP has none there and was assigned it
  // where it began, and a passive subject has none where it began and gets
  // Nominative where it landed. So every position is asked, the nominal's
  // own first, and one that gets Case is enough. When none does, the report
  // stands on the nominal and gives the base position's reason, since that
  // is where it is an argument.
  function checkCaseFilter() {
    var out = [], keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var n = nodes[keys[i]];
      if (!isCaseBearer(n)) continue;
      var own = caseStatusAt(n.id, true);
      if (own.kind) continue;
      var traces = chainTracePositions(n), got = false, base = own;
      for (var j = 0; j < traces.length; j++) {
        if (unjudgedPosition(nodes[traces[j]])) { got = true; break; }   // a possessor, a conjunct: not judged
        var st = caseStatusAt(traces[j], false);
        if (st.kind) { got = true; break; }
        base = st;
      }
      if (got) continue;
      out.push({ nodeId: n.id, condition: 'case', reason: 'binding.violation.case.' + base.reason,
                 governorId: base.governorId, blockerId: base.blockerId });
    }
    return out;
  }
