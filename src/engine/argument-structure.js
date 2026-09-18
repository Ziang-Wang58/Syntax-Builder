  // ARGUMENT POSITIONS, SHOWN AND NOT JUDGED.
  //
  // Theta theory proper -- which role a phrase bears, whether a predicate has
  // handed out each of its roles exactly once -- lives in the lexicon and in
  // meaning, and is not on the tree. The program does not model the theta
  // criterion, and says so with the known limits. What IS on the tree is the
  // structural half: a complement is the sister of a head and is theta-marked
  // by it directly; the specifier of TP is the external argument position; an
  // adjunct is the sister of a bar level or a phrase and is no argument
  // position at all. The ECP already reads theta government off exactly that
  // shape (isComplementOfHead), and the right-click menu shows relations the
  // tree has decided, so this is where it goes: one line, not a mark, and
  // nothing any check reads.
  //
  // Returns { kind, head } or null. kind is 'complement' (head: the selecting
  // head), 'subject' (Spec-TP; head: the TP), 'specifier' (the first daughter
  // of some other XP; head: that XP) or 'adjunct'. null for a head, a bar
  // level, a root, or a unary projection, where there is nothing to say.
  //
  // A first daughter of XP is reported as its specifier. Adjunction to XP is
  // drawn the same way and cannot be told apart, which is the same limit the
  // A/A-bar classification of a landing site already lives with.
  function argumentPositionOf(nodeId) {
    var n = nodes[nodeId];
    if (!n || n.parentId === null || n.parentId === undefined) return null;
    if (isSyntacticHead(n)) return null;
    if (/['\u2032\u2033]\s*$/.test(plainLabelOf(n))) return null;
    var par = nodes[n.parentId];
    if (!par || !par.children || par.children.length < 2) return null;
    if (isComplementOfHead(nodeId)) {
      for (var i = 0; i < par.children.length; i++) {
        var s = nodes[par.children[i]];
        if (s && s.id !== n.id && isSyntacticHead(s)) return { kind: 'complement', head: governorDisplayName(s), headId: s.id };
      }
    }
    var parLabel = plainLabelOf(par);
    if (par.children[0] === n.id && /P$/.test(parLabel)) {
      return { kind: sameCategory(categoryLetterOf(par), 'T') ? 'subject' : 'specifier', head: parLabel, headId: par.id };
    }
    return { kind: 'adjunct', head: parLabel, headId: par.id };
  }
