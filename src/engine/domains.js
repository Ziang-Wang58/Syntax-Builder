  function setLocalityFramework(m) {
    if (m !== 'bounding' && m !== 'barriers') return;
    localityFramework = m;
    try { localStorage.setItem(LOCALITY_FRAMEWORK_KEY, m); } catch (e) {}
    if (typeof render === 'function') render();
  }

  var BINDING_MODE_KEY = 'merge.bindingDomainMode.v1';
  var bindingDomainMode = (function() {
    try {
      var v = localStorage.getItem(BINDING_MODE_KEY);
      if (v === 'simple' || v === 'gc') return v;
    } catch (e) {}
    return 'simple';
  })();
  function setBindingDomainMode(m) {
    if (m !== 'simple' && m !== 'gc') return;
    bindingDomainMode = m;
    try { localStorage.setItem(BINDING_MODE_KEY, m); } catch (e) {}
    if (typeof render === 'function') render();
  }

  // Simple (intro) binding domain: the minimal clause node containing the
  // element. Always returns a node id (never null) — under this definition
  // every element has a domain, since there is no governor requirement.
  function simpleBindingDomainId(nodeId) {
    var cur = nodes[nodeId];
    var pid = cur ? cur.parentId : null;
    var rootFallback = nodeId;
    while (pid !== null && pid !== undefined) {
      rootFallback = pid;
      if (isClauseNode(nodes[pid])) return pid;
      pid = nodes[pid] ? nodes[pid].parentId : null;
    }
    return rootFallback;   // no clause found → whole tree
  }

  // The locality domain under the CURRENT mode. Returns a node id, or null
  // when the position is ungoverned (only possible in 'gc' mode).
  function bindingDomainId(nodeId) {
    return (bindingDomainMode === 'simple')
      ? simpleBindingDomainId(nodeId)
      : governingCategoryId(nodeId);
  }

  // Is there a node coindexed with `nodeId` that c-commands it, within the
  // subtree rooted at `domainId` (for A/B) or anywhere (for C, pass root)?
  // Returns the binder's id, or null.
  // ONE LETTER, ONE INDEX. The two numbering systems share a letter pool, and
  // the note above collectUsedIndices states the consequence: within one tree a
  // letter belongs to at most one of them, so `i` is never ambiguous. The
  // binding checks had not been reading it that way — they compared refIndex
  // only, so a phrase whose subscript came from its chain was coindexed with
  // nothing, and a tree showing who-i, John-i and t-i reported no violation
  // while displaying three identical subscripts.
  //
  // A chain index IS a referential index in every notation this program is
  // modelled on: the handout writes who-i with t-i below it and John-i beside
  // it, one letter doing both jobs. Reading the letter is reading what is on
  // screen, which is the thing a reader is judging by.
  //
  // refIndex wins where both are present, because a hand-set index is a
  // statement about reference and a chain index is a by-product of drawing a
  // movement.
  function bindingIndexOf(node) {
    if (!node) return null;
    return node.refIndex || node.movementGroup || null;
  }

  function findCoindexedCCommander(nodeId, domainId) {
    var node = nodes[nodeId];
    if (!node || !node.refIndex) return null;
    // THE TRACE IS PREFERRED WHERE BOTH WOULD DO. A moved quantifier and the
    // trace it left are coindexed and both may c-command a pronoun, so a scan
    // that takes the first match returns whichever the node table happened to
    // hold first — and it kept returning the quantifier. That is the one member
    // of the chain that cannot be doing the binding: in its landing position it
    // is an operator, and the constraint on bound anaphora is stated in terms of
    // the TRACE, which is the argument position. Naming the wrong one gives a
    // reader a relation drawn from a place the theory says it cannot come from.
    var keys = Object.keys(nodes);
    var fallback = null;
    for (var i = 0; i < keys.length; i++) {
      var other = nodes[keys[i]];
      if (!other || other.id === node.id) continue;
      if (bindingIndexOf(other) !== bindingIndexOf(node)) continue;   // must be coindexed
      // The binder must sit within the domain we're checking.
      if (domainId !== undefined && domainId !== null && !isAncestor(domainId, other.id)) continue;
      if (!cCommands(other.id, node.id)) continue;
      // BINDING IS A-BINDING. An operator in Spec-CP is coindexed and
      // c-commands, and binds nothing for Conditions A, B and C: a pronoun
      // under it is still A-free, an anaphor under it is still unbound. The
      // position is read the way the improper-movement check reads it. This
      // was unreachable while a subject under a raised T had no governor and
      // so no governing category; the complex C governs it now.
      if (landingKindOf(other.id) === 'A-bar') continue;
      if (other.isTrace) return other.id;
      if (fallback === null) fallback = other.id;
    }
    return fallback;
  }

  // The antecedent of a trace is the other end of its movement chain. Chain
  // members share a movementGroup — the subscript shown on the tree — rather
  // than a referential index, so binding for a trace is checked against that.
  function findChainAntecedent(traceId, domainId) {
    var t = nodes[traceId];
    if (!t || !t.isTrace) return null;
    if (t.movementGroup === undefined || t.movementGroup === null) return null;
    // An INTERMEDIATE TRACE is a legitimate antecedent. It was skipped, so the
    // only candidate was the topmost copy, and a chain that passes through a
    // landing site inside the domain was reported unbound because its highest
    // member sits outside. In a phrase raised to an ECM subject position and
    // then to Spec-CP, the base trace is bound by the ECM-position trace, which
    // is the subject of the very clause that is its governing category — the
    // chain is well formed, and calling it unbound looks past the member that
    // binds it.
    //
    // Candidates are taken NEAREST FIRST, since what binds a trace is the next
    // member up, not whichever member happens to be found first.
    var keys = Object.keys(nodes), cands = [];
    for (var i = 0; i < keys.length; i++) {
      var o = nodes[keys[i]];
      if (!o || o.id === traceId) continue;
      if (o.movementGroup !== t.movementGroup) continue;
      if (domainId !== undefined && domainId !== null &&
          domainId !== o.id && !isAncestor(domainId, o.id)) continue;
      if (cCommands(o.id, traceId)) cands.push(o.id);
    }
    if (!cands.length) return null;
    cands.sort(function(a, b) { return depthOf(b) - depthOf(a); });   // deepest first
    return cands[0];
  }

