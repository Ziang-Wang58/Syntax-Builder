  // ============================================================
  // THE CONDITION ON EXTRACTION DOMAIN
  // ============================================================
  // A phrase may be extracted out of a domain only if that DOMAIN is properly
  // governed. The subject of the condition is the container, not the thing
  // taken out of it: where the extracted element sat inside is the ECP's
  // business, and confusing the two is the easiest mistake to make here.
  //
  // Proper government of a domain is theta-government, and theta-government is
  // complement-hood, so the whole condition reduces to a question already
  // answered elsewhere in this file: is the domain the complement of a head, or
  // is it a specifier or an adjunct?
  //
  // The handout lists the six cases and they come out of that one test:
  //   complement clause of a verb   complement of V   properly governed
  //   wh-island                     complement of V   properly governed
  //   complement clause of a noun   complement of N   properly governed
  //   sentential subject            Spec-TP           NOT
  //   adjunct clause                adjoined to V'    NOT
  //   relative clause               adjoined to N'    NOT
  //
  // This is the distinction between weak and strong islands, and it is what
  // Subjacency could not draw: Subjacency counts the same for all six, while
  // the object extractions differ — marginal out of the first three, out of
  // the question out of the last three.
  //
  // WHAT COUNTS AS THE DOMAIN. Every maximal projection on the path from the
  // trace up to its antecedent is one, so a step out of a relative clause is
  // caught by the relative CP itself. Bar levels are not domains, and neither
  // is the projection the antecedent lands in.
  function extractionDomainsOn(traceId, antecedentId) {
    var above = {}, h = antecedentId;
    while (h !== null && h !== undefined && nodes[h]) { above[h] = true; h = nodes[h].parentId; }
    // The projection the antecedent SITS IN is not crossed. A specifier is at
    // the edge of its own domain, not inside it: an operator in Spec-CP has not
    // come out of that CP, and counting it did make the relative clause report
    // itself as an extraction domain for its own operator.
    var landingHost = nodes[antecedentId] ? nodes[antecedentId].parentId : null;
    while (landingHost !== null && landingHost !== undefined && nodes[landingHost] &&
           barLevelOfLabel(plainLabelOf(nodes[landingHost])) !== 2) {
      landingHost = nodes[landingHost].parentId;
    }
    var out = [], c = nodes[traceId] ? nodes[traceId].parentId : null;
    while (c !== null && c !== undefined && nodes[c]) {
      if (above[c]) break;
      if (c !== landingHost && barLevelOfLabel(plainLabelOf(nodes[c])) === 2) out.push(nodes[c]);
      c = nodes[c].parentId;
    }
    return out;
  }

  // WHAT KIND OF DOMAIN THIS IS, for the message. The CED knows WHERE the domain
  // sits — a specifier or an adjunct — and that is enough to name it, since the
  // handout's names for these islands ARE positions: a subject island is a
  // domain in Spec-TP, an adjunct island is an adjoined one, a relative clause
  // is a clause adjoined inside a nominal.
  //
  // A SUBJECT WITH A CLAUSE IN IT IS THE SENTENTIAL SUBJECT, the island of
  // the handout's first list; a plain nominal subject is the subject island
  // of its fifth. The clause classifier already tells the two apart, and
  // for a while this did not: one extraction was then listed as two islands,
  // a sentential subject by one route and a subject island by the other.
  // One island, one name, whichever route names it.
  function specifierHoldsClause(d) {
    if (categoryLetterOf(d) === 'C') return true;
    var found = false;
    (function walk(id) {
      var n = nodes[id];
      if (!n || found) return;
      if (n.id !== d.id && categoryLetterOf(n) === 'C' && barLevelOfLabel(plainLabelOf(n)) === 2) { found = true; return; }
      for (var i = 0; i < (n.children || []).length; i++) walk(n.children[i]);
    })(d.id);
    return found;
  }
  function cedIslandKindOf(domainId) {
    var d = nodes[domainId];
    if (!d) return null;
    var par = nodes[d.parentId];
    var isSpec = par && (par.children || [])[0] === d.id;
    if (isSpec) {
      if (specifierHoldsClause(d)) return 'sententialSubject';
      return 'subjectIsland';
    }
    // Adjoined. A clause adjoined inside a nominal is a relative clause; a
    // clause or phrase adjoined elsewhere is an adjunct island.
    var host = par;
    while (host && barLevelOfLabel(plainLabelOf(host)) !== 2) host = nodes[host.parentId];
    if (host && sameCategory(categoryLetterOf(host), 'N') && categoryLetterOf(d) === 'C') {
      return 'complexNPRelative';
    }
    return 'adjunctIsland';
  }

  // THE SAME SHAPE, NAMED WITHOUT THE CED. A maximal projection on the path
  // that is not the complement of a head is a subject or an adjunct, and an
  // extraction out of it is an island configuration whatever the framework:
  // a PP adjunct or a DP subject is one as much as a clause is. This is
  // what the CED judges, read here as a fact about the tree and consulted by
  // islandConfigurations only where the clause classifier had no answer, so
  // that one island keeps one name. The innermost such domain is the one.
  function domainIslandKindOf(traceId, antecedentId) {
    var domains = extractionDomainsOn(traceId, antecedentId);
    for (var d = 0; d < domains.length; d++) {
      if (isComplementOfHead(domains[d].id)) continue;
      return cedIslandKindOf(domains[d].id);
    }
    return null;
  }

  function checkCED() {
    // SUBSUMED BY BARRIERS. The handout notes that the Blocking Category
    // recaptures the CED: a subject and an adjunct are islands because neither
    // is theta-governed, which is exactly what makes a node a BC. Reporting both
    // would count one fact twice, and the two would eventually disagree about a
    // tree. Under this framework the CED is not a separate constraint.
    if (localityFramework === 'barriers') return [];
    // SUBSUMED UNDER BARRIERS. The handout notes that a Blocking Category
    // recaptures the CED: a subject and an adjunct are islands because neither
    // is L-marked, which is the same fact the CED states as a condition of its
    // own. Reporting it separately in that mode would count one island twice.
    if (localityFramework === 'barriers') return [];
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
      if (landingKindOf(mover.id) !== 'A-bar') continue;
      // ONE REPORT PER CHAIN, not per step. A long movement passes the same bad
      // domain once on the way out, and the handout counts the extraction, not
      // the number of steps that touch it — the grading in section 4 counts
      // constraints violated, so a chain reporting twice would make a sentence
      // look worse than the handout says it is.
      var reported = false;
      for (var k = 0; k < chain.length - 1 && !reported; k++) {
        var low = chain[k].node, high = chain[k + 1].node;
        var domains = extractionDomainsOn(low.id, high.id);
        for (var d = 0; d < domains.length; d++) {
          if (isComplementOfHead(domains[d].id)) continue;
          // A domain in a specifier or an adjunct position is not properly
          // governed, and nothing may be taken out of it.
          var par = nodes[domains[d].parentId];
          var isSpec = par && (par.children || [])[0] === domains[d].id;
          out.push({
            nodeId: low.id, condition: 'ced', group: n.movementGroup,
            reason: isSpec ? 'movement.violation.cedSpecifier' : 'movement.violation.cedAdjunct',
            island: cedIslandKindOf(domains[d].id),
            blockerId: domains[d].id
          });
          reported = true;
          break;   // the innermost bad domain is the one to name
        }
      }
    }
    return out;
  }

