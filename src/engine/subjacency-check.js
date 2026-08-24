  function checkSubjacency() {
    var out = [], seen = {}, keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var n = nodes[keys[i]];
      if (!n || !n.movementGroup || seen[n.movementGroup]) continue;
      seen[n.movementGroup] = true;
      var chain = chainLandingKinds(n.movementGroup);
      if (!chain) continue;
      // A-movement and head movement are out of scope for this version. The
      // handout states Subjacency over movement in general but argues it only
      // from wh-movement, and a rule that cannot be checked against the
      // handout is a rule that cannot be checked at all.
      var mover = null;
      for (var c = 0; c < chain.length; c++) if (chain[c].node.isCopy) mover = chain[c].node;
      if (!mover || isSyntacticHead(mover)) continue;
      if (landingKindOf(mover.id) !== 'A-bar') continue;
      // chain is deepest-first, so consecutive pairs are the steps.
      for (var k = 0; k < chain.length - 1; k++) {
        var low = chain[k].node, high = chain[k + 1].node;
        // ONE COUNT OR THE OTHER. Under barriers the extended-projection
        // collapsing does not apply: it exists because a nominal spelled as a
        // DP shell would otherwise contribute two bounding nodes for one
        // nominal, and barrierhood is decided by L-marking rather than by
        // membership of a list, so the shell and its NP are judged separately
        // ONE EXTENDED PROJECTION, ONE OBSTACLE — in both frameworks. Collapsing
        // was written for bounding nodes, and the barrier path was given it too
        // only after a reader pointed at three marked nodes where the handout
        // counts two: a nominal drawn as a DP shell has an NP inside it, the NP
        // is not L-marked so it is a Blocking Category and a barrier, and the DP
        // above it is L-marked but immediately dominates that BC and inherits.
        // One ordinary object thus supplied two barriers and exhausted the
        // budget on its own.
        //
        // I had turned collapsing off here and written a reason: barrierhood is
        // decided per maximal projection by L-marking, so a shell and its NP are
        // judged separately and correctly on their own terms. That was written
        // without being tried. What it produces is a verdict that depends on
        // whether the reader drew the shell — the same sentence is an island
        // with a DP over the NP and is not without it — and the handout, which
        // writes a bare NP throughout, counts the nominal once.
        var crossed = collapseExtendedProjections(
          (localityFramework === 'barriers')
            ? crossedBarriers(low.id, high.id)
            : crossedBoundingNodes(low.id, high.id));
        if (crossed.length <= 1) continue;
        var labels = [];
        for (var m = 0; m < crossed.length; m++) labels.push(plainLabelOf(crossed[m]));
        // Three cases, not two. A step may be long because a free Spec-CP was
        // passed over, because one on the way is occupied, or because there is
        // no intermediate Spec-CP on the path to touch down in at all.
        // The third was reported as the second until a generated tree showed
        // the message naming an occupant that did not exist.
        var free = freeIntermediateSpec(low.id, high.id);
        var blocker = free ? null : blockingSpecId(low.id, high.id);
        var why = free ? 'movement.violation.subjacencyFree'
                : (blocker === null ? 'movement.violation.subjacencyNoLanding'
                                    : 'movement.violation.subjacencyBlocked');
        var island = islandKindOf(low.id, high.id, n.movementGroup);
        var crossedIds = [];
        for (var q = 0; q < crossed.length; q++) crossedIds.push(crossed[q].id);
        out.push({
          nodeId: high.id, condition: 'subjacency', group: n.movementGroup,
          reason: why,
          crossedCount: crossed.length, crossedLabels: labels.join(', '),
          crossedIds: crossedIds,
          island: island,
          blockerId: blocker
        });
      }
    }
    return out;
  }

