  // ============================================================
  // THE EMPTY CATEGORY PRINCIPLE
  // ============================================================
  // A wh-trace must be PROPERLY GOVERNED, which is theta-government or
  // antecedent-government. Two routes; one is enough.
  //
  // THETA-GOVERNMENT IS BEING THE COMPLEMENT OF A HEAD. The handout draws the
  // three positions and gives each its reason: an object is governed by the verb
  // and gets a theta role from it, so it is theta-governed; a subject in Spec-TP
  // gets a theta role but the verb does not govern it, being outside VP; an
  // adjunct is governed but gets no theta role. Only the complement has both,
  // and complement-hood is on the page. No lexicon of theta grids is needed for
  // this, which is why the ECP turned out far lighter than first estimated.
  //
  // This is why an object trace is never an ECP violation and a subject or
  // adjunct trace lives or dies by its antecedent — the left/right split of the
  // handout's own table, and the reason an object extracted from a weak island
  // is merely marginal while a subject or adjunct is out.
  function isComplementOfHead(nodeId) {
    var n = nodes[nodeId];
    if (!n) return false;
    var par = nodes[n.parentId];
    if (!par) return false;
    var kids = par.children || [];
    if (kids.length < 2) return false;
    if (kids[0] === n.id) return false;              // a specifier is not a complement
    for (var i = 0; i < kids.length; i++) {
      if (kids[i] !== n.id && nodes[kids[i]] && isSyntacticHead(nodes[kids[i]])) return true;
    }
    return false;                                    // sister is a phrase: adjoined
  }

  // Proper government, and WHY — the reason is what a reader needs, since the
  // two routes fail for different reasons and the message should say which.
  function properGovernmentOf(traceId, group) {
    if (isComplementOfHead(traceId)) return { ok: true, via: 'theta' };
    var chain = chainLandingKinds(group);
    if (chain) {
      for (var i = 0; i < chain.length - 1; i++) {
        if (chain[i].node.id !== traceId) continue;
        var up = chain[i + 1].node;
        if (antecedentGoverns(up.id, traceId)) return { ok: true, via: 'antecedent' };
        // BARRIERS FIRST, AND UNDER BARRIERS ONLY BARRIERS. Relativized minimality
        // is Rizzi 1990 and belongs to the account Lecture 8 states; Barriers is
        // 1986 and has no interveners in it. Section 5.2.3 makes the point
        // plainly: the wh-island is explained there exactly as the adjunct island
        // is — the trace cannot be antecedent-governed because the government
        // crosses one barrier, CP2 — and the wh-phrase sitting in Spec-CP2 is
        // never mentioned. It is the inherited barrierhood that does the work.
        //
        // Reporting the intervener there attributed the fact to the mechanism of
        // the other framework, in a mode chosen to state this one.
        // BARRIERS FIRST, THEN MINIMALITY — BOTH BELONG TO THIS FRAMEWORK. The
        // build before this removed the intervener test from barrier mode on the
        // grounds that relativized minimality is Rizzi 1990 and Barriers is 1986.
        // Barriers has a minimality condition of its own, and §5.2.5 turns on it:
        // the intermediate trace cannot be antecedent-governed by when because
        // the noun head governs into CP2 and is a closer governor for it. So the
        // two coexist, and removing one because it resembled a later theory threw
        // away a mechanism the handout uses on the facing page.
        //
        // Barriers are asked first because §5.2.3 explains the wh-island that way
        // even though an intervener is available there.
        if (localityFramework === 'barriers') {
          var bars = collapseExtendedProjections(
            crossedBarriers(traceId, commandingPositionOf(up.id)));
          if (bars.length) {
            return { ok: false, via: null, blockerId: bars[0].id, blockedBy: 'barrier' };
          }
        }
        var blockers = typedInterveners(up.id, traceId);
        if (blockers.length) {
          return { ok: false, via: null, blockerId: blockers[0].id, blockedBy: 'intervener' };
        }
        // THE BARRIER IS THE BLOCKER, and naming it is the point. Under bounding
        // nodes the only thing that can stop antecedent government is a closer
        // potential governor, so this asked for one and reported null when there
        // was none. Barriers gives a second way to fail, and the first attempt at
        // showing it recorded that the TRACE had failed and left the barrier
        // itself unmarked — a legend saying government crossed a barrier without
        // saying which, on a tree where nothing was coloured.
        //
        // A barrier is what stood in the way, so it goes in the same field. Every
        // consumer then works unchanged: the node is coloured, the legend gets
        // its row, and the notice can name it.
        return { ok: false, via: null, blockerId: null };
      }
    }
    return { ok: false, via: null, blockerId: null };
  }

  // THE HEAD MOVEMENT CONSTRAINT (Travis 1984). Head movement proceeds strictly
  // cyclically: a head may not move over another head.
  //
  // IT IS NOT A PRIMITIVE, and the handout is explicit about that — it DERIVES
  // from the ECP. In *Have you could done such a thing, the trace of `have` is
  // separated from its antecedent by the intervening head `could`, which is a
  // closer governor, so by minimality it blocks antecedent-government and the
  // trace is not properly governed. Nothing new is computed here: this asks
  // properGovernmentOf exactly what the ECP asks, of exactly the traces the ECP
  // declines to look at.
  //
  // It is REPORTED SEPARATELY because the handout states it separately, under
  // its own name, and a reader who has met the HMC but not yet the ECP should
  // see the constraint they were taught. The message says which principle it
  // follows from rather than leaving the two looking unrelated.
  //
  // The trace of a head is recognised by the position it sits in rather than by
  // its own label: movementKindOf answers null for head movement, which is not
  // a type but the absence of one, so it cannot be used to select these.
  function isHeadTrace(traceId) {
    var t = nodes[traceId];
    if (!t || !t.isTrace || !t.movementGroup) return false;
    var chain = chainLandingKinds(t.movementGroup);
    if (!chain) return false;
    for (var i = 0; i < chain.length; i++) {
      var m = chain[i].node;
      if (m && !m.isTrace) return isSyntacticHead(m);
    }
    return false;
  }

  function checkHMC() {
    var out = [], keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var n = nodes[keys[i]];
      if (!n || !n.isTrace || !n.movementGroup) continue;
      if (!isHeadTrace(n.id)) continue;
      var r = properGovernmentOf(n.id, n.movementGroup);
      if (r.ok) continue;
      out.push({
        nodeId: n.id, condition: 'hmc', group: n.movementGroup,
        reason: r.blockerId !== null ? 'movement.violation.hmcBlocked'
                                     : 'movement.violation.hmcUngoverned',
        blockerId: r.blockerId
      });
    }
    return out;
  }

  function checkECP() {
    var out = [], keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var n = nodes[keys[i]];
      if (!n || !n.isTrace || !n.movementGroup) continue;
      // A HEAD TRACE GOES TO THE HMC, which states the same principle under its
      // own name. Everything else is the business of this check.
      //
      // NP-traces used to be excluded here on the grounds that they are
      // Condition A's business. They are — and they are the ECP's as well:
      // section 6.2 gives super-raising TWO violations, Condition A because the
      // trace is not bound in its governing category, and the ECP because the
      // subject of the intervening clause blocks antecedent-government. Leaving
      // A-traces out meant the program reported one of the two the handout
      // states and stayed silent on the other.
      if (isHeadTrace(n.id)) continue;
      var r = properGovernmentOf(n.id, n.movementGroup);
      if (r.ok) continue;
      out.push({
        nodeId: n.id, condition: 'ecp', group: n.movementGroup,
        reason: r.blockerId !== null ? 'movement.violation.ecpBlocked'
                                     : 'movement.violation.ecpUngoverned',
        blockerId: r.blockerId,
        // WHICH KIND STOOD IN THE WAY. Both colour the same node and both fail
        // the same principle, but they are different facts and the legend has to
        // say the right one: an intervener is a closer potential governor, a
        // barrier is a projection the government could not cross. Captioning by
        // MODE rather than by kind mislabelled every intervener under barriers
        // as a barrier, which is where relativized minimality still applies.
        blockedBy: r.blockedBy || null
      });
    }
    return out;
  }

