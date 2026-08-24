  // ============================================================
  // RELATIVIZED MINIMALITY (Rizzi 1990)
  // ============================================================
  // The handout divides locality in two. Island effects are stated over
  // IMPENETRABLE DOMAINS — Subjacency, the CED — and those are done. Intervention
  // effects are stated over INTERVENING CATEGORIES, and this is the machinery
  // for those: the ECP rests on it, and so does everything after it.
  //
  // The rigid version says any closer potential governor blocks. It cannot be
  // what the handout means, and the handout says so three times over while
  // using it: the trace of an adjunct across `that` is fine although C-that
  // intervenes; an intermediate trace is antecedent-governed from the matrix
  // Spec-CP although four heads intervene; a raised subject reaches its trace
  // although `to` and `be likely` intervene. Implemented literally, almost no
  // antecedent-government would survive.
  //
  // The relativized version: AN INTERVENER BLOCKS ONLY WHAT IT COULD ITSELF HAVE
  // BEEN. A head blocks head-government. An A-specifier blocks antecedent-
  // government from an A-position. An A-bar specifier blocks it from an A-bar
  // position. So `that` — a head — does not block an A-bar dependency, while
  // `what` in Spec-CP does; and `to` does not block an A-dependency, while the
  // expletive subject of super-raising does.
  //
  // The type of a position is already computed for other purposes:
  // landingKindOf answers A or A-bar for any node, and isSyntacticHead answers
  // the third. Relativized Minimality is that answer used as a filter.

  // Which class of dependency does a position belong to, for intervention:
  // 'head', 'A', or 'A-bar'.
  function interventionTypeOf(nodeId) {
    var n = nodes[nodeId];
    if (!n) return null;
    // A TRACE IS NEVER A HEAD POSITION, whatever its label happens to be. An
    // intermediate trace is often drawn with the bare label `Spec`, which has
    // no prime and no P and so reads as a head; the antecedent then came out
    // typed as `head`, every head in the tree became a potential intervener,
    // and `that` blocked the very dependency Relativized Minimality exists to
    // let through. isSyntacticHead is not changed for this — thirty other call
    // sites depend on it — the exclusion belongs where the question is asked.
    // A MOVED HEAD IS STILL A HEAD — the antecedent in (39c) is `have` in C, and
    // `could` must block it. What must NOT count as a head is a trace that only
    // looks like one: an intermediate trace is often drawn with the bare label
    // `Spec`, which carries no prime and no P and so reads as a head position.
    // The two are told apart by the head test on the node the trace SITS IN,
    // not by the label the trace itself happens to carry.
    if (n.isCopy && isSyntacticHead(n)) return 'head';
    if (!n.isTrace && isSyntacticHead(n)) return 'head';
    if (n.isTrace) {
      var par = nodes[n.parentId];
      // A head position has a head sister only in the sense that it IS the head
      // slot: its parent is a bar level and it is the first daughter.
      if (par && barLevelOfLabel(plainLabelOf(par)) === 1 &&
          (par.children || [])[0] === n.id) return 'head';
    }
    return landingKindOf(nodeId) === 'A-bar' ? 'A-bar' : 'A';
  }

  // Is this node in a position that could host an antecedent of the given type?
  // A head for head-government; otherwise a SPECIFIER of the matching type — a
  // complement or an adjunct is not a landing site and cannot be an intervener.
  function isPotentialAntecedentFor(nodeId, kind) {
    var n = nodes[nodeId];
    if (!n) return false;
    if (kind === 'head') return isSyntacticHead(n);
    if (isSyntacticHead(n)) return false;
    var par = nodes[n.parentId];
    if (!par || (par.children || [])[0] !== n.id) return false;
    // A SPECIFIER, WHICH IS NOT THE SAME AS A FIRST DAUGHTER. The first daughter
    // of a BAR LEVEL is the head, not a specifier: in [C' [C that] [TP ...]],
    // `that` came out as an A-bar specifier and blocked the very dependency
    // Relativized Minimality exists to let through — it reported the handout's
    // own grammatical long extraction as an ECP violation. A specifier sits
    // under the maximal projection.
    if (barLevelOfLabel(plainLabelOf(par)) !== 2) return false;
    return interventionTypeOf(nodeId) === kind;
  }

  // The interveners of the given kind that stand between an antecedent and its
  // trace: nodes that c-command the trace without c-commanding the antecedent —
  // the handout's own configuration (23) — restricted to the matching type.
  // The movement chains whose complex heads carried this one upward: walk from
  // the antecedent to the position it commands from, collecting the groups of
  // the heads passed through. A trace of one of those is somewhere this head has
  // already been.
  function rodeOnChain(antecedentId, other) {
    if (!other || !other.isTrace || !other.movementGroup) return false;
    var top = commandingPositionOf(antecedentId);
    if (top === antecedentId) return false;          // rode on nothing
    var cur = nodes[antecedentId];
    while (cur && cur.id !== top) {
      cur = nodes[cur.parentId];
      if (cur && cur.movementGroup === other.movementGroup) return true;
    }
    return false;
  }

  function typedInterveners(antecedentId, traceId) {
    var kind = interventionTypeOf(antecedentId);
    var out = [], keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      // THE NODE CARRIES ITS OWN ID; the key is only how it is stored. Turning
      // the key into a number here worked in the program, where ids are
      // numbers, and produced NaN in the test harness, where they are strings —
      // so every comparison below failed and this returned no interveners at
      // all. The intervener half of Relativized Minimality was therefore never
      // exercised by a test: the two that touch blockerId both assert it is
      // null, which is what a silently empty list also gives.
      var id = nodes[keys[i]].id;
      if (id === antecedentId || id === traceId) continue;
      // NOTHING INSIDE THE COMPLEX HEAD THE ANTECEDENT NOW SITS IN counts as
      // standing between it and its trace. When a head adjoins to another the
      // two become daughters of one X-zero, and the host — and the wrapper
      // itself — command from that same position, so on a plain reading they
      // intervene in every head movement, including the grammatical ones. An
      // intervener has to be somewhere else; a head is not blocked by the thing
      // it moved TO.
      if (isAncestor(commandingPositionOf(antecedentId), id) ||
          id === commandingPositionOf(antecedentId)) continue;
      // NOR THE TRACE OF A HEAD THIS ONE RODE ON. The note above says a head is
      // not blocked by the thing it moved TO; this is the other half. When V
      // adjoins to T and T then moves to C, the V did not skip T — it was inside
      // T when T left, and leaves no trace of its own at the intermediate
      // position because it made no separate step. The T-trace it now looks down
      // on is the vehicle it travelled in, and treating that as an intervener
      // reported ordinary V-to-T-to-C as a Head Movement Constraint violation.
      //
      // Which chains were ridden is read off the tree: the complex heads the
      // antecedent is nested inside on the way up to the position it commands
      // from. A trace of any of those chains is a place this head has been, not
      // a head standing in its way.
      if (rodeOnChain(antecedentId, nodes[id])) continue;
      if (!isPotentialAntecedentFor(id, kind)) continue;
      if (!cCommands(id, traceId)) continue;
      if (cCommands(id, antecedentId)) continue;
      out.push(nodes[id]);
    }
    return out;
  }

  // Antecedent-government in the relativized sense: the antecedent c-commands
  // the trace and nothing of its own type stands in between.
  // A HEAD THAT HAS ADJOINED TO ANOTHER HEAD COMMANDS FROM THE COMPLEX HEAD IT
  // IS NOW PART OF, not from inside it. The handout brackets exactly this:
  // [C0 [I0 could] [C0 Q]] — the raised head is a daughter of the complex head,
  // whose only sister is the other daughter, so on a plain reading of c-command
  // it commands nothing but its host and never its own trace. Every head
  // movement would then fail antecedent-government, including the grammatical
  // ones the handout uses to contrast with the bad case.
  //
  // The position that does the commanding is the highest node still labelled as
  // a head above it. This is what makes the handout account of (39c) mean
  // anything: it says the movement fails BECAUSE could intervenes, which
  // presupposes that without an intervener it would have succeeded.
  function commandingPositionOf(nodeId) {
    var n = nodes[nodeId];
    if (!n || !isSyntacticHead(n)) return nodeId;
    var top = nodeId, p = nodes[n.parentId];
    while (p && isSyntacticHead(p)) { top = p.id; p = nodes[p.parentId]; }
    return top;
  }

  function antecedentGoverns(antecedentId, traceId) {
    if (!nodes[antecedentId] || !nodes[traceId]) return false;
    if (!cCommands(commandingPositionOf(antecedentId), traceId)) return false;
    if (typedInterveners(antecedentId, traceId).length) return false;
    // A SECOND WAY TO BLOCK, IN THE OTHER ACCOUNT. Lecture 8 blocks government
    // only with a closer potential governor; barriers add that government
    // cannot cross one. Both apply in that mode — the handout does not withdraw
    // relativized minimality, and its own worked cases use it: the intermediate
    // adjunct trace in the wh-island is ungoverned because of the intervener
    // whom, not because of a barrier.
    //
    // This is the piece that answers the question section 5 opens with. Under
    // bounding nodes, (63b-d) have their traces antecedent-governed and no
    // violation can be derived — which the handout states as a problem and
    // barriers exist to solve.
    if (localityFramework === 'barriers' &&
        crossedBarriers(traceId, commandingPositionOf(antecedentId)).length) return false;
    // GOVERNMENT CANNOT CROSS A BARRIER. In the bounding-node account the only
    // thing that blocks antecedent government is a closer potential governor of
    // the same type; under barriers there is a second way, and it is the one
    // that lets the account reach the cases the first cannot — extraction from
    // a relative clause, a sentential subject, a complement of a noun, all of
    // which have no intervener on the path and were reported as fine.
    //
    // Asked about the TRACE, which is what is being governed. That relativity is
    // the whole mechanism: an intermediate trace in Spec-CP is not dominated by
    // the IP beneath it, so the CP above inherits nothing and a cyclic step
    // crosses no barrier.
    // COUNTED THE SAME WAY SUBJACENCY COUNTS IT. A nominal drawn as a DP shell
    // yields both the DP and the NP inside it, which is one nominal and one
    // obstacle; Subjacency collapses them and government was not, so the same
    // step came out zero barriers in one check and two in the other. Two answers
    // about one stretch of tree is a fault whichever of them is right.
    if (localityFramework === 'barriers' &&
        collapseExtendedProjections(
          crossedBarriers(traceId, commandingPositionOf(antecedentId))).length > 0) {
      return false;
    }
    return true;
  }

