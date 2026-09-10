  // ============================================================
  // BECK EFFECTS — INTERVENERS FOR MOVEMENT AT LF
  // ============================================================
  // The LF handout closes with the second kind of locality: not a domain that
  // cannot be left but an element that cannot be crossed. A wh-phrase that
  // moves at LF may not cross an expression with inherent quantificational
  // force — a negation, a negative quantifier, a focus particle — while overt
  // movement crosses the same expression freely. Scrambling the phrase over
  // the operator at S-structure removes the effect, because the covert hop
  // then starts above it.
  //
  // Two facts of the tree decide it. Which hop is covert: the node an internal
  // merge builds above the landing site is marked lfBorn when the merge is made
  // past Spell-Out, so a hop is covert if the node above its upper member was
  // born at LF. Which element intervenes: one that c-commands the lower end of
  // the hop and is c-commanded by the upper end.
  //
  // WHAT THE TREE DOES NOT KNOW is which words carry quantificational force.
  // That is not a fact of shape — nobody, nicht and only sit on the tree as a
  // DP, an adverb and an adverb — and the program does not guess it from a
  // word list, for the reason it does not guess an anaphor: the reader marks
  // it, from the node menu, the way a nominal is typed. Nothing marked, nothing
  // reported.
  //
  // Not taken: the account on which a quantifier separated from its
  // restriction is blocked even overtly. It needs the restriction of a
  // quantifier, which is semantics again, and the handout grades that case.
  function isCovertHop(lowerNode, higherNode) {
    if (!higherNode || higherNode.parentId === null || higherNode.parentId === undefined) return false;
    var above = nodes[higherNode.parentId];
    return !!(above && above.lfBorn);
  }

  function checkBeckEffects() {
    var out = [], keys = Object.keys(nodes);
    var ops = [];
    for (var i = 0; i < keys.length; i++) {
      var o = nodes[keys[i]];
      if (o && o.scopeBearing) ops.push(o);
    }
    if (!ops.length) return out;

    var seen = {};
    for (var k = 0; k < keys.length; k++) {
      var n = nodes[keys[k]];
      if (!n || !n.movementGroup || seen[n.movementGroup]) continue;
      seen[n.movementGroup] = true;
      var chain = chainLandingKinds(n.movementGroup);
      if (!chain || chain.length < 2) continue;
      var members = [];
      for (var c = 0; c < chain.length; c++) members.push(chain[c].node);
      // Hop by hop, along the same links the arrows draw — so an
      // across-the-board chain is judged on each of its links to the mover.
      var targets = chainLinkTargets(members);
      for (var li = 0; li < members.length - 1; li++) {
        var lower = members[li], higher = members[targets[li]];
        if (!isCovertHop(lower, higher)) continue;
        for (var p = 0; p < ops.length; p++) {
          var op = ops[p];
          if (op.movementGroup === n.movementGroup) continue;      // not a member of this chain
          if (!cCommands(op.id, lower.id)) continue;
          if (!cCommands(commandingPositionOf(higher.id), op.id)) continue;
          out.push({ nodeId: lower.id, condition: 'beck', group: n.movementGroup,
                     blockerId: op.id, reason: 'movement.violation.beck' });
          break;                                                  // one report per hop
        }
      }
    }
    return out;
  }

