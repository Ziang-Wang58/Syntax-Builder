  // IMPROPER MOVEMENT.
  //
  // A chain may go [A-bar … A … A] — something moves within the A-system and
  // then out of it, as a wh-phrase does when it raises to an ECM subject
  // position and only then to Spec-CP. What it may not do is the reverse:
  // once a constituent has reached an A-bar position it cannot move back into
  // an A-position. [A … A-bar … A] is improper.
  //
  // Read from the base upward, the rule is that A-bar landings must all come
  // after the A landings: the first A-bar hop closes the A-system for good.
  // This is a claim about the CHAIN, not about any one node, so it is checked
  // per chain and reported on the offending landing site.
  function checkImproperMovement() {
    var out = [], seen = {}, keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var n = nodes[keys[i]];
      if (!n || !n.movementGroup || seen[n.movementGroup]) continue;
      seen[n.movementGroup] = true;
      var chain = chainLandingKinds(n.movementGroup);
      if (!chain) continue;
      // Head movement is governed by the ECP, not by this constraint.
      var mover = null;
      for (var c = 0; c < chain.length; c++) if (chain[c].node.isCopy) mover = chain[c].node;
      if (!mover || isSyntacticHead(mover)) continue;
      var sawAbar = false;
      for (var k = 0; k < chain.length; k++) {
        var kind = chain[k].kind;
        if (kind === 'A-bar') { sawAbar = true; continue; }
        if (kind === 'A' && sawAbar) {
          out.push({ nodeId: chain[k].node.id, condition: 'improper',
                     reason: 'movement.violation.improper', group: n.movementGroup });
          break;                       // one report per chain is enough
        }
      }
    }
    return out;
  }

  // THE DOUBLY FILLED COMP FILTER (Chomsky & Lasnik 1977).
  //
  //   *[CP wh-XP [C' [C0 that] ... ]]  where the wh-phrase is overt
  //
  // In modern English an overt wh-phrase in Spec-CP and an overt complementiser
  // in that CP's head cannot both appear. The remedy is the null operator: with
  // `that` present the specifier is filled by Op, the silent counterpart of
  // which, which is why this check and the operator checks belong together.
  //
  // Other languages allow the configuration — Dutch, Flemish and Bavarian
  // German all front a wh-phrase over an overt complementiser — so this is a
  // check to switch off, not a truth about language.
  function checkDoublyFilledComp() {
    var out = [], keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var cp = nodes[keys[i]];
      if (!cp || !cp.children || cp.children.length !== 2) continue;
      if (categoryLetterOf(cp) !== 'C') continue;
      var spec = nodes[cp.children[0]], bar = nodes[cp.children[1]];
      if (!spec || !bar) continue;
      // The specifier must be overt: a null operator or an empty category is
      // exactly what the filter leaves room for.
      if (isNullOperatorNode(spec)) continue;
      if (!hasOvertContent(spec)) continue;
      // And the head must hold an overt COMPLEMENTISER. An auxiliary that has
      // raised into C is not one: English inverts an auxiliary over a fronted
      // wh-phrase in every matrix question, so counting that as a filled COMP
      // would star `Who does John like?`. What the filter rules out is a
      // base-generated complementiser standing under a moved wh-phrase, so a
      // C occupied by a chain member is passed over, as is a complex C built
      // by head adjunction.
      var head = null;
      if (categoryLetterOf(bar) === 'C' && bar.children) {
        for (var b = 0; b < bar.children.length; b++) {
          var ch = nodes[bar.children[b]];
          if (ch && isSyntacticHead(ch) && categoryLetterOf(ch) === 'C') head = ch;
        }
      }
      if (!head || !hasOvertContent(head)) continue;
      if (headHoldsMovedElement(head)) continue;
      // Only a COMPLEMENTISER fills COMP for this purpose. An auxiliary in C
      // got there by head movement, which English requires over a fronted
      // wh-phrase in every matrix question, so treating it as a filled COMP
      // would star `Who does John like?`. Whether the movement is drawn or the
      // auxiliary simply written into C, the word itself tells them apart, so
      // the filter consults the complementiser list rather than guessing.
      if (!isComplementiserWord(head)) continue;
      out.push({ nodeId: head.id, condition: 'dfc',
                 reason: 'movement.violation.doublyFilledComp' });
    }
    return out;
  }

  // Is the word in this C head a complementiser? The list is a theory setting,
  // since which words are complementisers is data.
  function isComplementiserWord(head) {
    var w = bareSymbolOf(head && head.word).toLowerCase();
    if (!w) return false;
    var list = specialLexicon.complementisers || [];
    for (var i = 0; i < list.length; i++) {
      if (String(list[i]).toLowerCase() === w) return true;
    }
    return false;
  }

  // Is this C position occupied by something that MOVED there rather than by a
  // complementiser drawn from the lexicon? True for the head itself being a
  // chain member, and for a complex head built by adjunction, which is how
  // T-to-C is drawn.
  function headHoldsMovedElement(head) {
    if (!head) return false;
    if (head.movementGroup) return true;
    if (head.children) {
      for (var i = 0; i < head.children.length; i++) {
        var ch = nodes[head.children[i]];
        if (ch && (ch.movementGroup || ch.isCopy || ch.isTrace)) return true;
      }
    }
    return false;
  }

  // Does this node, or the subtree under it, pronounce anything? An empty
  // head, a trace and a node whose word is a null sign are all covert.
  function hasOvertContent(node) {
    if (!node) return false;
    if (node.isTrace) return false;
    var w = bareSymbolOf(node.word);
    if (w && w !== '\u2205' && w !== '\u00D8' && w !== 'e' && w !== 't') return true;
    if (!node.children) return false;
    for (var i = 0; i < node.children.length; i++) {
      if (hasOvertContent(nodes[node.children[i]])) return true;
    }
    return false;
  }

  // A null operator must stand in an A-bar position and must bind a variable.
  function checkNullOperators() {
    var out = [], keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var op = nodes[keys[i]];
      if (!op || !isNullOperatorNode(op)) continue;
      if (landingKindOf(op.id) !== 'A-bar') {
        out.push({ nodeId: op.id, condition: 'op',
                   reason: 'movement.violation.opNotAbar' });
        continue;
      }
      // The variable it binds: a trace sharing its chain, or a coindexed
      // element it c-commands.
      var bound = false;
      for (var j = 0; j < keys.length; j++) {
        var o = nodes[keys[j]];
        if (!o || o.id === op.id) continue;
        var sameChain = op.movementGroup && o.movementGroup === op.movementGroup && o.isTrace;
        var sameIndex = bindingIndexOf(op) && bindingIndexOf(o) === bindingIndexOf(op);
        if ((sameChain || sameIndex) && cCommands(op.id, o.id)) { bound = true; break; }
      }
      if (!bound) {
        out.push({ nodeId: op.id, condition: 'op',
                   reason: 'movement.violation.opBindsNothing' });
      }
    }
    return out;
  }

