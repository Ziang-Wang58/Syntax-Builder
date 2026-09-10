  function checkOtherIslands() {
    var out = [], seen = {}, keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var n = nodes[keys[i]];
      if (!n || !n.movementGroup || seen[n.movementGroup]) continue;
      seen[n.movementGroup] = true;
      var chain = chainLandingKinds(n.movementGroup);
      if (!chain || chain.length < 2) continue;
      var mover = null;
      for (var c = 0; c < chain.length; c++) if (chain[c].node.isCopy) mover = chain[c].node;
      if (!mover || isSyntacticHead(mover)) continue;
      var low = chain[0].node;                       // deepest member

      // (i) Left Branch Condition
      var lb = leftBranchContaining(low.id);
      if (lb && !isAncestor(lb.id, mover.id) && lb.id !== mover.id) {
        out.push({ nodeId: low.id, condition: 'otherIsland', group: n.movementGroup,
                   island: 'leftBranch', reason: 'movement.violation.leftBranch' });
        continue;
      }

      // (ii) Coordinate Structure Constraint — unless the movement is across
      // the board, with a trace of this very chain in every conjunct. That
      // used to be starred exactly like extraction from one conjunct, and the
      // handout gives it as well formed.
      var cs = conjunctContaining(low.id);
      if (cs && cs.coord && !isAncestor(cs.coord.id, mover.id) &&
          !acrossTheBoard(cs.coord, n.movementGroup)) {
        out.push({ nodeId: low.id, condition: 'otherIsland', group: n.movementGroup,
                   island: 'coordinate', reason: 'movement.violation.coordinate' });
        continue;
      }

      // (v) Freezing
      var host = frozenHostOf(low.id, n.movementGroup);
      if (host && !isAncestor(host.id, mover.id)) {
        out.push({ nodeId: low.id, condition: 'otherIsland', group: n.movementGroup,
                   island: 'freezing', reason: 'movement.violation.freezing',
                   blockerId: host.id });
      }
    }
    return out;
  }

