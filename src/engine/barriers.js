  // ---- Barriers (Chomsky 1986) -----------------------------------------
  //
  // An alternative account of the same locality facts, offered by the handout
  // as a second pass over sentences Lecture 8 already judged with bounding
  // nodes. It is not an addition to that account: Subjacency is restated with
  // `barrier` in place of `bounding node`, government is said to be blocked by
  // one barrier, and the Condition on Extraction Domains falls out of the
  // definitions rather than being stated. So the two are a CHOICE, and the
  // program makes it one — see localityFramework.
  //
  //   L-marking      A L-marks B if A theta-marks B.
  //   Blocking Cat.  C is a BC for B iff C is not L-marked and C dominates B.
  //   Barrier        A is a barrier for B iff
  //                  (a) A is a maximal projection immediately dominating a
  //                      BC for B, or
  //                  (b) A is a BC for B and A is not IP.
  //
  // RELATIVE TO B, WHICH IS THE WHOLE MECHANISM. `A BC for B` requires C to
  // dominate B, so barrierhood is not a property a node has — it is a property
  // of a node with respect to the thing being governed or moved. An
  // intermediate trace in Spec-CP is not dominated by the IP below it, so that
  // IP is not a BC for it and the CP above inherits nothing. That is why cyclic
  // movement escapes, and why this is computed per step rather than cached.
  function barrierLMarked(id) {
    // L-marking is theta-marking BY A LEXICAL HEAD, and both halves matter.
    // Complementhood alone is not enough: a TP is the sister of C and a VP the
    // sister of I, so a first version marked both of them L-marked, nothing in
    // an ordinary clause came out a BC, and the whole account reported no
    // barriers anywhere. C and I select their complements but assign no theta
    // role, which is the distinction isLexicalCategoryLetter already draws and
    // says so in its own note: a functional head projects a shell over a lexical
    // projection, a lexical head selects arguments.
    if (!isComplementOfHead(id)) return false;
    var n = nodes[id];
    var par = n ? nodes[n.parentId] : null;
    if (!par) return false;
    var kids = par.children || [];
    for (var i = 0; i < kids.length; i++) {
      if (kids[i] === id) continue;
      var sib = nodes[kids[i]];
      if (!sib || !isSyntacticHead(sib)) continue;
      if (isLexicalCategoryLetter(categoryLetterOf(sib))) return true;
    }
    return false;
  }

  function barrierIsBC(cId, bId) {
    if (cId === bId) return false;
    if (!isAncestor(cId, bId)) return false;       // C must dominate B
    return !barrierLMarked(cId);
  }

  // VP AND vP ARE EXCLUDED, AND THE HANDOUT DOES NOT SAY SO. Read literally the
  // definitions make VP a barrier: nothing theta-marks a VP, so it is a BC, and
  // clause (b) makes any non-IP BC a barrier. But (64) settles by example that
  // VP cannot be a barrier — every long movement crosses one — and the handout
  // states that conclusion without amending the definitions to yield it.
  // Chomsky's own way out is adjunction to VP, where a segment is not dominated
  // by the whole category; this program does not model segments, so the
  // exclusion is written here instead.
  //
  // vP is worse: Barriers (1986) predates the vP shell entirely, so there is no
  // reading of the definitions that covers it. Treated like VP, since a tree
  // drawn with a vP would otherwise have two stacked barriers around the verb
  // and nothing could leave a clause at all.
  //
  // Both are engineering decisions taken so the account can run on trees this
  // program draws. They are not derived from the handout and are not presented
  // as if they were.
  function barrierExemptLabel(node) {
    var l = plainLabelOf(node);
    return l === 'VP' || l === 'vP' || l === 'IP' || l === 'TP';
  }

  function barrierIsBarrierFor(aId, bId) {
    var a = nodes[aId];
    if (!a || aId === bId) return false;
    // MAXIMAL PROJECTIONS ONLY. Both clauses of the definition speak of one, and
    // a first version left the bar levels in: V-bar and I-bar are not
    // theta-marked either, so every one of them came out a BC and then a
    // barrier, and a single ordinary clause was crossing a dozen. barLevelOfLabel
    // already distinguishes the three levels and is what the rest of the program
    // asks; maxProjectionOf answers a different question and reads as if it
    // answered this one.
    if (barLevelOfLabel(a.label) !== 2) return false;
    // The exemptions apply to BOTH clauses. Guarding only (b) let VP back in
    // through (a), since a VP does dominate an IP or another BC often enough.
    if (barrierExemptLabel(a)) return false;
    // (b) A is a BC for B and A is not IP.
    if (barrierIsBC(aId, bId)) return true;
    // (a) A is a maximal projection immediately dominating a BC for B.
    //
    // IMMEDIATELY DOMINATING, THROUGH THE BAR LEVELS. The handout draws
    // [CP2 t' that [IP2 ...]] flat, so CP2 is IP2's mother on the page. In a
    // tree with bar levels a CP never has an IP for a daughter — C-bar is always
    // between them — and reading the definition off the child list literally
    // made clause (a) unreachable: no CP ever inherited, and the wh-island case,
    // which turns entirely on inheritance, came out with no barrier.
    //
    // The bar levels of a projection are the projection. So the search descends
    // through A's own bar levels and stops at the first maximal projections
    // below, which are the constituents the handout would have drawn as
    // daughters.
    var frontier = [], queue = (a.children || []).slice();
    while (queue.length) {
      var kid = nodes[queue.shift()];
      if (!kid) continue;
      if (barLevelOfLabel(kid.label) === 2) { frontier.push(kid.id); continue; }
      if (isSyntacticHead(kid)) continue;           // the head itself, not a domain
      queue = queue.concat(kid.children || []);     // a bar level: keep descending
    }
    for (var i = 0; i < frontier.length; i++) {
      if (barrierIsBC(frontier[i], bId)) return true;
    }
    return false;
  }

  // Barriers crossed by one step, counted the way bounding nodes are: walk up
  // from the lower member until the higher one is reached. Each candidate is
  // asked about relative to the LOWER member, which is the thing being moved or
  // governed on this step.
  function crossedBarriers(lowId, highId) {
    var above = {}, h = highId;
    while (h !== null && h !== undefined && nodes[h]) { above[h] = true; h = nodes[h].parentId; }
    var out = [], c = nodes[lowId] ? nodes[lowId].parentId : null;
    while (c !== null && c !== undefined && nodes[c]) {
      if (above[c]) break;
      if (barrierIsBarrierFor(c, lowId)) out.push(nodes[c]);
      c = nodes[c].parentId;
    }
    return out;
  }

