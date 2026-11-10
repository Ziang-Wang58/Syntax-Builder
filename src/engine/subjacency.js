  // SUBJACENCY (Chomsky 1973, 1977; Rizzi 1982).
  //
  //   Movement may not cross more than one bounding node in a SINGLE STEP.
  //
  // Long movement is therefore legal only when it proceeds successive-
  // cyclically, touching down in each intermediate Spec-CP on the way. That is
  // what makes the islands islands: in every one of them the intermediate
  // Spec-CP is already occupied — by a moved wh-phrase, by a relative pronoun,
  // by a null operator, or by an adverbial subordinator — so there is nowhere
  // to touch down and the step has to reach all the way in one go.
  //
  // The program counts what is DRAWN. Whether an intermediate landing site was
  // available is visible in the tree, so nothing has to be inferred: an
  // occupied specifier is an occupied specifier. The one thing that cannot be
  // read off a representation is a DERIVATION — an argument of the form "if
  // this had moved first, that could not have moved at all" is about the order
  // of operations, not about the tree, and no check over a finished tree can
  // reconstruct it.
  // WHAT A COORDINATION COUNTS AS. Its head is `and`, so by ordinary projection
  // the phrase is an &P and nothing else — yet [DP and DP] is selected, theta-
  // marked and agreed with as a DP. That mismatch is the known weak point of
  // the head analysis, and it is not idle here: DP is a bounding node, so
  // whether an &P of DPs counts as one decides how many nodes a step out of a
  // coordination crosses.
  //
  // The rule adopted is the common one: the coordination takes the category of
  // its FIRST conjunct. It is a decision, not something the handout states, and
  // it is confined to this function so that every place asking what category a
  // node is gets the same answer.
  function effectiveLabelOf(n) {
    if (!n) return '';
    if (!isCoordinationNode(n)) return plainLabelOf(n);
    // WHAT COUNTS AS THE SKELETON OF A COORDINATION is derived from the labels
    // the reader registered, not from a fixed list of spellings. Stripping the
    // trailing P off each registered phrase label gives the stem its head and
    // its bar level are written with — &P gives &, ConjP gives Conj — so a
    // notation nobody anticipated works the same as the three built in.
    // Hard-coding the three prefixes made a reader-added label answer with its
    // own bar level instead of its first conjunct.
    var stems = [];
    var list = (specialLexicon && specialLexicon.coordinationLabels) || [];
    for (var si = 0; si < list.length; si++) {
      var stem = String(list[si]).replace(/P$/, '');
      if (stem) stems.push(stem);
    }
    function isSkeleton(lab) {
      for (var j = 0; j < stems.length; j++) {
        if (lab === stems[j] || lab.indexOf(stems[j]) === 0) return true;
      }
      return false;
    }

    var kids = n.children || [];
    for (var i = 0; i < kids.length; i++) {
      var k = nodes[kids[i]];
      if (!k) continue;
      // Skip the head and the intermediate projection: the first CONJUNCT is
      // wanted, and under the head analysis it is the specifier.
      if (isCoordinationNode(k)) continue;
      var lab = plainLabelOf(k);
      if (!lab) continue;
      if (isSkeleton(lab)) continue;
      return lab;
    }
    return plainLabelOf(n);
  }

  // NOT through effectiveLabelOf. A coordination answers as its first conjunct
  // when asked for a binding domain, but a bounding node is read off the label
  // actually written on the node. Letting an &P of DPs bound would make an
  // extraction from a coordinate structure cross two bounding nodes and be
  // reported as a Subjacency violation on top of the coordinate structure one —
  // and the handout does not say the coordinate structure constraint follows
  // from Subjacency. It says so for the left branch and pointedly not here.
  // It would also wrongly bound across-the-board extraction, which is good.
  function isBoundingNode(n) {
    if (!n) return false;
    var lab = plainLabelOf(n);
    if (!lab) return false;
    var list = (specialLexicon.boundingNodes || []);
    // Whole-label comparison. sameCategory() would let N-bar in through NP.
    for (var i = 0; i < list.length; i++) {
      if (lab === String(list[i])) return true;
    }
    return false;
  }

  // The bounding nodes a step from `lowId` up to `highId` crosses: every node
  // that properly dominates the lower position and does not dominate the
  // higher one. The landing site's own containing phrase is therefore not
  // crossed, which is what keeps a subject raised to Spec-TP inside its own TP.
  function crossedBoundingNodes(lowId, highId) {
    var above = {}, h = highId;
    while (h !== null && h !== undefined && nodes[h]) { above[h] = true; h = nodes[h].parentId; }
    var out = [], c = nodes[lowId] ? nodes[lowId].parentId : null;
    while (c !== null && c !== undefined && nodes[c]) {
      if (above[c]) break;
      if (isBoundingNode(nodes[c])) out.push(nodes[c]);
      c = nodes[c].parentId;
    }
    return out;
  }

  // ONE EXTENDED PROJECTION CONTRIBUTES ONE BOUNDING NODE.
  //
  // A nominal drawn as a DP shell has an NP inside it; a nominal drawn without
  // the shell has only the NP. If both spellings are on the bounding list — and
  // both have to be, since either may turn up in a tree — the shell version
  // would be counted twice and one ordinary nominal would exhaust the Subjacency
  // budget on its own.
  //
  // The fix is not to give one spelling priority over the other: that would
  // write a position on the structure of nominals into the code. What is true
  // on any position is that the two nodes are LAYERS OF ONE PROJECTION, and a
  // projection is one domain however many layers are drawn.
  //
  // A lower bounding node belongs to the extended projection of the one above
  // it when THREE things hold: the higher one is a FUNCTIONAL projection, the
  // lower is reached as a COMPLEMENT rather than through a SPECIFIER, and
  // nothing of another category lies in between.
  //
  // The functional clause is what separates a shell from an argument. D over NP
  // is one nominal drawn in two layers. N over CP is a noun and the clause it
  // selects, which is a second domain and has to be counted: it is the whole
  // reason a complex NP is an island, and in a language where CP bounds, the
  // difference decides the verdict rather than merely the arithmetic.
  //
  // The specifier clause is what keeps a sentential subject counting: an NP in
  // Spec-TP is its own domain, not a layer of the clause, which is exactly why
  // extraction out of it is blocked.
  // Is this category letter a LEXICAL one? A functional head projects a shell
  // over a lexical projection; a lexical head selects arguments.
  function isLexicalCategoryLetter(letter) {
    if (!letter) return false;
    for (var i = 0; i < LEXICAL_CATEGORIES.length; i++) {
      if (sameCategory(letter, LEXICAL_CATEGORIES[i])) return true;
    }
    return false;
  }

  function collapseExtendedProjections(list) {
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var lower = list[i], higher = list[i + 1];
      if (higher && !isLexicalCategoryLetter(categoryLetterOf(higher))) {
        var cat = categoryLetterOf(higher), same = true, c = lower.id;
        while (c !== null && c !== undefined && c !== higher.id) {
          var par = nodes[c] ? nodes[c].parentId : null;
          if (par === null || par === undefined || !nodes[par]) { same = false; break; }
          if ((nodes[par].children || [])[0] === c) { same = false; break; }   // via specifier
          if (par !== higher.id && categoryLetterOf(nodes[par]) !== cat) { same = false; break; }
          c = par;
        }
        if (same && categoryLetterOf(lower) !== cat) continue;   // same projection: skip the layer
      }
      out.push(lower);
    }
    return out;
  }

  // Is there a Spec-CP on the path that could have hosted an intermediate
  // trace? This does not change the verdict — a step that crosses two bounding
  // nodes violates Subjacency however the tree came to be drawn that way — but
  // it changes what the message SAYS, and the two cases are pedagogically
  // opposite. An empty specifier means the user has drawn a long step where a
  // short one was available, and the remedy is to add the intermediate trace.
  // An occupied one means the island itself: there was nowhere to land.
  function freeIntermediateSpec(lowId, highId) {
    var above = {}, h = highId;
    while (h !== null && h !== undefined && nodes[h]) { above[h] = true; h = nodes[h].parentId; }
    var c = nodes[lowId] ? nodes[lowId].parentId : null;
    while (c !== null && c !== undefined && nodes[c]) {
      if (above[c]) break;
      var cand = nodes[c];
      if (categoryLetterOf(cand) === 'C' && cand.children) {
        if (cand.children.length === 1) return true;          // no specifier drawn at all
        var spec = nodes[cand.children[0]];
        if (spec && categoryLetterOf(spec) !== 'C' &&
            !hasOvertContent(spec) && !spec.movementGroup) return true;
      }
      c = cand.parentId;
    }
    return false;
  }

  // The occupant of the first Spec-CP on the path, so the message can name
  // WHICH element is in the way. Returns a node id, not text: rendering a word
  // needs the DOM and the engine has to stay usable without one.
  function blockingSpecId(lowId, highId) {
    var above = {}, h = highId;
    while (h !== null && h !== undefined && nodes[h]) { above[h] = true; h = nodes[h].parentId; }
    var c = nodes[lowId] ? nodes[lowId].parentId : null;
    while (c !== null && c !== undefined && nodes[c]) {
      if (above[c]) break;
      var cand = nodes[c];
      if (categoryLetterOf(cand) === 'C' && cand.children && cand.children.length > 1) {
        var spec = nodes[cand.children[0]];
        if (spec && categoryLetterOf(spec) !== 'C' && hasOvertContent(spec)) return spec.id;
      }
      c = cand.parentId;
    }
    return null;
  }

  // WHICH ISLAND, when the tree settles it.
  //
  // Four kinds can be read off a drawing. A nominal on the path that is itself
  // a specifier is a sentential subject. A nominal with the clause inside it is
  // a complex NP. Otherwise, whatever sits in the way in Spec-CP names the
  // kind: a phrase moved there from elsewhere makes it a wh-island, an adverbial
  // subordinator an adjunct clause.
  //
  // ONE DISTINCTION CANNOT BE READ OFF A TREE and is deliberately not guessed.
  // Inside a complex NP, a relative clause and a complement clause of a noun are
  // drawn alike whenever the specifier holds nothing but this chain's own
  // intermediate trace; they differ in whether anything inside the clause is
  // bound by the head noun, which is a fact about the reading and not about the
  // shape. A relative pronoun or an operator in that specifier does settle it,
  // and only then is it named. Otherwise the message says complex NP, which is
  // true of both. Saying the wrong one would teach the wrong thing, and a
  // reader has no way to tell that the program was guessing.
  function pathNodesBetween(lowId, highId) {
    var above = {}, h = highId;
    while (h !== null && h !== undefined && nodes[h]) { above[h] = true; h = nodes[h].parentId; }
    var out = [], c = nodes[lowId] ? nodes[lowId].parentId : null;
    while (c !== null && c !== undefined && nodes[c]) {
      if (above[c]) break;
      out.push(nodes[c]);
      c = nodes[c].parentId;
    }
    return out;
  }

  // IS THIS CLAUSE A COMPLEMENT OF THE HEAD, OR ADJOINED?
  //
  // One test, used twice. A complement clause is the sister of the head that
  // selects it; an adjoined clause is the sister of a bar level or a phrase.
  // Over V that separates a complement clause from an adjunct clause; over N it
  // separates a complement clause of a noun from a relative clause, and it is
  // the structural face of the difference a reader is taught to hear — a
  // relative clause has a gap inside it bound by the head noun, which is why it
  // MODIFIES rather than completes, and modifiers adjoin.
  //
  // Returns 'complement', 'adjunct', or null when the tree is too flat to say —
  // a nominal drawn without its bar level gives no answer, and inventing one
  // would be reading a distinction into a drawing that does not make it.
  function clauseAttachment(cp) {
    if (!cp) return null;
    var par = nodes[cp.parentId];
    if (!par) return null;
    var kids = par.children || [];
    if (kids.length < 2) return null;
    for (var i = 0; i < kids.length; i++) {
      if (kids[i] !== cp.id && nodes[kids[i]] && isSyntacticHead(nodes[kids[i]])) return 'complement';
    }
    return 'adjunct';
  }

  function islandKindOf(lowId, highId, group) {
    var path = pathNodesBetween(lowId, highId);
    var i, q, blockedCP = null, nominal = null, clauseInside = null;
    for (i = 0; i < path.length; i++) {
      var n = path[i];
      // THE MAXIMAL PROJECTION ONLY. A C-bar has the category C and two
      // daughters too, and a phrase adjoined to it -- a quantifier raised at
      // LF, say -- is its first daughter; read as an occupied Spec-CP, that
      // made a root clause an adjunct island for a second quantifier that
      // never left it.
      if (categoryLetterOf(n) === 'C' && barLevelOfLabel(plainLabelOf(n)) === 2 && (n.children || []).length > 1) {
        var sp = nodes[n.children[0]];
        if (sp && categoryLetterOf(sp) !== 'C' && hasOvertContent(sp) &&
            sp.movementGroup !== group && !blockedCP) blockedCP = n;
      }
      if (!nominal && isBoundingNode(n) && categoryLetterOf(n) === 'N') {
        // The clause sits below a bar level, so look down the path rather than
        // at the previous element. A nominal with no clause in it is not a
        // complex NP at all: a picture of t crosses one and is no such island.
        for (q = 0; q < i; q++) {
          if (categoryLetterOf(path[q]) === 'C' && isAncestor(n.id, path[q].id)) {
            nominal = n; clauseInside = path[q]; break;
          }
        }
      }
    }
    if (nominal) {
      var par = nodes[nominal.parentId];
      if (par && (par.children || [])[0] === nominal.id) return 'sententialSubject';
      // Which kind of complex NP, read off the attachment rather than off what
      // happens to be sitting in Spec-CP. The earlier test asked whether the
      // specifier held something other than this chain's own trace, which said
      // nothing at all about the relative clause of the handout's (4b) first
      // analysis, where the specifier holds exactly that. The attachment says it
      // in every case the tree draws the bar level.
      var att = clauseAttachment(clauseInside);
      if (att === 'complement') return 'complexNPComplement';
      if (att === 'adjunct') return 'complexNPRelative';
      return 'complexNP';
    }
    if (blockedCP) {
      // Same test as above: an adjoined clause is an adjunct clause, and
      // testing the subordinator instead would have meant either a word list or
      // a demand that the reader label `after` as an AdvP.
      // The attachment kind is 'adjunct'; the ISLAND is adjunctIsland, which is
      // what the CED calls the same configuration. Two names for one island had
      // it listed twice, under two names, whenever both principles were silenced.
      if (clauseAttachment(blockedCP) === 'adjunct') return 'adjunctIsland';
      // A selected clause whose Spec-CP holds something overt that is not a
      // C and not this chain's own trace: a wh-island. WHATEVER PUT THE
      // OCCUPANT THERE. This once demanded a movement chain on the occupant,
      // so a wh-phrase moved into Spec-CP made the island and whether,
      // base-generated there, made none -- while Subjacency, applying the
      // same occupancy test, said in the same notice that the specifier was
      // occupied by whether. The constraint is about the position being
      // filled, not about how it was filled. A complementizer drawn without
      // its bar level is still excluded above, by its C label.
      return 'whIsland';
    }
    return null;
  }

  // AN ISLAND IS A CONFIGURATION, NOT A VERDICT. islandKindOf reads one off the
  // path of a step -- an occupied Spec-CP, a clause adjoined rather than
  // selected, a nominal with a clause inside it -- and none of that depends on
  // which locality framework is in force. But it was only ever asked from
  // inside checkSubjacency, after that framework had counted more than one
  // obstacle; under barriers the classic islands count one barrier or none,
  // so the wh-island lost its name and the adjunct and complex-NP cases left
  // the notice altogether. Nothing on screen said an island had been crossed,
  // because the one principle that would have said so had not fired.
  //
  // The rule is the one the master switch already follows for the principles
  // under it: the island is the phenomenon and the principles are accounts of
  // it, and a phenomenon is reported whether or not an account of it is
  // available in the framework chosen. So every A-bar step is asked on its
  // own, and each settled answer becomes a row that states the configuration
  // and names no principle -- the shape the Ross constraints take. Where a
  // principle does fire and names the same island, the notice folds the two
  // into one row (see mergeRow). The walk is the one checkSubjacency makes,
  // so the two agree on which steps there are.
  function islandConfigurations() {
    var out = [], seen = {}, keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var n = nodes[keys[i]];
      if (!n || !n.movementGroup || seen[n.movementGroup]) continue;
      seen[n.movementGroup] = true;
      var chain = chainLandingKinds(n.movementGroup);
      if (!chain) continue;
      var mover = null;
      for (var c = 0; c < chain.length; c++) if (chain[c].node.isCopy) mover = chain[c].node;
      if (!mover || isSyntacticHead(mover)) continue;
      if (landingKindOf(mover.id) !== 'A-bar') continue;
      for (var k = 0; k < chain.length - 1; k++) {
        var low = chain[k].node, high = chain[k + 1].node;
        var kind = islandKindOf(low.id, high.id, n.movementGroup);
        // A non-clausal adjunct or subject is not a clause the classifier
        // knows, and is an island all the same: the domain shape decides.
        if (!kind) kind = domainIslandKindOf(low.id, high.id);
        if (!kind) continue;                       // the tree did not settle it
        // The reason is what the marker on the tree shows for this row; the
        // island's own name is the whole of what a configuration row says.
        out.push({ nodeId: high.id, condition: 'island', group: n.movementGroup, island: kind,
                   reason: 'movement.island.' + kind });
      }
    }
    return out;
  }

