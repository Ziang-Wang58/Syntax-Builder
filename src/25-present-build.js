  // Compute the order of nodes to reveal, returning an array of node ids.
  //
  // Order: right-first post-order traversal. For each subtree we first recurse
  // into the rightmost child's subtree, then into the next-rightmost, etc.,
  // and finally reveal the parent itself. This matches the bottom-up Merge
  // derivation taught in generative syntax: start from the deepest, rightmost
  // element (typically the complement of the lowest head), build that subtree
  // up to its root, then come back to handle specifiers on the left, and
  // finally Merge the whole thing.
  //
  // A triangle leaf is a single step — it appears atomically (label + triangle
  // + word together), since the triangle stands for "details suppressed".
  // Compute the order of steps to play in present mode. Returns an array of
  // step objects:
  //   { type: 'reveal',  nodeId: N }  — reveal a node
  //   { type: 'movement', group: 'i' } — play the movement animation for
  //                                      group 'i' (wrapper/mover/etc are
  //                                      handled inside the animation)
  //
  // The traversal is right-first post-order (matches bottom-up Merge):
  // recurse into rightmost child, then next, ..., then visit the node
  // itself.
  //
  // Movement-aware modifications:
  //   1. We SKIP revealing mover-copy nodes — they don't show up via post-
  //      order; instead they slide in during the movement animation.
  //   2. After revealing a node that's a wrapper for some movement (i.e.
  //      one of its descendants is a mover-copy), we insert a dedicated
  //      'movement' step. There may be multiple movement groups under a
  //      single wrapper (nested adjunction); we emit one movement step per
  //      group, in the order their copies were first encountered.
  function computePresentSteps(rootId) {
    var order = [];
    var gbMode = presentFramework() === 'gb';
    // For each mover-copy, determine which step's reveal triggers the
    // movement animation:
    //   - ADJUNCTION (wrapper.isHead=true): wrapper appears as a "single
    //     head" first (just its label). Movement triggers AFTER wrapper's
    //     parent is revealed — that's the step that semantically merges
    //     the head with its complement (e.g. v→v'). Then V→v adjunction
    //     fires.
    //   - PHRASAL (wrapper.isHead=false, e.g. TP from DP→[Spec,T]):
    //     the wrapper itself IS the merger of mover + target_orig (DP +
    //     T'). So the wrapper's reveal step IS the moment of merge: the
    //     movement should fire immediately after wrapper is revealed.
    // Merge and Move interleave: a chain's hop fires AS SOON AS its landing
    // site is built, not after the whole tree is finished. So we emit one
    // movement step PER HOP, triggered when the hop's higher endpoint's wrapper
    // (its landing site) is merged. Bottom-up traversal visits the deeper
    // (intermediate) landing before the higher one, so hops naturally fire in
    // order: base→intermediate Spec fires first, then intermediate→final.
    var triggerNodeToHops = {};
    var allKeys = Object.keys(nodes);
    var chainTr = {};  // group -> { traces:[], mover }
    for (var kic = 0; kic < allKeys.length; kic++) {
      var nnc = nodes[allKeys[kic]];
      if (!nnc.movementGroup) continue;
      if (!chainTr[nnc.movementGroup]) chainTr[nnc.movementGroup] = { traces: [], mover: null };
      if (nnc.isTrace) chainTr[nnc.movementGroup].traces.push(nnc);
      else if (nnc.isCopy) chainTr[nnc.movementGroup].mover = nnc;
    }
    for (var gKeyT in chainTr) {
      var chT = chainTr[gKeyT];
      if (!chT.mover || !chT.traces.length) continue;
      var memT = chT.traces.slice();
      memT.push(chT.mover);
      memT.sort(function(a, b) { return b.y - a.y; });  // base … mover
      for (var hopT = 0; hopT < memT.length - 1; hopT++) {
        var higherT = memT[hopT + 1];
        var wrapperId = higherT.parentId;
        if (wrapperId === null || wrapperId === undefined) continue;
        var wrapperNode = nodes[wrapperId];
        var triggerId;
        if (wrapperNode && wrapperNode.isHead &&
            wrapperNode.parentId !== null && wrapperNode.parentId !== undefined &&
            nodes[wrapperNode.parentId]) {
          triggerId = wrapperNode.parentId;
        } else {
          triggerId = wrapperId;
        }
        if (!triggerNodeToHops[triggerId]) triggerNodeToHops[triggerId] = [];
        triggerNodeToHops[triggerId].push({ group: gKeyT, hop: hopT, covert: isCovertHop(memT[hopT], higherT) });
      }
    }

    // A phrasal mover (a copy WITH children) carries its subtree.
    //   - Plan B chain (baseLayout, single-hop single phrasal): reveal its
    //     descendants at the BASE position, BEFORE the movement step. The whole
    //     tree is in base-state layout then, so there is real room and no
    //     overlap; the movement step tweens the tree to final layout.
    //   - Otherwise (v148): reveal descendants at the LANDING, after the last
    //     hop's movement step.
    var planBGroup = (baseLayout && baseLayout.group) ? baseLayout.group : null;
    var lastHopOf = {};       // group -> last hop index
    var movedDescOrder = {};  // group -> [desc ids] revealed at LANDING (v148)
    var baseDescOrder = {};   // group -> [desc ids] revealed at BASE (Plan B)
    for (var gKd in chainTr) {
      var chD = chainTr[gKd];
      if (!chD.mover || !chD.traces.length) continue;
      lastHopOf[gKd] = chD.traces.length - 1;  // hops = members-1 = traces.length
      if (chD.mover.children && chD.mover.children.length) {
        var ord = [];
        (function po(id) {
          var nn = nodes[id];
          if (!nn) return;
          if (nn.children) for (var i = nn.children.length - 1; i >= 0; i--) po(nn.children[i]);
          if (id !== chD.mover.id) ord.push(id);  // exclude the mover itself
        })(chD.mover.id);
        if (gKd === planBGroup) baseDescOrder[gKd] = ord;
        else movedDescOrder[gKd] = ord;
      }
    }

    // For ADJUNCTION wrappers (isHead=true), the non-mover child is the
    // "target_orig" — it's the inner head label (e.g. the bare "v" inside
    // [v [v] [V_pet]]). It appears during the movement animation, not at
    // wrapper-reveal time, so we skip its own step here.
    //
    // We also need to record adjunction wrapper IDs (separately) since the
    // wrapper now appears in single-head form at its reveal step.
    var skipAsTargetOrig = {};
    // Build wrapperToGroups for adjunction-detection purposes (children-of-
    // wrapper level), independent of trigger location.
    var wrapperChildToGroups = {};
    for (var ki3 = 0; ki3 < allKeys.length; ki3++) {
      var nn3 = nodes[allKeys[ki3]];
      if (!nn3.isCopy || !nn3.movementGroup) continue;
      var pid3 = nn3.parentId;
      if (pid3 === null || pid3 === undefined) continue;
      if (!wrapperChildToGroups[pid3]) wrapperChildToGroups[pid3] = [];
      wrapperChildToGroups[pid3].push(nn3.movementGroup);
    }
    for (var wid in wrapperChildToGroups) {
      var wrapper = nodes[wid];
      if (!wrapper) continue;
      if (!wrapper.isHead) continue;
      if (!wrapper.children) continue;
      for (var ci2 = 0; ci2 < wrapper.children.length; ci2++) {
        var child = nodes[wrapper.children[ci2]];
        if (!child) continue;
        if (child.isCopy && child.movementGroup) continue;
        skipAsTargetOrig[child.id] = wrapper.id;
      }
    }

    // Identify which wrappers are PHRASAL (movement wrapper that's not a
    // head). For these, we don't emit a separate reveal step — the wrapper
    // node appears at the same step as its movement animation, since
    // semantically the wrapper IS the merge product (e.g. TP from DP+T').
    var phrasalWrapperIds = {};
    for (var ki4 = 0; ki4 < allKeys.length; ki4++) {
      var nn4 = nodes[allKeys[ki4]];
      if (!nn4.isCopy || !nn4.movementGroup) continue;
      var wn = nodes[nn4.parentId];
      if (wn && !wn.isHead) phrasalWrapperIds[wn.id] = true;
    }

    // Plan B: after the (single) trace of the phrasal chain is revealed at the
    // base, grow the mover's subtree bottom-up at the base BEFORE it moves.
    var baseTraceOfGroup = {};
    for (var gBt in baseDescOrder) {
      var chBt = chainTr[gBt];
      if (chBt && chBt.traces && chBt.traces.length === 1) {
        baseTraceOfGroup[chBt.traces[0].id] = gBt;
      }
    }

    // An INTERMEDIATE landing site shows nothing at the moment it is revealed:
    // its pre-layer (the element resting there) waits for the phantom to
    // arrive, and its post-layer (the trace proper) waits for the element to
    // leave again. A step of its own is therefore a step in which the screen
    // does not change — a pause before the very hop it belongs to. It is
    // folded into that hop instead. The BASE trace keeps its own step: there
    // the pre-layer shows the element at its origin straight away, which is
    // the first thing a derivation has to establish.
    var midTraceIds = {};
    for (var gKm in chainTr) {
      var chM = chainTr[gKm];
      if (!chM.mover || !chM.traces.length) continue;
      var memM = chM.traces.slice().sort(function(a, b) { return b.y - a.y; });
      for (var mt = 1; mt < memM.length; mt++) midTraceIds[memM[mt].id] = true;
    }

    // The order in which two sisters are built. It was right to left, which
    // reads correctly only for a HEAD-INITIAL structure: there the rightmost
    // sister is the complement, so the complement is built, the head appears,
    // and they merge. Under a HEAD-FINAL structure the rightmost sister IS the
    // head, so a single word was revealed first and left hanging while its
    // complement — possibly a whole relative clause — was built beside it.
    //
    // The criterion is the X-bar schema itself, which says which sister is the
    // one ALREADY ASSEMBLED at the point of merge and which is newly
    // introduced:
    //
    //   [X'  X  YP]   X is the head and YP its COMPLEMENT. The complement is
    //                 what the previous step built; the head is introduced now
    //                 and merges with it. Complement first, head second.
    //
    //   [XP  YP  X']  X' carries the projection line and YP is its SPECIFIER.
    //                 The specifier merges only once that line is complete.
    //                 X' first, specifier second.
    //
    // Read together: the sister already assembled comes first and the one
    // newly introduced comes second, which is how a derivation is set out
    // bottom-up. Nothing about the theory turns on the order two sisters
    // APPEAR in — Merge requires only that both be complete when they combine —
    // but a specifier the size of a relative clause built before the clause it
    // attaches to misrepresents when it enters the derivation.
    function sisterOrder(n) {
      var ids = n.children.slice();
      if (ids.length !== 2) return ids.slice().reverse();     // as before
      var a = nodes[ids[0]], b = nodes[ids[1]];
      if (!a || !b) return ids.slice().reverse();

      // A bare head is introduced last; its sister is the complement.
      var aHead = isSyntacticHead(a), bHead = isSyntacticHead(b);
      if (aHead !== bHead) return aHead ? [ids[1], ids[0]] : [ids[0], ids[1]];

      // Otherwise the sister that PROJECTS carries the line and is built
      // first; the other one is a specifier and merges into it.
      var pc = categoryLetterOf(n);
      if (pc) {
        var aProj = sameCategory(categoryLetterOf(a), pc);
        var bProj = sameCategory(categoryLetterOf(b), pc);
        if (aProj !== bProj) return aProj ? [ids[0], ids[1]] : [ids[1], ids[0]];
      }

      // Undecidable — adjunction, or labels that say nothing. Right to left,
      // which is what this always did.
      return [ids[1], ids[0]];
    }

    function visit(id) {
      var n = nodes[id];
      // Skip mover-copy nodes — they get folded into the movement animation
      if (n.isCopy && n.movementGroup) return;
      // Skip adjunction wrapper's target_orig — it appears with the wrapper
      if (skipAsTargetOrig[id]) return;
      // Skip intermediate landing sites — folded into their own hop (above).
      if (midTraceIds[id]) return;
      if (n.children && n.children.length > 0) {
        var ordered = sisterOrder(n);
        for (var i = 0; i < ordered.length; i++) {
          visit(ordered[i]);
        }
      }
      // A PHRASE IS BUILT BEFORE IT EXISTS AS A PHRASE. The subtree grown at
      // the base is emitted BEFORE the position itself, so the order there is
      // the order everywhere else in this mode: children first, bottom-up and
      // right-first, and the mother last. Emitting it after showed PP standing
      // alone and then sprouting a P and a DP underneath, which is the one
      // order the rest of the program never uses.
      var bg = baseTraceOfGroup[id];
      if (bg && baseDescOrder[bg]) {
        var bd = baseDescOrder[bg];
        for (var bi = 0; bi < bd.length; bi++) {
          order.push({ type: 'reveal', nodeId: bd[bi], baseGrow: bg });
        }
      }
      // For phrasal wrappers, skip the reveal step — wrapper appears with
      // the movement step instead.
      // Under GB the landing site is part of D-structure, its specifier
      // empty until Move alpha fills it, so it is revealed like any node --
      // unless it is born at LF, when it exists only once the covert hop
      // has made it and appears with that hop, as under MP.
      if (!phrasalWrapperIds[id] || (gbMode && !n.lfBorn)) {
        order.push({ type: 'reveal', nodeId: id });
      }
      // If this node is the landing trigger for one or more hops, emit those
      // hop movement steps now (ordered by hop index).
      var hopsHere = triggerNodeToHops[id];
      if (hopsHere) {
        hopsHere.sort(function(a, b) { return a.hop - b.hop; });
        for (var gi = 0; gi < hopsHere.length; gi++) {
          var hh = hopsHere[gi];
          order.push({ type: 'movement', group: hh.group, hop: hh.hop, covert: !!hh.covert });
          // After the FINAL landing of a phrasal mover, build its subtree
          // node-by-node at the landing (where the layout has room).
          if (hh.hop === lastHopOf[hh.group] && movedDescOrder[hh.group]) {
            var desc = movedDescOrder[hh.group];
            for (var di2 = 0; di2 < desc.length; di2++) {
              order.push({ type: 'reveal', nodeId: desc[di2], atLanding: hh.group });
            }
          }
        }
      }
    }
    visit(rootId);
    // GB ORDER. The steps above interleave Merge and Move, a hop firing as
    // soon as its landing site is built, which is the MP derivation. Under
    // GB the derivation has levels: the whole base structure first
    // (D-structure), then every overt application of Move alpha in the
    // order the cycles give them (S-structure), then the covert ones (LF).
    // The steps are regrouped so, each hop keeping the reveals that follow
    // its landing.
    if (presentFramework() === 'gb') {
      // A node born at LF is no part of D-structure or S-structure: its
      // reveal goes after the overt hops, with the covert ones, marked so
      // the levels can read where LF begins.
      var base = [], overt = [], covert = [], lfReveals = [], tail = {};
      for (var oi = 0; oi < order.length; oi++) {
        var os = order[oi];
        if (os.type === 'movement') (os.covert ? covert : overt).push(os);
        else if (os.atLanding) (tail[os.atLanding] = tail[os.atLanding] || []).push(os);
        else if (nodes[os.nodeId] && nodes[os.nodeId].lfBorn) { os.lf = true; lfReveals.push(os); }
        else base.push(os);
      }
      var regrouped = base.slice();
      var pushHops = function (list) {
        for (var hi = 0; hi < list.length; hi++) {
          regrouped.push(list[hi]);
          if (list[hi].hop === lastHopOf[list[hi].group] && tail[list[hi].group]) regrouped = regrouped.concat(tail[list[hi].group]);
        }
      };
      pushHops(overt); regrouped = regrouped.concat(lfReveals); pushHops(covert);
      order = regrouped;
    }
    return order;
  }

  // ------------------------------------------------------------------
  // Plan B: compute the base-state whole-tree layout (single-hop, single
  // phrasal chain only). Returns a baseLayout object or null.
  //
  // Must be called AFTER the final-state layout + applyOffset are done, so the
  // nodes carry their FINAL coordinates. We snapshot those, then temporarily
  // rebuild the tree with the mover back at its base position (trace removed),
  // lay it out, offset it to the same top-left origin, read every node's
  // BASE coordinate, compute per-node offset = base - final, and fully restore.
  // ------------------------------------------------------------------
  function computeBaseLayout(rootId) {
    // --- Find phrasal-movement chains; require EXACTLY ONE, single-hop. ---
    var chains = {};   // group -> { traces:[], mover }
    var allKeys = Object.keys(nodes);
    for (var i = 0; i < allKeys.length; i++) {
      var n = nodes[allKeys[i]];
      if (!n.movementGroup) continue;
      if (!chains[n.movementGroup]) chains[n.movementGroup] = { traces: [], mover: null };
      if (n.isTrace) chains[n.movementGroup].traces.push(n);
      else if (n.isCopy) chains[n.movementGroup].mover = n;
    }
    var phrasalGroups = [];
    for (var g in chains) {
      var ch = chains[g];
      if (!ch.mover || !ch.traces.length) continue;
      // Phrasal = mover carries a subtree AND its landing wrapper is not a head
      // (adjunction/head-movement is excluded — that's a different animation).
      var wrapper = nodes[ch.mover.parentId];
      var isPhrasal = ch.mover.children && ch.mover.children.length &&
                      wrapper && !wrapper.isHead;
      if (isPhrasal) phrasalGroups.push(g);
    }
    if (phrasalGroups.length !== 1) return null;           // exactly one
    var group = phrasalGroups[0];
    var chain = chains[group];
    if (chain.traces.length !== 1) return null;            // single-hop only

    var mover = chain.mover;
    var trace = chain.traces[0];
    if (!mover.children || !mover.children.length) return null;

    // --- Snapshot final-state coordinates for every node. ---
    var finalCoords = {};
    for (var k1 = 0; k1 < allKeys.length; k1++) {
      var nn1 = nodes[allKeys[k1]];
      finalCoords[nn1.id] = { x: nn1.x, y: nn1.y };
    }

    // --- Snapshot the structural fields we're about to perturb. ---
    var moverOldParentId = mover.parentId;
    var traceParentId = trace.parentId;
    var highParent = (moverOldParentId != null) ? nodes[moverOldParentId] : null;
    var traceParent = (traceParentId != null) ? nodes[traceParentId] : null;
    if (!traceParent) return null;
    var moverSlotInHigh = highParent && highParent.children
      ? highParent.children.indexOf(mover.id) : -1;
    var traceSlotInParent = traceParent.children
      ? traceParent.children.indexOf(trace.id) : -1;
    if (traceSlotInParent < 0) return null;

    // The high parent (e.g. TP) was created by internal merge as [mover, X'].
    // Removing the mover leaves it unary; laying that out is fine, but the
    // resulting base tree should look like the pre-movement stage: the high
    // wrapper (TP) and the mover shouldn't exist yet at all. For a faithful
    // base layout we want the tree AS IF the phrase were still in situ. The
    // cleanest approximation that keeps all OTHER nodes intact: put the mover
    // (with its subtree) back into the trace's slot, and collapse the high
    // wrapper by splicing the mover out of it. The high wrapper then has one
    // child (X'/the rest); layoutSubtree handles unary nodes. This gives the
    // subtree real room at the base while keeping every other node present so
    // we can offset it.
    traceParent.children[traceSlotInParent] = mover.id;
    mover.parentId = traceParentId;
    if (highParent && moverSlotInHigh >= 0) {
      highParent.children.splice(moverSlotInHigh, 1);
    }

    // --- Lay out the perturbed (base-state) tree and align its origin. ---
    layoutSubtree(rootId);
    var b = computeBounds(rootId);
    var pad = 40;
    applyOffset(rootId, pad - b.minX, pad - b.minY);
    var baseBounds = computeBounds(rootId);   // extent of the base-state tree

    // Read base coordinates for every node still in the tree.
    var baseCoords = {};
    for (var k2 = 0; k2 < allKeys.length; k2++) {
      var nn2 = nodes[allKeys[k2]];
      baseCoords[nn2.id] = { x: nn2.x, y: nn2.y };
    }

    // --- Restore the live (final) structure + coordinates exactly. ---
    if (highParent && moverSlotInHigh >= 0) {
      highParent.children.splice(moverSlotInHigh, 0, mover.id);
    }
    traceParent.children[traceSlotInParent] = trace.id;
    mover.parentId = moverOldParentId;
    trace.parentId = traceParentId;
    for (var k3 = 0; k3 < allKeys.length; k3++) {
      var nn3 = nodes[allKeys[k3]];
      if (finalCoords[nn3.id]) { nn3.x = finalCoords[nn3.id].x; nn3.y = finalCoords[nn3.id].y; }
    }

    // WHAT THE BASE LAYOUT IS FOR, AND WHAT IT IS NOT FOR. It once also
    // produced a per-node offset (base - final) for every node, the idea being
    // that the whole tree would be drawn in its base state and would then tween
    // to the final one as the element moved. Nothing ever read those offsets:
    // the subtree was revealed early, as the plan required, but at its FINAL
    // coordinates, so a phrase sat at the landing while its own mother stood at
    // the base. The offsets are gone rather than left lying about, because a
    // value that is computed and never read reads like a working mechanism —
    // a comment further down asserted the offsets were applied, and they never
    // had been.
    //
    // Applying them is not a small change: branch lines are drawn parent-to-
    // child in absolute coordinates inside the parent's own group, so moving
    // each node by its own offset tears every branch apart. That would need the
    // renderer's geometry separated from its markup so both ends could be
    // tweened. What the base layout still earns its keep for is its EXTENT:
    // baseBounds sizes the canvas so that the subtree drawn at the base has
    // somewhere to be.

    // Mover descendants, bottom-up (for base-grow reveal order).
    var descOrderBottomUp = [];
    (function po(id) {
      var nn = nodes[id];
      if (!nn) return;
      if (nn.children) for (var c = nn.children.length - 1; c >= 0; c--) po(nn.children[c]);
      if (id !== mover.id) descOrderBottomUp.push(id);
    })(mover.id);

    return {
      group: group,
      moverId: mover.id,
      traceId: trace.id,
      descIds: descOrderBottomUp.slice(),
      descOrderBottomUp: descOrderBottomUp,
      baseBounds: baseBounds
    };
  }

  // The union, over every phrasal chain, of the mover's subtree as the phantom
  // draws it at the chain's base position: the subtree's final bounds shifted
  // by (base − landing). Read off the same nodes the phantom reads, after the
  // final layout, so it is the extent of what will actually be drawn there.
  // Null when no chain carries a phrase.
  function phantomBaseExtent() {
    var chains = {}, keys = Object.keys(nodes), ext = null;
    for (var i = 0; i < keys.length; i++) {
      var n = nodes[keys[i]];
      if (!n || !n.movementGroup) continue;
      if (!chains[n.movementGroup]) chains[n.movementGroup] = { traces: 0, mover: null };
      if (n.isTrace) chains[n.movementGroup].traces++;
      else if (n.isCopy) chains[n.movementGroup].mover = n;
    }
    for (var g in chains) {
      var mover = chains[g].mover;
      if (!mover || !chains[g].traces || !mover.children || !mover.children.length) continue;
      var chain = chainLandingKinds(g);
      var base = chain && chain.length ? chain[0].node : null;   // deepest member first
      if (!base || !base.isTrace) continue;
      var b = computeBounds(mover.id);
      var dx = base.x - mover.x, dy = base.y - mover.y;
      var shifted = { minX: b.minX + dx, maxX: b.maxX + dx, minY: b.minY + dy, maxY: b.maxY + dy };
      if (!ext) ext = shifted;
      else {
        ext.minX = Math.min(ext.minX, shifted.minX); ext.maxX = Math.max(ext.maxX, shifted.maxX);
        ext.minY = Math.min(ext.minY, shifted.minY); ext.maxY = Math.max(ext.maxY, shifted.maxY);
      }
    }
    return ext;
  }

  function enterPresent() {
    var rootId = findMainTreeId();
    if (rootId === null) {
      showNotice(t('alert.emptyPresent'));
      return;
    }

    // Make sure the tree is laid out. The current canvas should already be
    // rendered, but be safe.
    layoutSubtree(rootId);
    // Re-position so we have absolute coordinates that will be used in present
    // (the buildExportSVG-style trick: offset to leave a small margin)
    var bounds = computeBounds(rootId);
    var pad = 40;
    var dx = pad - bounds.minX;
    var dy = pad - bounds.minY;
    applyOffset(rootId, dx, dy);
    var newBounds = computeBounds(rootId);
    var width = newBounds.maxX + pad;
    var height = newBounds.maxY + pad;

    // Plan B: compute the base-state whole-tree layout (single-hop, single
    // phrasal chain only). Null if it doesn't apply → v148 behavior. Computed
    // now, while nodes carry their FINAL coordinates; the function restores
    // them before returning.
    baseLayout = computeBaseLayout(rootId);
    // The base-state tree is typically WIDER/taller (a full phrase sits low),
    // so grow the canvas to the union of both layouts or it'd be clipped.
    if (baseLayout && baseLayout.baseBounds) {
      width = Math.max(width, baseLayout.baseBounds.maxX + pad);
      height = Math.max(height, baseLayout.baseBounds.maxY + pad);
    }

    // EVERY PHRASE DRAWN AT ITS BASE, not only the one Plan B handles. Plan B
    // applies to a single one-hop phrasal chain; a tree with two chains — a
    // wh-phrase up to Spec-CP and the subject up from Spec-VP — got no base
    // extent at all, and the picture-DP drawn at its base ran off the right
    // edge of the stage with its `himself` cut in half. The phantom draws the
    // mover's subtree shifted by (base − landing), so its extent is the
    // subtree's final bounds shifted the same way, and the stage has to hold
    // it whatever else is on the tree. A phrase whose base lies left of or
    // above the origin pushes the whole tree over instead — only when Plan B
    // is not in force, since Plan B has already fixed every coordinate.
    var baseExtent = phantomBaseExtent();
    if (baseExtent) {
      if (!baseLayout) {
        var pushX = Math.max(0, pad - baseExtent.minX);
        var pushY = Math.max(0, pad - baseExtent.minY);
        if (pushX || pushY) {
          applyOffset(rootId, pushX, pushY);
          baseExtent = phantomBaseExtent();
          var pushed = computeBounds(rootId);
          width = pushed.maxX + pad;
          height = pushed.maxY + pad;
        }
      }
      width = Math.max(width, baseExtent.maxX + pad);
      height = Math.max(height, baseExtent.maxY + pad);
    }

    var steps = computePresentSteps(rootId);

    // Build the SVG with each "revealable" element having a data-reveal-id
    // attribute. We re-implement renderSubtreeSVG inline because we need to
    // tag elements per node so we can reveal them step by step.
    var svgInner = buildPresentInnerSVG(rootId);

    // Movement arrows are not part of computeBounds, so a hop that bows below
    // the tree was simply cut off by the fixed viewBox. Grow to hold them.
    // Only the right and bottom can overflow: buildArrowMarkup clamps a
    // leftward bow at x = 0, and a hop never rises above its landing site.
    if (_arrowExtent && _arrowExtent.minX !== Infinity) {
      width = Math.max(width, _arrowExtent.maxX + pad);
      height = Math.max(height, _arrowExtent.maxY + pad);
    }

    var overlay = document.createElement('div');
    overlay.className = 'present-overlay';
    overlay.innerHTML =
      '<div class="present-stage">' +
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + ' ' + height + '" ' +
              'width="' + width + '" height="' + height + '" ' +
              'style="font-family: Georgia, Times New Roman, serif;">' +
          svgInner +
        '</svg>' +
      '</div>' +
      '<div class="present-caption" id="presentCaption"></div>' +
      '<div class="present-controls" id="presentControls">' +
        '<button class="pc-btn" id="pcRestart" title="' + t('present.restart') + '">↺</button>' +
        '<button class="pc-btn" id="pcPrev" title="' + t('present.prev') + '">‹</button>' +
        '<button class="pc-btn primary" id="pcPlayPause" title="' + t('present.playpause') + '">▶</button>' +
        '<button class="pc-btn" id="pcNext" title="' + t('present.next') + '">›</button>' +
        '<span class="pc-progress" id="pcProgress">0 / ' + steps.length + '</span>' +
        '<span class="pc-divider"></span>' +
        '<div class="pc-speed">' +
          '<span class="pc-speed-label">' + t('present.speed') + '</span>' +
          '<input type="range" class="pc-speed-slider" id="pcSpeed" min="400" max="3000" step="100" value="' + getStoredAutoSpeed() + '">' +
          '<span class="pc-speed-value" id="pcSpeedValue">' + (getStoredAutoSpeed() / 1000).toFixed(1) + 's</span>' +
        '</div>' +
        '<span class="pc-divider"></span>' +
        '<button class="pc-btn" id="pcExit" title="' + t('present.exit') + '">✕</button>' +
      '</div>';
    document.body.appendChild(overlay);

    // Map: "group|hop" -> step number where that hop fires. Each hop of a
    // chain is its own movement step (Merge/Move interleave).
    var hopSteps = {};
    for (var msi = 0; msi < steps.length; msi++) {
      var st = steps[msi];
      if (st.type === 'movement') {
        hopSteps[st.group + '|' + st.hop] = msi + 1;
      }
    }

    presentState = {
      rootId: rootId,
      steps: steps,
      currentStep: 0,   // 0 = nothing visible; N = N nodes visible
      autoPlay: false,
      autoPlayTimer: null,
      controlsHideTimer: null,
      overlayEl: overlay,
      // remember original positions so we can restore them on exit
      savedPositions: snapshotPositions(),
      // movement animation tracking (per HOP)
      hopSteps: hopSteps,               // "group|hop" -> step number
      animatedHops: {},                 // "group|hop" set that finished animating
      animatingGroups: {},              // groups currently mid-animation (1 hop at a time)
      lastMovementHop: null,            // last animated "group|hop" (for M-key replay)
      suppressAdvance: false,           // true while an animation is playing — block auto-advance
      suppressAnimations: false         // true if user has opted out
    };

    bindPresentControls();
    updatePresentVisibility();
    applyPresentCaptionLayout();
    scheduleHideControls();

    // Don't auto-reveal step 1 — wait for the user to press Next or Play.
    // Otherwise the first leaf appears immediately, which feels like a
    // spoiler before the user has had a chance to "start" the presentation.
  }

  // Build SVG for the main tree, but with each "revealable" node wrapped in
  // a <g class="present-node" data-step="N"> so we can show them step by step.
  //
  // For animated movements we also need:
  //   - Trace nodes look like a copy of the mover BEFORE the movement step.
  //     So we render two layers per trace: a "pre" layer (mover's content at
  //     trace's position, opacity 1) and a "post" layer (the trace decoration
  //     i.e. strikethrough + subscript, opacity 0). At animation time we
  //     fade between them.
  //   - Mover-copy nodes' subscript is wrapped in its own <g> so it can fade
  //     in at animation time (the rest of the node is visible from step
  //     reveal, but the subscript only becomes meaningful once the movement
  //     has visibly happened).
  //   - Movement arrows are rendered at the end with opacity 0 by default;
  //     each arrow's <g> has a data-anim-group so the animation routine can
  //     find and animate it.
  // Filled while the present SVG is built: trace node id -> the nodes whose
  // boxes the element resting at that position covers. Read by
  // syncChainVisuals to dim them for exactly as long as it is there.
  var _presentCoveredByTrace = {};

  function buildPresentInnerSVG(rootId) {
    var stepIndex = {};  // nodeId -> step number (1-based)
    var movementStepIndex = {};  // group -> step number where movement plays
    // Nodes grown INSIDE the base phantom (a phrasal mover's own subtree), and
    // the chain each belongs to. Their real counterparts are held back until
    // the phantom lands — see the step assignment in walk().
    var baseGrowStepOf = {};
    var baseGrowGroupOf = {};
    var firstBaseGrowStepOf = {};   // group -> earliest base-grow step
    var steps = computePresentSteps(rootId);
    for (var i = 0; i < steps.length; i++) {
      var st = steps[i];
      if (st.type === 'reveal') {
        stepIndex[st.nodeId] = i + 1;
        if (st.baseGrow) {
          baseGrowStepOf[st.nodeId] = i + 1;
          baseGrowGroupOf[st.nodeId] = st.baseGrow;
          if (!firstBaseGrowStepOf[st.baseGrow]) firstBaseGrowStepOf[st.baseGrow] = i + 1;
        }
      } else if (st.type === 'movement') {
        movementStepIndex[st.group] = i + 1;
      }
    }

    // Which step does each intermediate landing site belong to? Its own hop —
    // the one whose arrival is the first thing it has to show.
    var midTraceStep = {};
    for (var mi0 = 0; mi0 < steps.length; mi0++) {
      if (steps[mi0].type !== 'movement') continue;
      var mg = steps[mi0].group, mh = steps[mi0].hop;
      var trsM = [];
      for (var kM in nodes) {
        if (nodes[kM] && nodes[kM].isTrace && nodes[kM].movementGroup === mg) trsM.push(nodes[kM]);
      }
      trsM.sort(function(a, b) { return b.y - a.y; });   // base first
      // Hop h lands on member h+1; that member is a trace only below the top.
      if (mh + 1 < trsM.length) midTraceStep[trsM[mh + 1].id] = mi0 + 1;
    }

    // trace node id -> ids of the nodes its resting element covers.
    var coveredByTrace = _presentCoveredByTrace = {};

    // Map: movementGroup -> { traces: [all trace nodes], mover: moverNode }
    var groupNodes = {};
    var allKeys = Object.keys(nodes);
    for (var ki = 0; ki < allKeys.length; ki++) {
      var nn = nodes[allKeys[ki]];
      if (!nn.movementGroup) continue;
      if (!groupNodes[nn.movementGroup]) groupNodes[nn.movementGroup] = { traces: [], mover: null };
      if (nn.isTrace) groupNodes[nn.movementGroup].traces.push(nn);
      else if (nn.isCopy) groupNodes[nn.movementGroup].mover = nn;
    }
    // Identify each chain's BASE trace (deepest = largest y). The moved element
    // starts visibly at the base; intermediate trace positions stay empty until
    // the animated phantom passes through them (successive-cyclic movement).
    var baseTraceId = {};
    for (var gKb in groupNodes) {
      var trsB = groupNodes[gKb].traces;
      if (!trsB || !trsB.length) continue;
      var baseN = trsB[0];
      for (var tb = 1; tb < trsB.length; tb++) { if (trsB[tb].y > baseN.y) baseN = trsB[tb]; }
      baseTraceId[gKb] = baseN.id;
    }

    // Adjunction wrappers: their non-mover children (the target_orig heads)
    // do not appear as their own steps — they appear with the wrapper.
    // Build a map id -> wrapperId so target_origs inherit the wrapper's step.
    var targetOrigOf = {};  // childId -> wrapperId
    for (var ki2 = 0; ki2 < allKeys.length; ki2++) {
      var nn2 = nodes[allKeys[ki2]];
      if (!nn2.isCopy || !nn2.movementGroup) continue;
      var wrapper = nodes[nn2.parentId];
      if (!wrapper || !wrapper.isHead) continue;  // adjunction wrappers only
      if (!wrapper.children) continue;
      for (var ci3 = 0; ci3 < wrapper.children.length; ci3++) {
        var ch = nodes[wrapper.children[ci3]];
        if (!ch) continue;
        if (ch.isCopy && ch.movementGroup) continue;
        targetOrigOf[ch.id] = wrapper.id;
      }
    }

    var nodeGroups = [];

    // Render the visual content (label + word block + triangle) for `contentNode`,
    // positioned at `posNode`'s coordinates. Used both for normal nodes
    // (contentNode === posNode) and for the trace's "pre-movement" layer
    // (where contentNode is the mover but posNode is the trace).
    //
    // `forceTraceLook`: if true, render the label as a trace decoration
    // (strikethrough/⟨...⟩/etc + subscript). Used for the trace's "post"
    // layer.
    // A chain index drawn as its own fadeable layer, rather than inline in the
    // word. Two things follow from that. It can be faded in on its own while
    // the content it sits beside snaps into place, which is what a landing
    // looks like; and every index in a chain is placed by ONE formula, so the
    // one at the final landing site cannot drift away from the ones at the
    // intermediate sites.
    //
    // Placement uses REAL measurement. The content is drawn with
    // text-anchor="middle", so the browser centres its true width on the node
    // x and the index belongs just past the right edge of that. The layout
    // estimates width as length x size x 0.55, which is close enough for
    // spacing a tree but not for butting one glyph against another: on `Who`
    // it put the index on top of the o.
    // THE SAME SUBSCRIPT THE CANVAS DRAWS: chain index first, then the
    // referential index, a comma between — `John` moved as chain i and
    // coindexed j reads John i,j on the canvas and must read the same here.
    // This layer used to carry the chain index alone, drawn at the end of the
    // word, on top of a bare rendering that still carried the referential
    // index in the same place: the two glyphs sat one over the other and came
    // out as `ji`, reversed and unpunctuated. The bare rendering under this
    // layer now carries no index at all (see contentWithoutIndices) and this
    // layer says the whole thing, in the canvas's order.
    function chainSubscriptMarkup(contentNode, posNode, groupKey, cls, extraAttrs) {
      var useWord = hasMainWord(contentNode);
      var baseFs = useWord ? WORD_FONT_SIZE : LABEL_FONT_SIZE;
      var html = useWord ? effectiveWordHtml(contentNode) : contentNode.label;
      var width = measureRunsReal(richToRuns(html), baseFs);
      var anchorY = useWord
        ? (posNode.y + getMainWordTopOffset(contentNode) + WORD_FONT_SIZE - 4)
        : (posNode.y + LABEL_FONT_SIZE - 2);
      var idxParts = [String(groupKey)];
      if (contentNode.refIndex) idxParts.push(String(contentNode.refIndex));
      return '<g class="' + cls + '" data-anim-group="' + escapeXml(String(groupKey)) + '"' +
               (extraAttrs || '') + ' style="opacity:0;transition:opacity 0.4s ease;">' +
               '<text x="' + (posNode.x + width / 2 + 1) + '" y="' + (anchorY + baseFs * 0.18) + '" ' +
                 'text-anchor="start" font-family="Georgia, Times New Roman, serif" ' +
                 'font-size="' + (baseFs * 0.7) + '" fill="' + screenInk + '">' +
                 escapeXml(idxParts.join(',')) +
               '</text>' +
             '</g>';
    }

    // The element with NO subscript at all, for the positions where the
    // subscript is a separate animated layer: a resting position above the
    // base, and the landing site. Both indices are taken off for the duration
    // of the call and put back. (At the BASE the referential index stays on
    // the element and only the chain index is withheld, because there is no
    // chain yet — that path suppresses the chain index alone.)
    function contentWithoutIndices(contentNode, posNode) {
      var savedGroup = contentNode.movementGroup, savedRef = contentNode.refIndex;
      contentNode.movementGroup = null;
      contentNode.refIndex = null;
      var out;
      try {
        out = renderNodeContent(contentNode, posNode, false, true);
      } finally {
        contentNode.movementGroup = savedGroup;
        contentNode.refIndex = savedRef;
      }
      return out;
    }

    // A PHRASAL MOVER CARRIES ITS SUBTREE, and before it moves that subtree
    // belongs at the base with it. Drawing only the mover's own label there
    // left `PP` standing at the base while its `P` and `DP` were drawn at the
    // landing — one node and its children in two different places, with no
    // branch between them, which is what a reader saw for the whole stretch
    // before the movement fired.
    //
    // The subtree's INTERNAL shape does not depend on where it hangs, so no
    // relayout is needed: taking the final coordinates and shifting them all
    // by (base - landing) reproduces it exactly. Drawing it inside the
    // phantom's own <g> also means the existing animation carries it — the
    // phantom is moved by a transform, and a transform moves what is inside it.
    //
    // A TRACE INSIDE THE SUBTREE belongs to a different chain. While the
    // phantom is on screen that chain has usually not moved yet, so the
    // position should show the element itself and not a trace: `which bank`,
    // not `t`. Which of the two is right is decided by comparing the two
    // chains' movement steps, not guessed.
    function phantomSubtreeMarkup(moverNode, posNode, moverGroup, moverStepNo) {
      if (!moverNode.children || !moverNode.children.length) return '';
      var dx = posNode.x - moverNode.x, dy = posNode.y - moverNode.y;
      var moverStep = movementStepIndex[moverGroup] || 0;
      var out = '';

      function contentFor(d, shifted) {
        // A trace whose own chain moves only AFTER this phantom has landed has
        // not vacated yet: show what is still sitting there.
        if (d.isTrace && d.movementGroup && groupNodes[d.movementGroup] &&
            groupNodes[d.movementGroup].mover) {
          var otherStep = movementStepIndex[d.movementGroup] || 0;
          if (otherStep > moverStep) {
            return renderNodeContent(groupNodes[d.movementGroup].mover, shifted, false, true);
          }
        }
        return renderNodeContent(d, shifted, !!d.isTrace, true);
      }

      // Branches from `d` down to its children, exactly as the real renderer
      // draws them: they belong to the PARENT and so appear when the parent
      // does. The subtree is grown bottom-up, so a branch held with the child
      // would hang from a mother not yet on screen.
      function linesFrom(d) {
        if (!d.children || !d.children.length) return '';
        var topY = (d.y + dy) + labelHeightOf(d) + LINE_GAP_BELOW;
        var pX = d.x + dx;
        var m = '';
        for (var c = 0; c < d.children.length; c++) {
          var ch = nodes[d.children[c]];
          if (!ch) continue;
          var cX = (d.children.length === 1) ? pX : (ch.x + dx);
          m += '<line x1="' + pX + '" y1="' + topY + '" x2="' + cX +
               '" y2="' + ((ch.y + dy) - LINE_GAP_ABOVE) + '" stroke="' + screenInk +
               '" stroke-width="1"' + (d.lfBorn ? ' stroke-dasharray="4 3"' : '') + '/>';
        }
        return m;
      }

      function emit(id) {
        var d = nodes[id];
        if (!d) return;
        var shifted = { x: d.x + dx, y: d.y + dy };
        out += '<g class="present-node" data-step="' + (baseGrowStepOf[id] || 0) + '">' +
                 linesFrom(d) + contentFor(d, shifted) +
               '</g>';
        if (d.children) for (var c = 0; c < d.children.length; c++) emit(d.children[c]);
      }
      for (var i0 = 0; i0 < moverNode.children.length; i0++) emit(moverNode.children[i0]);

      // The phrase itself, last, carrying the branches down to its children.
      out += '<g class="present-node" data-step="' + moverStepNo + '">' +
               linesFrom(moverNode) +
               renderNodeContent(moverNode, posNode, false, true) +
             '</g>';
      return out;
    }

    // A constituent RESTING at a trace position is drawn in a slot the layout
    // sized for a small t, because the layout is computed for the FINAL state
    // where that slot holds only a trace. A phrase of any size therefore lands
    // on top of whatever sits beside it. Real room cannot be made without
    // relaying out the tree mid-animation, which would make the whole picture
    // jump, so what is done instead is to take the covered nodes back
    // temporarily: they dim while the element is over them and return when it
    // moves on. Nothing is hidden, and the tree is unchanged the moment the
    // element leaves.
    //
    // The box of the resting element, in canvas coordinates.
    function restingElementBox(contentNode, posNode) {
      // No padding. A box drawn generously around each node reports a
      // collision between two things that merely sit close, which is what put
      // `read` behind a triangle whose edge stopped a few pixels short of it.
      var width = measureRunsReal(richToRuns(contentNode.label), LABEL_FONT_SIZE);
      if (contentNode.isLeaf && hasWordContent(contentNode) && hasMainWord(contentNode)) {
        var wordW = measureRunsReal(richToRuns(effectiveWordHtml(contentNode)), WORD_FONT_SIZE);
        if (wordW > width) width = wordW;
      }
      if (contentNode.triangle) {
        var tg = getTriangleGeom(contentNode);
        if (tg.halfBase * 2 > width) width = tg.halfBase * 2;
      }
      if (contentNode.movementGroup || contentNode.refIndex) width += WORD_FONT_SIZE * 0.7;
      return { x1: posNode.x - width / 2, x2: posNode.x + width / 2,
               y1: posNode.y, y2: posNode.y + getLeafTotalHeight(contentNode) };
    }

    // Which nodes does that box cover? The element's own chain is excluded —
    // its traces are what it is passing between — and so is any ancestor of
    // the position, whose label sits above rather than beside it.
    function nodesCoveredBy(box, moverNode, posNode) {
      var hit = [], keys = Object.keys(nodes);
      for (var i = 0; i < keys.length; i++) {
        var o = nodes[keys[i]];
        if (!o || o.id === posNode.id || o.id === moverNode.id) continue;
        if (o.movementGroup && o.movementGroup === moverNode.movementGroup) continue;
        if (isAncestor(o.id, posNode.id)) continue;
        var ob = restingElementBox(o, o);
        // A real overlap, not a graze: a few pixels of contact between two
        // boxes is not something a reader would call one covering the other.
        var MIN = 4;
        var overX = Math.min(ob.x2, box.x2) - Math.max(ob.x1, box.x1);
        var overY = Math.min(ob.y2, box.y2) - Math.max(ob.y1, box.y1);
        if (overX < MIN || overY < MIN) continue;
        hit.push(o.id);
      }
      return hit;
    }

    // WHAT A WHOLE PHRASE AT ITS BASE SITS ON TOP OF. The base slot was sized
    // by a layout computed for the final state, where it holds a small t, so a
    // phrase built there is drawn over its neighbours — and since v264h it is
    // drawn there complete, with its children, so the area it covers is the
    // area of the whole subtree rather than of one label.
    //
    // Nothing is hidden and nothing is moved: the covered nodes are taken back
    // while the phrase is over them and returned the moment it leaves, which is
    // the same treatment a resting element already got at every position except
    // this one. Members of the phrase itself are excluded — a phrase does not
    // cover its own children.
    // Each entry is { id, step }: the node covered, and the step at which the
    // thing that covers it actually appears. A phrase is grown here over
    // several steps, so a node at the far side of it is not covered by anything
    // until the part that reaches it has been drawn — dimming it from the first
    // step took it back before there was anything on top of it.
    function phantomCoveredIds(moverNode, posNode) {
      var dx = posNode.x - moverNode.x, dy = posNode.y - moverNode.y;
      var moverStep = movementStepIndex[moverNode.movementGroup] || 0;
      var own = {};
      (function mark(id) {
        own[id] = true;
        var d = nodes[id];
        if (d && d.children) for (var i = 0; i < d.children.length; i++) mark(d.children[i]);
      })(moverNode.id);

      var earliest = {};
      (function visit(id) {
        var d = nodes[id];
        if (!d) return;
        var shifted = { x: d.x + dx, y: d.y + dy };
        // A position inside the phrase whose own chain has not moved yet is
        // showing that element, and it is that element that does the covering.
        var contentNode = d;
        if (d.isTrace && d.movementGroup && groupNodes[d.movementGroup] &&
            groupNodes[d.movementGroup].mover &&
            (movementStepIndex[d.movementGroup] || 0) > moverStep) {
          contentNode = groupNodes[d.movementGroup].mover;
        }
        // The mover itself appears at the position's own step; a descendant at
        // the step it is grown on.
        var at = (d.id === moverNode.id) ? (stepIndex[posNode.id] || 0)
                                         : (baseGrowStepOf[d.id] || 0);
        var covered = nodesCoveredBy(restingElementBox(contentNode, shifted), moverNode, posNode);
        for (var c = 0; c < covered.length; c++) {
          var t = covered[c];
          if (own[t]) continue;
          if (!(t in earliest) || at < earliest[t]) earliest[t] = at;
        }
        if (d.children) for (var i = 0; i < d.children.length; i++) visit(d.children[i]);
      })(moverNode.id);

      var out = [];
      for (var k in earliest) out.push({ id: k, step: earliest[k] });
      return out;
    }

    function renderNodeContent(contentNode, posNode, forceTraceLook, suppressSubscript) {
      var x = posNode.x, y = posNode.y;
      var labelY = y + LABEL_FONT_SIZE - 2;
      var labelTspans;
      if (forceTraceLook) {
        // Use the trace node's stored data (label + movementGroup) to draw
        // the trace decoration. contentNode for forceTraceLook==true is the
        // trace itself, so this is consistent.
        labelTspans = labelTspansForTraceNode(contentNode, LABEL_FONT_SIZE, false);
      } else {
        var labelRuns = richToRuns(contentNode.label);
        labelTspans = runsToSvgTspans(labelRuns, LABEL_FONT_SIZE, false);
        // A wordless node's index goes on its label, as the canvas draws
        // it: a phrase coindexed for binding reads DP-j. A chain member's
        // index is a layer of its own (chainSubscriptMarkup) and is left
        // to that layer; it was left off the label here, and a coindexed
        // phrase lost its index the moment the presentation began.
        if (!suppressSubscript && !hasMainWord(contentNode) && !contentNode.movementGroup && contentNode.refIndex) {
          var subFsL = LABEL_FONT_SIZE * 0.7, dyL = LABEL_FONT_SIZE * 0.18;
          labelTspans += '<tspan font-size="' + subFsL + '" dy="' + dyL + '">' + escapeXml(String(contentNode.refIndex)) + '</tspan><tspan dy="' + (-dyL) + '"></tspan>';
        }
      }
      // A report colour is not baked in here: the presentation colours a
      // label at the step whose verdict colours it (updatePresentCaption),
      // so the label carries its own ink to return to and a class to be
      // found by. What a colour MEANS is said once in the legend, not on
      // every node: a tooltip has to be hunted for, and hanging one on a
      // label cost the label its click-through (v219a).
      var labelMarkup = '<text class="present-label" data-ink="' + screenInk + '" x="' + x + '" y="' + labelY + '" text-anchor="middle" ' +
        'font-family="Georgia, Times New Roman, serif" font-size="' + LABEL_FONT_SIZE + '" ' +
        'fill="' + screenInk + '">' +
        labelTspans + '</text>';

      var wordMarkup = '';
      if (contentNode.isLeaf && hasWordContent(contentNode)) {
        var pAboveLines = Array.isArray(contentNode.aboveWords) ? contentNode.aboveWords : [];
        var pBelowLines = Array.isArray(contentNode.belowWords) ? contentNode.belowWords : [];

        for (var pai = 0; pai < pAboveLines.length; pai++) {
          var paY = y + getAboveTopOffset(contentNode) + pai * WORD_LINE_HEIGHT + WORD_FONT_SIZE - 4;
          var paRuns = richToRuns(pAboveLines[pai]);
          var paTspans = runsToSvgTspans(paRuns, WORD_FONT_SIZE, false);
          wordMarkup += '<text x="' + x + '" y="' + paY + '" text-anchor="middle" ' +
            'font-family="Georgia, Times New Roman, serif" font-size="' + WORD_FONT_SIZE + '" fill="' + screenInk + '">' +
            paTspans + '</text>';
        }

        if (contentNode.triangle) {
          var geom = getTriangleGeom(contentNode);
          var dyShift = y - contentNode.y;
          var triPoints = x + ',' + (geom.apexY + dyShift) + ' ' +
                          (x - geom.halfBase) + ',' + (geom.baseY + dyShift) + ' ' +
                          (x + geom.halfBase) + ',' + (geom.baseY + dyShift);
          wordMarkup += '<polygon points="' + triPoints + '" fill="none" stroke="' + screenInk + '" stroke-width="0.8" stroke-linejoin="miter"/>';
        }

        var pMainTopOff = getMainWordTopOffset(contentNode);

        if (hasMainWord(contentNode)) {
          var pmY = y + pMainTopOff + WORD_FONT_SIZE - 4;
          // If subscripts should be suppressed (e.g. trace pre-layer showing
          // mover content before movement has happened), temporarily clear
          // movementGroup so the subscript isn't appended.
          var pmTspans;
          if (suppressSubscript && contentNode.movementGroup) {
            var saved = contentNode.movementGroup;
            contentNode.movementGroup = null;
            pmTspans = wordTspansForNode(contentNode, WORD_FONT_SIZE, false);
            contentNode.movementGroup = saved;
          } else {
            pmTspans = wordTspansForNode(contentNode, WORD_FONT_SIZE, false);
          }
          // The main word carries a class so a star can be placed by it.
          wordMarkup += '<text class="present-word" x="' + x + '" y="' + pmY + '" text-anchor="middle" ' +
            'font-family="Georgia, Times New Roman, serif" font-size="' + WORD_FONT_SIZE + '" fill="' + screenInk + '">' +
            pmTspans + '</text>';
        }

        var pBelowStart = pMainTopOff + (hasMainWord(contentNode) ? WORD_LINE_HEIGHT : 0);
        for (var pbi = 0; pbi < pBelowLines.length; pbi++) {
          var pbY = y + pBelowStart + pbi * WORD_LINE_HEIGHT + WORD_FONT_SIZE - 4;
          var pbRuns = richToRuns(pBelowLines[pbi]);
          var pbTspans = runsToSvgTspans(pbRuns, WORD_FONT_SIZE, false);
          wordMarkup += '<text x="' + x + '" y="' + pbY + '" text-anchor="middle" ' +
            'font-family="Georgia, Times New Roman, serif" font-size="' + WORD_FONT_SIZE + '" fill="' + screenInk + '">' +
            pbTspans + '</text>';
        }
      }
      return labelMarkup + wordMarkup;
    }

    function walk(id) {
      var n = nodes[id];

      // Detect: is this an ADJUNCTION wrapper? Has mover-copy child AND
      // wrapper itself is a head (X⁰ category). Its branches and head
      // child appear during the movement animation.
      // Or a PHRASAL wrapper? Has mover-copy child but isHead=false. Its
      // label and branches all appear during the movement animation
      // (wrapper IS the merge product of mover + target_orig).
      var isAdjunctionWrapper = false;
      var isPhrasalWrapper = false;
      var adjGroup = null;
      if (n.children && n.children.length > 0) {
        for (var ci0 = 0; ci0 < n.children.length; ci0++) {
          var ch0 = nodes[n.children[ci0]];
          if (ch0 && ch0.isCopy && ch0.movementGroup) {
            adjGroup = ch0.movementGroup;
            if (n.isHead) isAdjunctionWrapper = true;
            // Under GB a phrasal landing site is an ordinary node of
            // D-structure; its label and branches do not wait for the hop.
            else if (presentFramework() !== 'gb' || n.lfBorn) isPhrasalWrapper = true;
            break;
          }
        }
      }

      // Branch lines from this node to its children. For adjunction
      // wrappers we'll defer these into a separate "expanded" layer.
      var lineMarkup = '';
      if (n.children && n.children.length === 1) {
        var c1 = nodes[n.children[0]];
        var topY = n.y + labelHeightOf(n) + LINE_GAP_BELOW;
        // A branch under a node that exists only at LF is dashed here too. The
        // canvas and this mode draw branches from separate code, so a rule put
        // into one of them is in half the program — which is how the dashes came
        // to be right on the canvas and missing from a demonstration of it.
        var botY = c1.y - LINE_GAP_ABOVE;
        lineMarkup += '<line x1="' + n.x + '" y1="' + topY + '" x2="' + n.x + '" y2="' + botY + '" stroke="' + screenInk + '" stroke-width="0.8"' + (n.lfBorn ? ' stroke-dasharray="4 3"' : '') + '/>';
      } else if (n.children && n.children.length >= 2) {
        var topY2 = n.y + labelHeightOf(n) + LINE_GAP_BELOW;
        for (var ci = 0; ci < n.children.length; ci++) {
          var c2 = nodes[n.children[ci]];
          var botY2 = c2.y - LINE_GAP_ABOVE;
          lineMarkup += '<line x1="' + n.x + '" y1="' + topY2 + '" x2="' + c2.x + '" y2="' + botY2 + '" stroke="' + screenInk + '" stroke-width="0.8"' + (n.lfBorn ? ' stroke-dasharray="4 3"' : '') + '/>';
        }
      }

      // step number for this node:
      // step number for this node:
      //   - target_orig (adjunction wrapper's non-mover head child): use
      //     the wrapper's step
      //   - mover_copy: use the movement step
      //   - phrasal wrapper: use the movement step (no separate reveal —
      //     the wrapper appears as part of the movement animation)
      //   - everything else: use the node's own step from stepIndex.
      var step;
      if (targetOrigOf[id]) {
        step = stepIndex[targetOrigOf[id]] || 0;
      } else if (n.isTrace && n.movementGroup && midTraceStep[id]) {
        // Intermediate landing site: appears with the hop that reaches it,
        // having nothing to show before then.
        step = midTraceStep[id];
      } else if (n.isCopy && n.movementGroup && movementStepIndex[n.movementGroup]) {
        step = movementStepIndex[n.movementGroup];
      } else if (isPhrasalWrapper && adjGroup && movementStepIndex[adjGroup]) {
        step = movementStepIndex[adjGroup];
      } else if (baseGrowGroupOf[id] && movementStepIndex[baseGrowGroupOf[id]]) {
        // Grown inside the phantom at the base. The real node at the landing
        // waits for the phantom to arrive — showing it earlier is what put the
        // subtree at the landing while its own mother was still at the base.
        step = movementStepIndex[baseGrowGroupOf[id]];
      } else {
        step = stepIndex[id] || 0;
      }
      // The base position of a phrasal chain holds the whole phrase, grown
      // inside it before the position itself is named. Its container therefore
      // has to be open from the FIRST of those steps, or the subtree nested in
      // it would be waiting on an ancestor that is still hidden.
      if (n.isTrace && n.movementGroup && baseTraceId[n.movementGroup] === id &&
          firstBaseGrowStepOf[n.movementGroup]) {
        step = Math.min(step || Infinity, firstBaseGrowStepOf[n.movementGroup]);
      }
      var contentMarkup;

      if (n.isTrace && n.movementGroup && groupNodes[n.movementGroup] && groupNodes[n.movementGroup].mover) {
        // Trace gets two layered renderings (pre/post).
        var moverNode = groupNodes[n.movementGroup].mover;
        var traceRole = (baseTraceId[n.movementGroup] === n.id) ? 'base' : 'mid';
        // The content is drawn WITHOUT an index, and an index layer is added
        // beside it at every position except the base. At the base the element
        // has not moved, so no chain exists and an index would assert one;
        // above it the element is resting after at least one hop, its own
        // trace is already showing an index below, and the moved constituent
        // must carry the same one — a chain whose foot is marked while its
        // resting head is not says nothing coherent.
        var preLayer;
        if (traceRole === 'base') {
          // The whole phrase is built here: children first, the phrase itself
          // last, all inside the layer that later flies.
          preLayer = phantomSubtreeMarkup(moverNode, n, n.movementGroup, stepIndex[n.id] || 0);
          if (!preLayer) preLayer = renderNodeContent(moverNode, n, false, true);
        } else {
          preLayer = contentWithoutIndices(moverNode, n) +
                     chainSubscriptMarkup(moverNode, n, n.movementGroup,
                       'pre-subscript', ' data-anim-node="' + n.id + '"');
        }
        // Record which nodes this position's resting element covers, so they
        // can be dimmed for exactly as long as it is there.
        //
        // The BASE used to be left out, on the reasoning that a phrase belongs
        // there and so nothing needs to give way to it. True of where it
        // belongs; not true of the room it is given, which the layout sized for
        // a trace. It is the one position where a phrase is drawn at full size
        // in a slot meant for nothing, so it is the position that needed this
        // most, and since v264h it is drawn there complete with its children.
        //
        // A second reason was once given and was never true: that at the base
        // the whole tree was in its base-state layout, so boxes built from the
        // final coordinates would answer a question about a picture that was
        // not on screen. That layout was computed and never applied, and the
        // note outlived the mechanism it described.
        coveredByTrace[n.id] = (traceRole === 'base')
          ? phantomCoveredIds(moverNode, n)
          : nodesCoveredBy(restingElementBox(moverNode, n), moverNode, n)
              .map(function (cid) { return { id: cid, step: 0 }; });
        var postLayer = renderNodeContent(n, n, true);
        // Only the BASE shows the mover's content before movement; intermediate
        // (mid) positions stay empty until the phantom passes through.
        var preOp = (traceRole === 'base') ? '1' : '0';
        var gEsc = escapeXml(n.movementGroup);
        contentMarkup =
          '<g class="trace-pre" data-anim-group="' + gEsc + '" data-anim-node="' + n.id + '" data-trace-role="' + traceRole + '" style="opacity:' + preOp + ';transition:opacity 0.4s ease;">' + preLayer + '</g>' +
          '<g class="trace-post" data-anim-group="' + gEsc + '" data-anim-node="' + n.id + '" style="opacity:0;transition:opacity 0.4s ease;">' + postLayer + '</g>';
      } else if (n.isCopy && n.movementGroup) {
        // Mover copy: content with no index + the separate subscript layer,
        // which carries both indices in the canvas's order.
        contentMarkup = contentWithoutIndices(n, n) +
          chainSubscriptMarkup(n, n, n.movementGroup, 'copy-subscript', '');
      } else {
        contentMarkup = renderNodeContent(n, n, false);
      }

      // WHAT ARRIVES WITH THE PHRASE WAITS FOR THE PHRASE. The mover copy is
      // held back by the hop animation and released when it lands; its own
      // subtree at the landing was not, so the moment the movement step opened,
      // a P and a DP appeared at the destination with nothing above them while
      // the phrase was still down at the base. They are handed to the same
      // mechanism, by the same attribute, so they land when it does.
      var pendingGroup = (n.isCopy && n.movementGroup) ? n.movementGroup
                       : ((baseGrowGroupOf[id] && movementStepIndex[baseGrowGroupOf[id]])
                            ? baseGrowGroupOf[id] : null);
      var pendingClass = pendingGroup ? ' movement-pending' : '';
      var copyGroupAttr = pendingGroup ? ' data-copy-group="' + escapeXml(pendingGroup) + '"' : '';

      // Adjunction target_origs (the head label that becomes the wrapper's
      // non-mover child) also belong to the expanded layer — they should
      // appear during the movement animation, not at wrapper-reveal.
      var targetOrigGroupAttr = '';
      var targetOrigPendingClass = '';
      if (targetOrigOf[id]) {
        // Find the group key for this target_orig: look at its sibling
        // (the mover_copy under the same wrapper)
        var wrapperId_t = targetOrigOf[id];
        var wrapperNode_t = nodes[wrapperId_t];
        if (wrapperNode_t && wrapperNode_t.children) {
          for (var ci_t = 0; ci_t < wrapperNode_t.children.length; ci_t++) {
            var sib = nodes[wrapperNode_t.children[ci_t]];
            if (sib && sib.isCopy && sib.movementGroup) {
              targetOrigGroupAttr = ' data-target-orig-group="' + escapeXml(sib.movementGroup) + '"';
              targetOrigPendingClass = ' adj-target-pending';
              break;
            }
          }
        }
      }

      // Adjunction wrapper: defer lineMarkup into an "expanded" layer that
      // only fades in during the movement animation. The wrapper's label
      // (contentMarkup) stays in the main layer so it's visible from reveal
      // (showing the head as a single node first, before V→v adjunction).
      if (isAdjunctionWrapper) {
        var groupHTML =
          '<g class="present-node' + pendingClass + targetOrigPendingClass + '" data-step="' + step + '" data-node-id="' + id + '"' + copyGroupAttr + targetOrigGroupAttr +
              ' style="transform-origin: ' + n.x + 'px ' + n.y + 'px;">' +
            contentMarkup +
            '<g class="adj-expanded-lines" data-anim-group="' + escapeXml(adjGroup) + '" style="opacity:0;transition:opacity 0.4s ease;">' +
              lineMarkup +
            '</g>' +
          '</g>';
        nodeGroups.push(groupHTML);
      } else if (isPhrasalWrapper) {
        // Phrasal wrapper: this node IS the merger of mover + target_orig
        // (e.g. TP from DP+T'). It shouldn't show ANY content (no label,
        // no branch lines) until the movement animation reveals it. The
        // wrapper position is "claimed" at reveal step but the content
        // emerges only when DP slides into [Spec, X].
        var groupHTML_p =
          '<g class="present-node' + pendingClass + targetOrigPendingClass + '" data-step="' + step + '" data-node-id="' + id + '"' + copyGroupAttr + targetOrigGroupAttr +
              ' style="transform-origin: ' + n.x + 'px ' + n.y + 'px;">' +
            '<g class="phrasal-emerging" data-anim-group="' + escapeXml(adjGroup) + '" style="opacity:0;transition:opacity 0.4s ease;">' +
              lineMarkup + contentMarkup +
            '</g>' +
          '</g>';
        nodeGroups.push(groupHTML_p);
      } else {
        var groupHTML2 =
          '<g class="present-node' + pendingClass + targetOrigPendingClass + '" data-step="' + step + '" data-node-id="' + id + '"' + copyGroupAttr + targetOrigGroupAttr +
              ' style="transform-origin: ' + n.x + 'px ' + n.y + 'px;">' +
            lineMarkup + contentMarkup +
          '</g>';
        nodeGroups.push(groupHTML2);
      }

      if (n.children) for (var j = 0; j < n.children.length; j++) walk(n.children[j]);
    }
    walk(rootId);

    // Movement arrows. Each arrow is wrapped in a present-arrow <g> with a
    // data-anim-group attribute. opacity 0 by default; the animation routine
    // animates them on the appropriate step.
    //
    // We reuse buildArrowMarkup directly. The arrow's stroke will be animated
    // via stroke-dasharray / stroke-dashoffset for the "growing" effect.
    var arrowMarkup = '';
    var defsMarkup = buildPresentArrowDefs();
    var groupKeys = Object.keys(groupNodes);

    // Arrows are measured as they are built so the caller can size the canvas
    // around them: computeBounds covers nodes only, and a long hop bows well
    // below the tree.
    _arrowExtent = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
    _steppedRuns = [];

    for (var gk = 0; gk < groupKeys.length; gk++) {
      var gkey = groupKeys[gk];
      var pr = groupNodes[gkey];
      if (!pr || !pr.mover || !pr.traces || !pr.traces.length) continue;
      var meta = getMovementMeta(gkey);
      if (!meta.arrowVisible) continue;
      // Build the chain (base … mover, deepest-first) and draw ONE arrow per
      // hop, so successive-cyclic movement reads as a series of hops. data-hop
      // lets the animation address each hop. forExport=true suppresses the
      // (draggable) curve handle in present mode.
      var members = pr.traces.slice();
      members.push(pr.mover);
      members.sort(function(a, b) { return b.y - a.y; });
      // The same rule as the canvas: a link points at the nearest member above
      // that c-commands it, so an across-the-board chain is two links to the
      // mover and not a relay through the other conjunct.
      var targets = chainLinkTargets(members);
      var labelDone = false;
      for (var li = 0; li < members.length - 1; li++) {
        var lower = members[li], higher = members[targets[li]];
        var lo = outermostCollapsedAncestor(lower), ho = outermostCollapsedAncestor(higher);
        if (lo && ho && lo.id === ho.id) continue;
        var isTopLink = (targets[li] === members.length - 1) && !labelDone;
        if (isTopLink) labelDone = true;
        // Initial build is "short" (step 0: nothing resting). syncChainVisuals
        // promotes the arrow to "over" geometry while the element rests at an
        // intermediate landing (so it clears the tall resting content).
        // The SKIN ink, not the paper ink: the export flag was set here only
        // to keep the drag handle off, and on a dark skin it painted the
        // arrow near-black on near-black. The inert flag keeps the handle off.
        var arrow = buildArrowMarkup(lower, higher, meta, gkey, false,
                                     isTopLink, undefined, false, undefined, undefined, undefined, false, true);
        // Built again with the TALLER geometry syncChainVisuals promotes to
        // while the element rests at an intermediate landing. The markup is
        // thrown away; only its extent is wanted, so that promoting mid-play
        // can never push an arrow outside the canvas already sized for it.
        buildArrowMarkup(lower, higher, meta, gkey, false,
                         isTopLink, undefined, false,
                         getLeafTotalHeight(members[members.length - 1]), undefined, undefined, false, true);
        arrowMarkup +=
          '<g class="present-arrow" data-anim-group="' + escapeXml(gkey) + '" data-hop="' + li + '" data-arrow-mode="short" style="opacity:0;transition:opacity 0.4s ease;">' +
            arrow +
          '</g>';
      }
    }

    return nodeGroups.join('') + defsMarkup + arrowMarkup;
  }

  // Build the SVG <defs> needed by present-mode arrows. Same markers as the
  // main canvas; we duplicate them here because the present overlay has its
  // own <svg> root.
  function buildPresentArrowDefs() {
    return '<defs>' +
      '<marker id="mv-arr-triangle-end" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="context-stroke"/></marker>' +
      '<marker id="mv-arr-triangle-start" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="context-stroke"/></marker>' +
      // A hollow head is filled with the skin surface, as the canvas fills it.
      '<marker id="mv-arr-triangle-open-end" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="' + screenSurface + '" stroke="context-stroke" stroke-width="1"/></marker>' +
      '<marker id="mv-arr-triangle-open-start" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="' + screenSurface + '" stroke="context-stroke" stroke-width="1"/></marker>' +
      '<marker id="mv-arr-dot-end" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><circle cx="5" cy="5" r="3.5" fill="context-stroke"/></marker>' +
      '<marker id="mv-arr-dot-start" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><circle cx="5" cy="5" r="3.5" fill="context-stroke"/></marker>' +
      '</defs>';
  }

