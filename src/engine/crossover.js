  // ---- Crossover -------------------------------------------------------
  //
  // A phrase moves to an A-bar position across a pronoun it is coindexed with,
  // and the result is bad in one of two ways depending on where that pronoun
  // sits. Two separate requirements are at work, they are checked separately,
  // and the DIFFERENCE between one and both is what makes crossover strong or
  // weak. Reporting a single `crossover` verdict would hide exactly the fact
  // the pair of examples exists to show.
  //
  //   Strong    *He_j likes every man_j        the pronoun IS the subject
  //   Weak      ?*His_j mother likes every child_j   it is inside the subject
  //
  // (i) THE VARIABLE MUST BE A-FREE. An A-bar trace is a variable and patterns
  //     as an r-expression, so it falls under Condition C. The binding checks
  //     had left A-bar traces alone entirely — deliberately, and with the
  //     comment saying so — which is why strong crossover was invisible: the
  //     half that distinguishes it from weak was the half not being checked.
  //     A pronoun that is itself the subject c-commands the trace in object
  //     position and A-binds it; one buried inside the subject does not,
  //     because a possessor c-commands only within its own NP.
  //
  // (ii) THE PRONOUN MUST BE C-COMMANDED BY THE TRACE to be read as a bound
  //     variable (Reinhart 1983). This is what fails in BOTH cases, and it is
  //     why weak crossover is bad at all: an object trace c-commands nothing in
  //     the subject, so nothing up there can be bound by it.
  //
  // WHY THE TRACE AND NOT THE OPERATOR. In its landing position a quantifier is
  // an operator, not an argument: it binds a variable rather than referring, and
  // the position that counts as an argument is the one the trace holds. If
  // binding could be read off the landing site instead, raising a quantifier
  // would let it bind anything at all in the sentence and weak crossover would
  // never arise. The requirement pins what may be bound to what the ORIGINAL
  // position c-commands.
  // A LANDING SITE THAT BINDS A VARIABLE, read off the shape and not off the
  // head list alone: the specifier of an A-bar head, or adjunction to a
  // phrase, which is where a raised quantifier sits. The specifier of T, v
  // or V has a bar level for a sister and is an A-position.
  function isOperatorLanding(id) {
    if (landingKindOf(id) === 'A-bar') return true;
    var n = nodes[id], par = n ? nodes[n.parentId] : null;
    if (!par || (par.children || []).length !== 2) return false;
    var sib = nodes[par.children[0] === id ? par.children[1] : par.children[0]];
    return !!sib && barLevelOfLabel(plainLabelOf(sib)) === 2;
  }
  function checkCrossover() {
    var out = [];
    if (!crossoverCheckEnabled) return out;
    var keys = Object.keys(nodes);

    for (var i = 0; i < keys.length; i++) {
      var pron = nodes[keys[i]];
      if (!pron || pron.nominalType !== 'pronoun' || !pron.refIndex) continue;

      // The operator this pronoun is meant to be bound by: a moved phrase whose
      // own referential index matches. A pronoun coindexed with something that
      // never moved is an ordinary binding question and is answered by
      // Conditions A to C.
      var opId = null, traceIds = [];
      for (var k = 0; k < keys.length; k++) {
        var o = nodes[keys[k]];
        if (!o || !o.isCopy || bindingIndexOf(o) !== bindingIndexOf(pron)) continue;
        // THE PRONOUN IS NOT ITS OWN OPERATOR. A pronoun that moved -- a
        // subject raised from Spec-VP to Spec-TP -- is coindexed with its own
        // trace, c-commands it from an A-position, and is not c-commanded by
        // it: every mark of strong crossover, on a chain with no operator in
        // it. The author found it on an ordinary embedded subject.
        if (o.id === pron.id) continue;
        // AND THE OPERATOR MUST HAVE LANDED WHERE OPERATORS LAND. A phrase in
        // an A-position -- the subject of a raising or passive clause -- is an
        // argument, and its trace is an NP-trace, not a variable: A-movement
        // over a coindexed pronoun is not weak crossover, and that contrast
        // is in the textbooks.
        if (!isOperatorLanding(o.id)) continue;
        // NOT `it must have landed in an A-bar position`. That test read the
        // landing site against the A-bar head list, and a raised quantifier
        // adjoins to TP: its mother is a TP, so the position came back A and
        // every crossover tree reported nothing at all. Quantifier raising does
        // not target Spec-CP, and requiring it to would have made the check
        // answer only the cases it was not written for.
        //
        // What matters is that the phrase MOVED and binds from where it landed.
        // Whether that landing is Spec-CP or an adjunction to TP is a question
        // about which movement it was, not about whether the pronoun below can
        // be read as a variable.
        opId = o.id;
        for (var m = 0; m < keys.length; m++) {
          var tr = nodes[keys[m]];
          if (tr && tr.isTrace && tr.movementGroup === o.movementGroup) traceIds.push(tr.id);
        }
        break;
      }
      if (opId === null || !traceIds.length) continue;

      // The FOOT of the chain is the argument position, and it is what a bound
      // reading is measured from. An intermediate landing site is passed
      // through, not occupied.
      var foot = traceIds[0];
      for (var f = 1; f < traceIds.length; f++) {
        if (isAncestor(foot, traceIds[f]) || depthOf(traceIds[f]) > depthOf(foot)) foot = traceIds[f];
      }

      // (ii) Bound variable construal.
      var bound = cCommands(foot, pron.id);
      // (i) Condition C on the variable: is the pronoun in an A-position and
      // does it c-command the trace?
      var aBinds = (landingKindOf(pron.id) !== 'A-bar') && cCommands(pron.id, foot);

      if (bound) continue;                    // no crossover: the trace binds it

      if (aBinds) {
        // Strong: both requirements fail. Two entries rather than one, because
        // they are two facts and the count is what the reader is comparing.
        out.push({ nodeId: foot, condition: 'crossover', kind: 'strong',
                   reason: 'crossover.violation.variableBound',
                   binderId: pron.id, operatorId: opId });
      }
      out.push({ nodeId: pron.id, condition: 'crossover',
                 kind: aBinds ? 'strong' : 'weak',
                 reason: 'crossover.violation.notBound',
                 traceId: foot, operatorId: opId });
    }
    return out;
  }

