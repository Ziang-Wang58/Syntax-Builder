  // m-command: a m-commands b iff a's maximal projection dominates b, and
  // neither dominates the other. Contrast c-command, which uses the first
  // branching node instead of the maximal projection.
  //
  // THIS IS DETERMINATE FOR A HEAD AND FOR A BAR LEVEL, AND ONLY FOR THOSE.
  // The sources word the definition differently — the smallest maximal
  // projection CONTAINING a, or every maximal projection DOMINATING a — and
  // the two agree everywhere except on a node that is itself a maximal
  // projection, where the first makes VP its own domain (so it m-commands
  // nothing) and the second sends it one projection up. Nothing in the
  // literature settles which, because nothing needs it: m-command exists to
  // define government, and a governor is always a head.
  //
  // So the program does not pick. It answers for the two cases that are
  // settled and declines the third; see mcommandProbeEligible. Picking would
  // put a made-up answer on screen in the one place a reader has no way of
  // knowing it was made up.
  function mCommands(aId, bId) {
    if (aId === bId) return false;
    if (isAncestor(aId, bId) || isAncestor(bId, aId)) return false;
    return isAncestor(maxProjectionOf(aId), bId);
  }

  // A node can be probed for its m-command domain unless it is itself a
  // maximal projection — exactly the case the definitions disagree about. A
  // head and a bar level both have some larger XP above them, and every source
  // gives the same answer for both.
  function mcommandProbeEligible(nodeId) {
    if (!nodes[nodeId]) return false;
    return maxProjectionOf(nodeId) !== nodeId;
  }

  // Is this node an X° head position (word-level category)?
  function isSyntacticHead(node) {
    if (!node) return false;
    var isLeaf = !node.children || node.children.length === 0;
    if (!isLeaf && !node.isHead) return false;     // adjunction wrappers keep isHead
    if (!isLeaf && node.isHead) return true;       // complex X° via adjunction
    var plain = stripZeroMarks(plainLabelOf(node));
    // A leaf whose label carries a prime or trailing P is not a head position.
    // U+2033 DOUBLE PRIME counts: it is how a second bar level is often typed,
    // and X″ must not be read as a category of its own.
    if (/['′″]$/.test(plain)) return false;
    if (plain.length > 1 && /P$/.test(plain)) return false;
    return true;
  }

  // Governor qualification: a CONTENTFUL head (see block comment above).
  // Lexical heads: contentful by nature, so a null exponent does not stop them
  // governing. Everything else functional must carry content (see below).
  var LEXICAL_CATEGORIES = ['V', 'N', 'A', 'Adj', 'P', 'Adv'];
  // The words a complex head carries: those of the heads adjoined inside it,
  // traces and null signs left out. [v V+v] with the verb raised into it has
  // the verb's word, and [C T+C] with a finite auxiliary has the auxiliary's.
  function contentWordsOf(node) {
    var out = [];
    (function walk(id) {
      var n = nodes[id];
      if (!n || n.isTrace) return;
      if (!n.children || !n.children.length) {
        var w = plainWordOf(n);
        if (w && w !== '∅' && w !== 'Ø' && w !== 'e') out.push(w);
        return;
      }
      for (var i = 0; i < n.children.length; i++) walk(n.children[i]);
    })(node.id);
    return out.join(' ');
  }
  function isContentfulGovernor(node) {
    if (!isSyntacticHead(node)) return false;
    if (node.isTrace) return false;                // a vacated head does not govern
    var cat = categoryLetterOf(node);
    var word = plainWordOf(node);
    // A complex head built by head movement has no word of its own; what it
    // carries is the heads inside it, and an empty shell around a raised verb
    // is not an empty head.
    if (!word && node.children && node.children.length) word = contentWordsOf(node);
    var isEmptyWord = (!word || word === '∅' || word === 'Ø' || word === 'e');
    if (sameCategory(cat, 'T')) {
      // Non-finite T items (from the special lexicon) lack AGR → not governors.
      // An empty/∅ T is treated as FINITE by default (English finite T is often
      // drawn as ∅ with features) — the user asked for this auto-inference.
      if (!isEmptyWord && specialLexicon.nonfiniteT.indexOf(word.toLowerCase()) >= 0) return false;
      return true;
    }
    // LEXICAL heads are contentful by nature — they theta-mark their
    // complements — so they govern even when drawn with a null exponent.
    if (LEXICAL_CATEGORIES.indexOf(cat) >= 0) return true;
    // Any other FUNCTIONAL head (C, D, Num, Deg …) governs only if it actually
    // carries something. An empty C° is the familiar case, but the same holds
    // of an empty D°: the standard analysis takes the governor of such a possessor
    // in [DP her [D' [D ∅] [NP photo of him]]] to be the matrix V-likes, not
    // that null D — which is why the governing category comes out as the root
    // IP (subject John) and Condition B is satisfied. Finite T is exempt above
    // because it governs via AGR even with a null exponent.
    return !isEmptyWord;
  }

  // CP is a barrier: government from outside a CP into it is blocked. A bare
  // IP/TP is NOT a barrier (ECM). g is blocked from governing a iff some CP
  // dominates a but does not dominate g.
  function cpBlocksGovernment(govId, targetId) {
    var cur = nodes[targetId] ? nodes[targetId].parentId : null;
    while (cur !== null && cur !== undefined && nodes[cur]) {
      if (categoryLetterOf(nodes[cur]) === 'C' &&
          plainLabelOf(nodes[cur]).replace(/['′°]/g, '') === 'CP') {
        if (!isAncestor(cur, govId) && cur !== govId) return true;
      }
      cur = nodes[cur].parentId;
    }
    return false;
  }

  // The smallest node dominating BOTH ids, or null if they are in different
  // trees. Used as the closeness measure for Minimality (see governorOf).
  function lowestCommonNode(aId, bId) {
    var seen = {}, cur = aId;
    while (cur !== null && cur !== undefined && nodes[cur]) { seen[cur] = true; cur = nodes[cur].parentId; }
    cur = bId;
    while (cur !== null && cur !== undefined && nodes[cur]) {
      if (seen[cur]) return cur;
      cur = nodes[cur].parentId;
    }
    return null;
  }

  // The governor of a node: among all contentful heads that m-command it and
  // are not blocked by a CP barrier, pick the CLOSEST one (Minimality). Two
  // successive tests are applied:
  //   (i) a candidate is eliminated if another candidate's maximal projection
  //       is properly contained in its own (the smaller projection is closer);
  //  (ii) heads inside ONE extended projection share a maximal projection, so
  //       test (i) cannot separate them: maxProjectionOf walks up through every
  //       same-category node, so an auxiliary and the main verb of one VP shell
  //       both come out with that shell as their maximal projection. They are
  //       ranked instead by structural closeness — the governor is the
  //       candidate whose smallest constituent containing alpha is smallest.
  //       Without this, [VP was [V' [V' sacked PRO] [PP by the coach]]] made the
  //       AUXILIARY the governor of the object position in a passive, and
  //       likewise `is` rather than `believed` in the passivisation case (30).
  //       The verdict was unaffected there — both candidates sit in the same
  //       clause, so the governing category is the same either way — but the
  //       head named in the message and highlighted on the canvas was wrong.
  // Returns the governor's id, or null if the position is UNGOVERNED.
  function governorOf(nodeId) {
    if (!nodes[nodeId]) return null;
    var cands = [];
    var keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var n = nodes[keys[i]];
      if (!n) continue;
      if (!isContentfulGovernor(n)) continue;
      if (!mCommands(n.id, nodeId)) continue;
      if (cpBlocksGovernment(n.id, nodeId)) continue;
      cands.push(n.id);
    }
    if (!cands.length) return null;
    // Minimality: drop any candidate whose max projection properly contains
    // another candidate's max projection.
    var survivors = [];
    for (var a = 0; a < cands.length; a++) {
      var Ma = maxProjectionOf(cands[a]);
      var beaten = false;
      for (var b = 0; b < cands.length; b++) {
        if (a === b) continue;
        var Mb = maxProjectionOf(cands[b]);
        if (Mb !== Ma && isAncestor(Ma, Mb)) { beaten = true; break; }
      }
      if (!beaten) survivors.push(cands[a]);
    }
    if (!survivors.length) survivors = cands;
    if (survivors.length < 2) return survivors[0];
    // Second test: rank the remaining candidates by structural closeness.
    var closest = [];
    for (var c = 0; c < survivors.length; c++) {
      var Jc = lowestCommonNode(survivors[c], nodeId), lost = false;
      for (var d = 0; d < survivors.length; d++) {
        if (c === d) continue;
        var Jd = lowestCommonNode(survivors[d], nodeId);
        if (Jd !== null && Jc !== null && Jd !== Jc && isAncestor(Jc, Jd)) { lost = true; break; }
      }
      if (!lost) closest.push(survivors[c]);
    }
    return closest.length ? closest[0] : survivors[0];
  }

  // Name a head the customary way — category plus its word, "V-blame",
  // "C-for", "P-about" — for use in messages that have to say WHICH head
  // governs a position.
  function governorDisplayName(node) {
    if (!node) return '?';
    var cat = categoryLetterOf(node);
    var w = String(node.word || '').replace(/<[^>]*>/g, '').trim();
    if (w === '∅' || w === 'Ø' || w === 'e') w = '';
    if (cat && w) return cat + '-' + w;
    return w || cat || plainLabelOf(node) || '?';
  }

  // Is this node a specifier-SUBJECT in the binding-theory sense: the Spec of
  // IP/TP (clausal subject) or the Spec of DP/NP (a possessor)? X-bar shape:
  // parent is the XP, the sister is the X' bar level.
  function isSpecifierSubject(nodeId) {
    var n = nodes[nodeId];
    if (!n || n.parentId === null || n.parentId === undefined) return false;
    var parent = nodes[n.parentId];
    if (!parent || !parent.children || parent.children.length < 2) return false;
    var pcat = categoryLetterOf(parent);
    var isSubjHost = sameCategory(pcat, 'T') || pcat === 'D' || pcat === 'N';
    if (!isSubjHost) return false;
    // Inside a nominal (Spec-DP / Spec-NP) only a POSSESSOR counts as the
    // subject, and a possessor is itself a nominal phrase. A numeral or
    // quantifier specifier (NumP "two", QP) occupies the same slot but is a
    // modifier — without this it gets mistaken for the nominal's subject.
    if (pcat === 'D' || pcat === 'N') {
      var scat = categoryLetterOf(nodes[nodeId]);
      if (scat !== 'D' && scat !== 'N') return false;
    }
    // Parent must be the maximal projection (an XP, not a bar level).
    var pPlain = plainLabelOf(parent).replace(/[°]/g, '');
    if (/['′]$/.test(pPlain)) return false;
    // The sister must be the same-category bar level (X').
    for (var i = 0; i < parent.children.length; i++) {
      var sibId = parent.children[i];
      if (sibId === nodeId) continue;
      var sib = nodes[sibId];
      if (!sib) continue;
      var sibPlain = plainLabelOf(sib);
      if (/['′]$/.test(sibPlain.replace(/[°]/g, '')) &&
          sameCategory(categoryLetterOf(sib), pcat)) {
        return true;
      }
    }
    return false;
  }
  // The SUBJECT of a domain is the domain's OWN specifier — that is what the
  // textbook means by "the closest subject to alpha". In every established case the
  // subject is the specifier of whichever domain turns out to be the GC:
  // (9a) root IP → "the two managers"; (10a) embedded IP → "the secretaries";
  // (12b) DP → "the president's"; (8a) embedded IP → the anaphor itself.
  // Scanning the whole domain instead would wrongly pick a specifier buried
  // inside another phrase (e.g. NumP "two" inside the subject DP).
  function specifierSubjectOf(domainId) {
    var d = nodes[domainId];
    if (!d || !d.children || d.children.length < 2) return null;
    for (var i = 0; i < d.children.length; i++) {
      if (isSpecifierSubject(d.children[i])) return d.children[i];
    }
    return null;
  }
  function domainContainsSubject(domainId) {
    return specifierSubjectOf(domainId) !== null;
  }

  function isGCDomainCandidate(node) {
    if (!node) return false;
    var plain = stripZeroMarks(plainLabelOf(node));
    if (!plain || /['′]$/.test(plain)) return false;
    if (plain === 'S') return true;
    var cat = categoryLetterOf(node);
    var isPhrase = plain.length > 1 && /P$/.test(plain);
    if (!isPhrase) return false;
    return sameCategory(cat, 'T') || cat === 'C' || cat === 'D' || cat === 'N';
  }

  // The subject ingredient shown for alpha: the specifier of alpha's GC.
  function closestSubjectInDomain(probeId, domainId) {
    if (domainId === null || domainId === undefined || !nodes[domainId]) return null;
    return specifierSubjectOf(domainId);
  }

  // Governing Category of `nodeId` (textbook three-ingredient definition):
  // walk up the ancestor chain; the GC is the FIRST maximal projection that
  // (i) dominates the node, (ii) dominates its governor, (iii) contains a
  // subject. Returns the domain node's id, or null if the position is
  // UNGOVERNED (no governor → no GC → Conditions A/B are vacuously satisfied;
  // this is exactly what the PRO Theorem exploits).
  function governingCategoryId(nodeId) {
    var cur = nodes[nodeId];
    if (!cur) return null;
    var gov = governorOf(nodeId);
    if (gov === null) return null;                 // ungoverned → no GC
    var pid = cur.parentId;
    var rootFallback = nodeId;
    while (pid !== null && pid !== undefined && nodes[pid]) {
      rootFallback = pid;
      var d = nodes[pid];
      if (isGCDomainCandidate(d) &&
          isAncestor(pid, gov) &&
          domainContainsSubject(pid)) {
        return pid;
      }
      pid = d.parentId;
    }
    return domainRootFallbackAllowed() ? rootFallback : null;   // degrade gracefully: whole tree, or nothing yet
  }

  // ============================================================
  // Binding-domain MODE: which definition of the locality domain to use.
  //
  //   'simple' — the introductory-course rule: the minimal CLAUSE (TP/IP/CP/S)
  //              containing the element. No governor, no subject requirement.
  //              This is a teaching simplification, and it is *meant* to break
  //              on the picture-DP data and on ECM —
  //              those failures are exactly what motivates the GB definition.
  //   'gc'     — the GB Governing Category: minimal domain containing the
  //              element, its GOVERNOR, and a SUBJECT (Chomsky 1981).
  //
  // The mode drives BOTH the on-canvas domain overlay AND the Condition
  // A/B/C checker, so the highlight and the verdict can never disagree.
  // ============================================================
  // WHICH ACCOUNT OF LOCALITY IS IN FORCE. Lecture 8 states Subjacency over
  // bounding nodes and the ECP over antecedent government blocked by a closer
  // potential governor; Lecture 9 section 5 restates both over barriers, and
  // says so in as many words — Subjacency with `barrier` written in place of
  // `bounding node`, government blocked by one barrier. The CED comes with
  // them: the handout notes that a Blocking Category recaptures it, so under
  // barriers it is not a separate statement.
  //
  // A MODE AND NOT TWO SWITCHES. These are two accounts of one set of facts, so
  // running both would report a sentence as violating Subjacency twice — under
  // two theories that disagree about the count. The alternative considered was
  // to leave both switchable and have one silently turn the other off, which is
  // the same exclusivity with the reason hidden: a reader would find checks they
  // had enabled quietly disabled, and turning the new one off again would leave
  // no way to say what should come back. A mode puts the choice where it can be
  // seen and makes it reversible without remembering anything.
  //
  // The binding domain is already offered this way, gc against simple, with a
  // regression section asserting the two diverge where the handout says they do.
  // This follows that.
  var LOCALITY_FRAMEWORK_KEY = 'merge.syntaxtree.localityFramework.v1';
  var localityFramework = (function() {
    try {
      var v = localStorage.getItem(LOCALITY_FRAMEWORK_KEY);
      if (v === 'bounding' || v === 'barriers') return v;
    } catch (e) {}
    return 'bounding';   // Lecture 8, and what every existing tree was judged by
  })();
