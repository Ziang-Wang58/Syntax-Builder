  // Which kind of movement left this trace, judged by where its antecedent
  // landed. The distinction matters because the two behave oppositely
  // an NP-trace, left by A-movement, is [+anaphoric,
  // −pronominal] and must satisfy Condition A, whereas an A'-bound variable is
  // [−anaphoric, −pronominal] and patterns with R-expressions instead.
  // A specifier of IP/TP is an A-position; a specifier of CP is an A'-position.
  // Head movement leaves a head trace, which is governed by the ECP rather
  // than by binding theory, and is not classified here.
  function movementKindOf(traceId) {
    var t = nodes[traceId];
    if (!t || !t.isTrace) return null;
    var keys = Object.keys(nodes), copy = null;
    for (var i = 0; i < keys.length; i++) {
      var o = nodes[keys[i]];
      if (o && !o.isTrace && o.movementGroup === t.movementGroup) { copy = o; break; }
    }
    if (!copy || copy.parentId === null || copy.parentId === undefined) return null;
    // Headship is decided by isSyntacticHead, which reads the LABEL, not by the
    // raw isHead flag: addLeafNode sets isHead on every leaf it creates,
    // whatever its label, so a subject abbreviated to a single DP leaf — the
    // way such trees are ordinarily drawn — carried isHead and was read here as
    // head movement. Its NP-trace was then left unclassified and Condition A
    // never applied to it. isSyntacticHead gives the right answer in each case:
    // a leaf whose label carries a prime or a trailing P is not a head
    // position, while an internal node flagged isHead is a complex X° built by
    // adjunction, which IS head movement.
    if (isSyntacticHead(copy)) return null;             // head movement

    // The type of a trace is set by its LOCAL antecedent — the next member up
    // the chain — not by where the chain finally ends. A trace bound from an
    // A-position is an NP-trace and patterns as an anaphor; a trace bound from
    // an A-bar position is a VARIABLE and does not.
    //
    // Taking the topmost copy instead got mixed chains wrong. In a chain that
    // passes through Spec-CP and then lands in an A-position, the whole thing
    // was read as A-movement, so the base trace was checked under Condition A
    // and reported unbound — but its binder is in an A-bar position, which
    // makes it a variable, and Condition A has nothing to say about it. The
    // chain in that example is ill-formed, but for being improper, and saying
    // so twice under two different headings is one report too many.
    //
    // The same reading gives the right answer for the well-formed mixed chain,
    // where a phrase raises to an ECM subject position and only then to
    // Spec-CP: the lower link is A-movement and its trace an NP-trace, while
    // the upper one is A-bar movement and its trace a variable.
    var chain = chainLandingKinds(t.movementGroup);
    if (chain) {
      for (var c = 0; c < chain.length; c++) {
        if (chain[c].node.id !== t.id) continue;
        if (c + 1 >= chain.length) break;
        return chain[c + 1].kind;
      }
    }
    return landingKindOf(copy.id);
  }

  // IS THIS THE TRACE OF A NOMINAL? An NP-trace is what Condition A reaches:
  // the trace of an NP or DP that A-moved. A PP fronted to the clause, a VP
  // fronted for emphasis, leave traces too, and where they land looks like an
  // A-position to landingKindOf — so their traces were classified as NP-traces
  // and starred for not being bound in a governing category, on trees the
  // handout gives as well-formed. The category is read off the chain: a trace
  // carries the chain's label (propagateLabelAcrossChain), and where it does
  // not, the mover's label stands in.
  //
  // A chain with NO category — a bare word moved, no label anywhere — is
  // treated as nominal, which is what the check assumed before this question
  // was asked: an unlabeled moved constituent is almost always a nominal, and
  // answering `not nominal` there would silence a real Condition A verdict on
  // the commonest hand-drawn tree. Ask the tree, and where the tree is silent,
  // keep the old answer rather than invent a new one.
  function isNominalChain(traceId) {
    var t = nodes[traceId];
    if (!t) return false;
    var cat = categoryLetterOf(t);
    if (!cat && t.movementGroup) {
      var keys = Object.keys(nodes);
      for (var i = 0; i < keys.length; i++) {
        var o = nodes[keys[i]];
        if (o && o.id !== t.id && o.movementGroup === t.movementGroup) {
          cat = categoryLetterOf(o);
          if (cat) break;
        }
      }
    }
    if (!cat) return true;
    return cat === 'D' || cat === 'N';
  }

  // Is this position an A-position or an A-bar position?
  //
  // The handout defines A-positions as those where an argument can be
  // base-generated or found at LF, and A-bar positions as the rest, and it
  // settles the type of a movement by where it LANDS. Structurally that comes
  // down to which head the position is the specifier of: Spec-CP is an A-bar
  // position, Spec-TP and Spec-vP are A-positions. Which heads project an
  // A-bar specifier is a THEORY SETTING rather than a constant, because a
  // fronted topic may be drawn in its own TopP, adjoined to TP, or in Spec-CP,
  // and nothing in the notation decides between those.
  //
  // Returns 'A', 'A-bar', or null when the position is neither — a complement,
  // or a node whose label says nothing.
  function landingKindOf(nodeId) {
    var n = nodes[nodeId];
    if (!n || n.parentId === null || n.parentId === undefined) return null;
    var parent = nodes[n.parentId];
    if (!parent) return null;
    // A specifier is the sister of a bar level or, where vacuous projections
    // are not drawn, of a phrase that projects the same category.
    var host = categoryLetterOf(parent);
    if (!host) return null;
    var list = (specialLexicon.abarHeads || []);
    for (var i = 0; i < list.length; i++) {
      if (sameCategory(host, String(list[i]).replace(/['\u2032\u00B0P]+$/, ''))) return 'A-bar';
    }
    return 'A';
  }

  // The landing type of every member of a chain, deepest first, so the shape
  // of the whole chain can be read off: [A-bar … A … A] and the like. The base
  // is not a landing site — nothing moved there — so it is reported as the
  // position it occupies, which is what makes an improper chain visible.
  // THE ORDER OF A CHAIN IS C-COMMAND, NOT DEPTH. Ordering by drawn height was
  // rejected long ago because two members at the same height sort arbitrarily,
  // and depth was put in its place — which has exactly the same defect and hides
  // it better. A head that adjoins to the head IMMEDIATELY above its own trace
  // lands at the same depth as that trace: `was` moving to T sits inside the
  // complex T, three nodes from the root, and its trace under V-bar is also
  // three nodes from the root. The comparator then returned zero and the chain
  // came out mover-first. properGovernmentOf looks for the trace among all but
  // the last member, did not find it there, and fell through to `not properly
  // governed` — so an ordinary passive was reported as violating the Head
  // Movement Constraint.
  //
  // What actually orders a chain is that the higher member c-commands the lower.
  // Asked that way there is nothing to tie: an adjoined head is asked from the
  // complex head it is now part of, which is the same position that does the
  // governing. Depth remains as a fallback for members that command neither way,
  // which should not arise in a well-formed chain but must not throw if it does.
  function chainOrderCompare(a, b) {
    if (cCommands(commandingPositionOf(a.id), b.id)) return 1;   // a higher
    if (cCommands(commandingPositionOf(b.id), a.id)) return -1;  // b higher
    return depthOf(b.id) - depthOf(a.id);
  }

  function chainLandingKinds(group) {
    var members = [], keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var o = nodes[keys[i]];
      if (o && o.movementGroup === group && (o.isTrace || o.isCopy)) members.push(o);
    }
    if (members.length < 2) return null;
    members.sort(chainOrderCompare);
    var out = [];
    for (var m = 0; m < members.length; m++) {
      out.push({ node: members[m], kind: landingKindOf(members[m].id) });
    }
    return out;
  }

  // WHICH MEMBER EACH LINK OF A DRAWN CHAIN POINTS AT. The arrows take the
  // members deepest-first and used to join each one to the next, which reads
  // successive-cyclic movement correctly and reads an across-the-board chain
  // wrongly: two base traces, one in each conjunct, came out as a relay,
  // trace to trace to mover, as though the phrase had moved from one conjunct
  // into the other. A link goes from a member to the nearest member ABOVE it
  // that c-commands it; a trace that does not c-command the one below is not
  // on its path, and the search moves on. For a linear chain that is the next
  // member, as before; for ATB both traces point at the mover. Points inside a
  // word have no node of their own and keep the next-member rule.
  //
  // Returns, for each member but the last, the index of its target.
  function chainLinkTargets(members) {
    var targets = [];
    for (var li = 0; li < members.length - 1; li++) {
      var lower = members[li];
      var lowerId = lower.inWord ? (lower.host ? lower.host.id : null) : lower.id;
      var target = li + 1;
      for (var hi = li + 1; hi < members.length - 1; hi++) {
        var h = members[hi];
        if (lowerId === null || lowerId === undefined || h.inWord || !h.isTrace) break;
        if (cCommands(commandingPositionOf(h.id), lowerId)) break;
        target = hi + 1;
      }
      targets.push(target);
    }
    return targets;
  }

  // Structural depth, used to order chain members. Ordering by pixel y is not
  // safe: two members at the same drawn height would sort arbitrarily, and the
  // order of a chain is a structural fact, not a visual one.
  function depthOf(id) {
    var d = 0, cur = nodes[id];
    while (cur && cur.parentId !== null && cur.parentId !== undefined) { d++; cur = nodes[cur.parentId]; }
    return d;
  }

