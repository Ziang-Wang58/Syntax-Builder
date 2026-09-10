  // RECONSTRUCTION. A phrase that has moved is read, for Condition A, at ANY
  // position of its chain: `Which picture of himself will John sell` is well
  // formed although John commands nothing in Spec-CP, because at the trace the
  // picture-DP is the object and John binds himself from the subject. The
  // handout puts the moved phrase back at a trace at LF and checks there;
  // the intermediate trace counts as a site too (`Which picture of himself does
  // John think that Jane will sell` is bound from the middle), and so does the
  // NP-trace inside a fronted AP (`How likely to win is John`). Reconstruction
  // RESCUES here and only rescues: it does not go looking for a site at which
  // Condition B or C would fail, because the handout grades those by how many
  // sites offend and by how deep the R-expression sits, and grading is not a
  // thing this program does.
  //
  // Sites: every trace of every moved constituent the element sits inside,
  // innermost first, and the element itself if it is what moved. Each site is
  // tried on its own; a phrase is not put back at two places at once.
  function reconstructionSitesFor(nodeId) {
    var sites = [];
    var cur = nodes[nodeId];
    while (cur) {
      if (cur.isCopy && cur.movementGroup !== undefined && cur.movementGroup !== null) {
        var keys = Object.keys(nodes);
        for (var i = 0; i < keys.length; i++) {
          var o = nodes[keys[i]];
          if (o && o.isTrace && o.id !== cur.id && o.movementGroup === cur.movementGroup) {
            sites.push({ moverId: cur.id, traceId: o.id });
          }
        }
      }
      cur = (cur.parentId === null || cur.parentId === undefined) ? null : nodes[cur.parentId];
    }
    return sites;
  }

  // Put the mover where its trace is, ask the question, put everything back.
  // The domain and binding helpers all read `nodes`, so the honest way to ask
  // "would this hold with the phrase down there" is to have it down there for
  // the duration of the question; the restore runs whatever the answer does.
  function withReconstruction(site, ask) {
    var m = nodes[site.moverId], t = nodes[site.traceId];
    if (!m || !t) return false;
    var mp = m.parentId, tp = t.parentId;
    if (mp === null || mp === undefined || tp === null || tp === undefined) return false;
    var mParent = nodes[mp], tParent = nodes[tp];
    if (!mParent || !tParent || !mParent.children || !tParent.children) return false;
    var mIdx = mParent.children.indexOf(m.id), tIdx = tParent.children.indexOf(t.id);
    if (mIdx < 0 || tIdx < 0) return false;
    mParent.children.splice(mIdx, 1);
    tParent.children[tIdx] = m.id;
    m.parentId = tp;
    t.parentId = null;
    var result = false;
    try {
      result = !!ask();
    } finally {
      tParent.children[tIdx] = t.id;
      mParent.children.splice(mIdx, 0, m.id);
      m.parentId = mp;
      t.parentId = tp;
    }
    return result;
  }

  // Condition A for this element — an anaphor, or an NP-trace — at some
  // reconstruction site. An ungoverned site has no governing category and
  // satisfies the condition vacuously, as at the surface.
  function conditionAHoldsUnderReconstruction(nodeId, isTraceNode) {
    // Off: the surface position is the only position, and the star stands.
    if (!reconstructionEnabled) return false;
    var sites = reconstructionSitesFor(nodeId);
    for (var i = 0; i < sites.length; i++) {
      var ok = withReconstruction(sites[i], function () {
        var gc = bindingDomainId(nodeId);
        if (gc === null) return true;
        return isTraceNode ? !!findChainAntecedent(nodeId, gc)
                           : !!findCoindexedCCommander(nodeId, gc);
      });
      if (ok) return true;
    }
    return false;
  }

  // Run all binding-condition checks over the current tree. Returns a list of
  // violations: { nodeId, condition: 'A'|'B'|'C', reason: <i18n key>, binderId? }
  function checkBindingConditions() {
    var violations = [];
    var keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var n = nodes[keys[i]];
      if (!n) continue;
      // Traces are checked BEFORE the nominal-type filter below. A trace is
      // never annotated by the user — it is created by movement — but an
      // NP-trace is [+anaphoric, −pronominal] by virtue of what it is
      // by virtue of what it is, so its status does not depend on annotation.
      if (n.isTrace) {
        if (!bindingCheckEnabled) continue;
        // An NP-trace patterns as an anaphor and must be bound in its
        // governing category: passivisation and
        // raising satisfy this, (31b) super-raising does not, because the
        // trace's governing category is the embedded clause, whose subject is
        // the expletive. A'-traces are variables and are left alone here.
        // So is the trace of anything that is not a nominal: an NP-trace is
        // the trace of an NP, and a fronted PP or VP leaves something else.
        if (movementKindOf(n.id) !== 'A') continue;
        if (!isNominalChain(n.id)) continue;
        var gcT = bindingDomainId(n.id);
        if (gcT !== null && !findChainAntecedent(n.id, gcT) &&
            !conditionAHoldsUnderReconstruction(n.id, true)) {
          violations.push({ nodeId: n.id, condition: 'A', reason: 'binding.violation.trace' });
        }
        continue;
      }
      // PRO belongs on the same tier as a trace, and for the same reason: it
      // is an empty category, identified by what it IS rather than by an
      // annotation, so it is recognised here rather than filtered out by the
      // nominal-type test below.
      //
      // PRO Theorem: PRO must be ungoverned. The verdict is
      // stated as the theorem itself rather than derived on screen from the
      // conflicting demands of [+anaphoric, +pronominal]; the derivation
      // belongs in the classroom.
      //
      // Under the SIMPLE minimal-clause definition there is no notion of
      // government, and therefore no PRO Theorem to state: that domain is
      // computed from clause boundaries alone and every position has one.
      // Applying Conditions A and B to PRO there would star every PRO in every
      // tree, well-formed control structures included, reporting a limitation
      // of the definition as a fault in the user's analysis. PRO is left
      // unchecked in that mode, and the legend says why.
      if (isProNode(n)) {
        if (proTheoremCheckEnabled && bindingDomainMode === 'gc') {
          var govPro = governorOf(n.id);
          if (govPro !== null) {
            violations.push({ nodeId: n.id, condition: 'PRO',
                              reason: 'binding.violation.pro', governorId: govPro });
          }
        }
        continue;
      }
      if (!bindingCheckEnabled) continue;
      if (!n.nominalType) continue;              // only user-typed nominals
      // A node needs a referential index to have binding relations. An
      // untyped-but-indexed or typed-but-unindexed node: only flag the case
      // that is meaningful. Anaphors/pronouns without an index can't be
      // evaluated (no coindexation to check), so skip silently.
      if (!n.refIndex) continue;

      if (n.nominalType === 'anaphor') {
        // Condition A: must be bound in its governing category. An UNGOVERNED
        // position has no GC → Condition A is vacuously satisfied (this is the
        // logic the PRO Theorem builds on), so we only check when a GC exists.
        var gcA = bindingDomainId(n.id);
        if (gcA !== null) {
          var binderA = findCoindexedCCommander(n.id, gcA);
          if (!binderA && !conditionAHoldsUnderReconstruction(n.id, false)) {
            violations.push({ nodeId: n.id, condition: 'A', reason: 'binding.violation.A' });
          }
        }
      } else if (n.nominalType === 'pronoun') {
        // Condition B: must be free in its governing category. No GC → free
        // vacuously, nothing to check.
        var gcB = bindingDomainId(n.id);
        if (gcB !== null) {
          var binderB = findCoindexedCCommander(n.id, gcB);
          if (binderB) {
            violations.push({ nodeId: n.id, condition: 'B', reason: 'binding.violation.B', binderId: binderB });
          }
        }
      } else if (n.nominalType === 'r-expression') {
        // Condition C: must be free everywhere (check whole tree).
        var rootC = getRoot(n.id);
        var domainC = rootC ? rootC.id : null;
        var binderC = findCoindexedCCommander(n.id, domainC);
        if (binderC) {
          violations.push({ nodeId: n.id, condition: 'C', reason: 'binding.violation.C', binderId: binderC });
        }
      }
    }
    return violations;
  }

