  function doMerge(parentLabel) {
    if (refusedPastSpellOut()) return;
    if (selectedIds.length !== 2) return;
    var firstRoot = getRoot(nodes[selectedIds[0]].id);
    var secondRoot = getRoot(nodes[selectedIds[1]].id);
    if (!firstRoot || !secondRoot) return;
    // Note: same-tree case is now handled separately as internal merge.
    if (firstRoot.id === secondRoot.id) return;

    // firstSide is where the first-selected node goes
    var leftRoot, rightRoot;
    if (firstSide === 'right') {
      leftRoot = secondRoot;
      rightRoot = firstRoot;
    } else {
      leftRoot = firstRoot;
      rightRoot = secondRoot;
    }

    // Omit-vacuous-bar convention: a head + complement was labelled XP because
    // it had no specifier. Merging one now means that node IS a bar level, so
    // demote it — the specifier's arrival is precisely what licenses X'. The
    // new node keeps the XP label the user chose. Only the daughter that is a
    // projection of a head over its complement qualifies.
    if (projectionMode === 'x-bar-nvp') {
      (function demoteIfNeeded() {
        function plainOf(x) { return String(x || '').replace(/<[^>]*>/g, '').trim(); }
        var plainNew = plainOf(parentLabel);
        if (!plainNew) return;
        // The PROJECTING daughter is the one carrying the same label as the
        // node being created — the other is the specifier. Both are phrases,
        // so bar level alone cannot tell them apart.
        var cand = null;
        if (plainOf(leftRoot.label) === plainNew) cand = leftRoot;
        else if (plainOf(rightRoot.label) === plainNew) cand = rightRoot;
        if (!cand) return;
        if (barLevelOfLabel(cand.label) !== 2) return;      // already a bar level
        if (!cand.children || cand.children.length !== 2) return;
        var h = null;
        for (var i = 0; i < cand.children.length; i++) {
          var ch = nodes[cand.children[i]];
          if (ch && barLevelOfLabel(ch.label) === 0) { h = ch; break; }
        }
        if (!h) return;                        // not a head + complement
        cand.label = suggestProjectLabel(h.label);          // XP -> X'
      })();
    }

    // WHICH TREE IS THE MAIN ONE HAS TO BE DECIDED HERE, before the merge, and
    // written down afterwards. It used to be inferred every time — the first
    // root that is neither a leaf nor flagged as a holding-area root — and a
    // merge always produces the HIGHEST id, so the result lost that comparison
    // to any older unflagged root. Merging a piece into the tree on the canvas
    // therefore swapped the two: the result dropped into the holding area and
    // some older piece took its place on the canvas.
    //
    // The unflagged older piece existed because a merge deleted the flag from
    // both of its inputs and set nothing on its output, so anything assembled
    // inside the holding area came out unflagged. Both halves are fixed: the
    // result is flagged according to what went into it, and the main tree is
    // then stated rather than left to be worked out from id order.
    var mainBefore = findMainTreeId();
    var mergedIsMain = (mainBefore === null ||
                        leftRoot.id === mainBefore || rightRoot.id === mainBefore);

    var parentId = nextId++;
    nodes[parentId] = {
      id: parentId,
      label: parentLabel || '',
      word: '',
      aboveWords: [],
      belowWords: [],
      parentId: null,
      children: [leftRoot.id, rightRoot.id],
      isLeaf: false,
      isHead: false   // XP — phrasal projection
    };
    leftRoot.parentId = parentId;
    rightRoot.parentId = parentId;
    delete leftRoot.isStashRoot;
    delete rightRoot.isStashRoot;
    if (mergedIsMain) setMainTree(parentId);
    else nodes[parentId].isStashRoot = true;
    selectedIds = [];
    snapshot();
    render();
  }

  // ============================================================
  // Project (unary projection — wrap a single node in a new parent)
  // ============================================================
  // For X-bar style trees we sometimes need a single-child parent, e.g.
  // [NP [N' [N⁰ John]]]. This is "project": take a node and wrap it in
  // a new parent that has only this one child.
  //
  // The new parent inherits the selected node's old position in the tree:
  //   - If the selected node has a parent, insert the new parent between
  //     them at the same child-index.
  //   - If the selected node is a root, the new parent becomes the new root.

  // Suggest a label for the new parent based on the child's label.
  // Recognizes both unicode (X⁰, X') and ASCII (X0, X') conventions.
  //   X⁰ / X0  → X'
  //   X'       → XP
  //   otherwise → same as child's label (user can edit in popup)
  // Projection notation mode — affects how `Project` predicts a parent
  // label from its child label.
  //   'x-bar': three-tier  X⁰ → X' → XP  (classical X-bar theory; standard
  //            in 1970s-1990s syntax)
  //   'bare':  no intermediate bar level — labels stay the same as the
  //            head until the user manually marks an XP (Bare Phrase
  //            Structure / Minimalist Program convention)
  // Projection-labelling convention. These are three points on ONE dimension,
  // so they are mutually exclusive rather than a pair plus an independent
  // switch:
  //   'x-bar'      traditional X-bar; a head plus complement is X', and the
  //                XP above it may dominate nothing else (a vacuous, i.e.
  //                non-branching, projection).
  //   'x-bar-nvp'  X-bar with no vacuous projections — the relational notion
  //                of bar level (Speas, Fukui; carried into Chomsky 1995 Bare
  //                Phrase Structure), under which a node that does not project
  //                further is already maximal. Merge proposes XP, and adding a
  //                specifier later demotes that node to X'.
  //   'bare'       Bare phrase structure; no bar level is predicted at all.
  var PROJECTION_MODE_KEY = 'merge.syntaxtree.projectionMode.v1';
  var PROJECTION_MODES = ['x-bar', 'x-bar-nvp', 'bare'];
  var projectionMode = (function() {
    var v = null;
    try { v = localStorage.getItem(PROJECTION_MODE_KEY); } catch (e) {}
    if (PROJECTION_MODES.indexOf(v) >= 0) return v;
    // Carry over the setting from when this was a separate toggle.
    try {
      if (localStorage.getItem('merge.syntaxtree.omitVacuousBar.v1') === '1') return 'x-bar-nvp';
    } catch (e) {}
    return 'x-bar';   // default
  })();
  function setProjectionMode(mode) {
    if (PROJECTION_MODES.indexOf(mode) < 0) return;
    if (mode === projectionMode) return;
    projectionMode = mode;
    try { localStorage.setItem(PROJECTION_MODE_KEY, mode); } catch (e) {}
    render();
  }

  // Predict the parent label when the user projects `childLabel`.
  // Behavior depends on the current projectionMode.
  //
  // Rich-text formatting on the *head* (e.g. italic <i>v</i>) is preserved
  // on the predicted parent so that v → v' → vP keep their italic v.
  // Bar / P suffixes themselves are not italicized — that matches typical
  // paper convention (italic head + roman suffix, e.g. *v*' / *v*P).
  function suggestProjectLabel(childLabel) {
    if (!childLabel) return '';
    // Strip rich-text tags for analysis but keep them for the fallback case
    var plain = childLabel.replace(/<[^>]*>/g, '').trim();
    if (!plain) return childLabel;

    // Helper: append a suffix to the rich-text label. If the label is a
    // pure inline-formatted head (e.g. `<i>v</i>` or `<b><i>v</i></b>`),
    // we put the suffix OUTSIDE the wrapping tags so the suffix renders
    // in plain roman. Otherwise we just append the suffix at the end.
    function appendSuffix(richLabel, suffix) {
      return richLabel + suffix;
    }
    // Helper: replace the trailing literal text of a rich label with a
    // new piece of text. Used when transforming X⁰ → X' (the ⁰ at the
    // end of the rendered text gets swapped for ' but any wrapping tags
    // stay intact).
    function replaceTrailingText(richLabel, oldTail, newTail) {
      // richLabel may end in either the raw oldTail or oldTail followed
      // by closing tags. We find the LAST occurrence of oldTail in the
      // string and swap that one piece.
      var idx = richLabel.lastIndexOf(oldTail);
      if (idx < 0) return richLabel + newTail;
      return richLabel.slice(0, idx) + newTail + richLabel.slice(idx + oldTail.length);
    }

    // Bare mode: do not predict any bar level — projection stays at the
    // same label, leaving the user to mark XP explicitly.
    if (projectionMode === 'bare') {
      return childLabel;   // preserve full rich label
    }

    // ----- X-bar mode -----
    // X⁰ / X0 → X' (explicit head-zero notation)
    var m1 = plain.match(/^(.+?)⁰\s*$/);
    if (m1) return replaceTrailingText(childLabel, '⁰', "'");
    var m2 = plain.match(/^(.+?)0\s*$/);
    if (m2 && !/\d$/.test(m2[1])) return replaceTrailingText(childLabel, '0', "'");
    // X' → XP. Accept the typographic prime as well as the ASCII apostrophe:
    // barLevelOfLabel treats both as a bar level, and the two must agree or a
    // label typed with U+2032 gets a second prime appended instead of becoming
    // a phrase.
    var m3 = plain.match(/^(.+?)['\u2032\u2033]\s*$/);
    if (m3) {
      var tail = plain.charAt(plain.replace(/\s+$/, '').length - 1);
      return replaceTrailingText(childLabel, tail, 'P');
    }
    // Already XP — projection stays at XP.
    if (/^.+P$/.test(plain)) return childLabel;
    // Otherwise treat as bare head X → X'  (preserving formatting on X)
    return appendSuffix(childLabel, "'");
  }

  // Suggest the label for an EXTERNAL merge. The projecting daughter is the
  // one lower on the X-bar hierarchy: a head X° projects to X' over its
  // complement, and an X' projects to XP over its specifier. Where both
  // daughters sit at the same level — two XPs, typically adjunction — nothing
  // is proposed, since guessing there would be worse than an empty field.
  // Bare mode proposes nothing either, matching suggestProjectLabel, which
  // deliberately predicts no bar level in that convention.
  function barLevelOfLabel(label) {
    var plain = String(label || '').replace(/<[^>]*>/g, '').trim();
    if (!plain) return -1;
    // A prime marks a bar level however it is written: the ASCII apostrophe,
    // U+2032 PRIME, or U+2033 DOUBLE PRIME. The last is how a second bar
    // level is typed on many keyboards, and without it C″ was read as a
    // category of its own and taken for a HEAD position — while C′′, the
    // same thing typed twice, was read correctly.
    if (/[′″']\s*$/.test(plain)) return 1;               // X' or X''
    if (/⁰\s*$/.test(plain)) return 0;                    // X°
    if (/(?<!\d)0\s*$/.test(plain)) return 0;             // X0
    if (plain.length > 1 && /P\s*$/.test(plain)) return 2; // XP
    return 0;                                             // bare head, e.g. V
  }
  // Returns the label candidates for an external merge, best first. Two are
  // offered rather than one because whether the bar level is kept depends on
  // whether a specifier will be added later, which is not knowable here; the
  // Tree menu setting decides which reading leads.
  function suggestMergeLabels(a, b) {
    if (projectionMode === 'bare') return [];
    var labelA = a ? a.label : '', labelB = b ? b.label : '';
    var la = barLevelOfLabel(labelA), lb = barLevelOfLabel(labelB);
    if (la < 0 || lb < 0) return [];
    if (la !== lb) {
      var head = (la < lb) ? labelA : labelB;
      var bar = suggestProjectLabel(head);            // X° -> X', X' -> XP
      if (barLevelOfLabel(head) !== 0) return [bar];  // X' + spec -> XP only
      var phrase = suggestProjectLabel(bar);          // X° -> X' -> XP
      // Under 'no vacuous projections' the bar level is DERIVED, not chosen:
      // a node that does not project further is already maximal, and one that
      // later does is demoted automatically when the specifier merges.
      if (projectionMode === 'x-bar-nvp') return [phrase];
      return [bar, phrase];
    }
    // Both daughters are phrases. In plain X-bar that means adjunction, where
    // the label is genuinely open, so nothing is proposed. Under 'no vacuous
    // projections' it is the ordinary specifier merge, since a head plus its
    // complement is already labelled XP.
    //
    // Which of two complete phrases projects is NOT recoverable from the drawn
    // structure — it depends on which selects which. It cannot be read off
    // internal shape either: [DP John] drawn as one node abbreviates
    // [DP [D ∅] [NP John]], so a test for "head plus complement" would answer
    // differently for the same tree depending only on how fully it was drawn.
    // Both labels are therefore offered. They are ordered by the X-bar schema
    // XP → Spec X′: the specifier is the left daughter, so the RIGHT daughter
    // is the projecting one and its label leads.
    if (la === 2 && projectionMode === 'x-bar-nvp') {
      var rightLabel = (firstSide === 'right') ? labelA : labelB;
      var leftLabel  = (firstSide === 'right') ? labelB : labelA;
      if (!rightLabel || !leftLabel) return [];
      if (rightLabel === leftLabel) return [rightLabel];
      return [rightLabel, leftLabel];
    }
    return [];
  }

  function suggestMergeLabel(a, b) {
    var c = suggestMergeLabels(a, b);
    return c.length ? c[0] : '';
  }

  function doProject(parentLabel) {
    if (selectedIds.length !== 1) return;
    var childId = selectedIds[0];
    var childNode = nodes[childId];
    if (!childNode) return;

    var newId = nextId++;
    var oldParentId = childNode.parentId;
    // If child was a stash root, the new parent becomes the stash root and
    // child no longer is one.
    var inheritStashRoot = !!childNode.isStashRoot;
    nodes[newId] = {
      id: newId,
      label: parentLabel || '',
      word: '',
      aboveWords: [],
      belowWords: [],
      parentId: oldParentId,  // takes the child's old position
      children: [childId],
      isLeaf: false,
      isHead: false           // intermediate / phrasal projection by convention
    };
    if (inheritStashRoot) nodes[newId].isStashRoot = true;
    childNode.parentId = newId;
    delete childNode.isStashRoot;

    // If child had a parent, swap child for newId in that parent's children
    if (oldParentId !== null && oldParentId !== undefined && nodes[oldParentId]) {
      var oldParent = nodes[oldParentId];
      if (oldParent.children) {
        var idx = oldParent.children.indexOf(childId);
        if (idx >= 0) oldParent.children[idx] = newId;
      }
    }

    selectedIds = [];
    snapshot();
    render();
  }

  // ============================================================
  // Internal Merge (Movement)
  // ============================================================
  // Both selected nodes are in the same tree. Mover (the node that "moves") is
  // copied to a new high position; original location is marked as a trace.
  //
  // Determining mover vs target:
  //   - If one is an ancestor of the other → the descendant is the mover.
  //   - Otherwise (sibling subtrees) → first selected is the mover, second is target.
  //
  // After the operation:
  //   - A new top node is created above the target's old root, with label
  //     copied from the target's current root (i.e. "TP" stays "TP", the user
  //     can edit later).
  //   - The new top has two children: a fresh copy of the mover, and the old
  //     target tree.
  //   - The original mover's location is replaced by a trace node sharing the
  //     same `movementGroup` index as the new copy.
  //   - firstSide governs which side the copy goes on.

  // ============================================================
  // Adjunction (head-to-head movement, e.g. V-to-T)
  // ============================================================
  // Triggered from doInternalMerge when both mover and target are leaves
  // (heads). Unlike phrasal internal merge — which builds a new top node
  // ABOVE the entire target tree — adjunction wraps the target IN PLACE:
  //
  //   Before:                        After:
  //         TP                            TP
  //        /  \                          /  \
  //       T    VP                       T*   VP
  //            |                       / \    |
  //            V                      T   V   ~V~ᵢ
  //            |                      |   |
  //           kiss                    (orig T) (orig V)
  //
  // The wrapper T* keeps the same label as the original T (it's still a T
  // projection). Default order is Kayne-style: target on the left, mover on
  // the right ([T [T_orig] [V_mover]]).
  //
  // The mover node (V) keeps its word and any other content; in its original
  // location we leave a trace, like a phrasal movement.
  //
  // parentLabel from the popup is honored — we use it as the new wrapper's
  // label rather than blindly copying the target's label, in case the user
  // wants to change projection notation (e.g. "T" → "T'").
  function doAdjunction(moverId, targetId, parentLabel) {
    var moverNode = nodes[moverId];
    var targetNode = nodes[targetId];
    if (!moverNode || !targetNode) return;
    if (moverId === targetId) return;
    // Sanity: don't allow adjoining a node into itself or its descendant.
    if (isAncestor(moverId, targetId)) {
      showNotice(t('alert.intoDescendant'));
      return;
    }

    var idx = nextMovementIndex();
    markIfCovert(idx);

    // 1) Create trace node at mover's old location
    var traceId = nextId++;
    nodes[traceId] = {
      id: traceId,
      label: moverNode.label,
      word: '',
      aboveWords: [],
      belowWords: [],
      triangle: false,
      triangleScale: 1.0,
      isLeaf: true,
      isHead: true,
      isTrace: true,
      movementGroup: idx,
      // A TRACE AND ITS ANTECEDENT ARE ONE CONSTITUENT IN TWO PLACES, so they
      // share a referential index. The chain subscript and the referential index
      // are separate systems here — one says which movement this is, the other
      // says what is coindexed with what — and a trace carried only the first.
      // It was therefore invisible to binding, and the constraint on bound
      // anaphora is stated in terms of a trace: a pronoun is read as a variable
      // when the TRACE of a quantifier c-commands it. The binder the program
      // could name was the quantifier in its landing position, which is the one
      // thing that cannot do the binding — an operator there, not an argument.
      //
      // Both trace-creating sites, phrasal and head movement. One of the two
      // would have left the property true of some chains and not others.
      refIndex: moverNode.refIndex,
      parentId: moverNode.parentId,
      children: []
    };
    if (moverNode.parentId !== null && moverNode.parentId !== undefined) {
      var moverParent = nodes[moverNode.parentId];
      if (moverParent && moverParent.children) {
        var pos = moverParent.children.indexOf(moverId);
        if (pos >= 0) moverParent.children[pos] = traceId;
      }
    }

    // 2) Create wrapper node (will replace target in target's parent)
    var wrapperId = nextId++;
    var wrapperLabel = (parentLabel && !richIsEmpty(parentLabel))
      ? parentLabel
      : (targetNode.label || '');
    // Default order is governed by the adjunctionOrder setting (View menu).
    // Kayne-style ('mover-left'): [Wrapper [Mover] [Target_orig]]
    // Alternative   ('target-left'): [Wrapper [Target_orig] [Mover]]
    // User can swap children later either way.
    var leftChildId, rightChildId;
    if (adjunctionOrder === 'target-left') {
      leftChildId = targetId;
      rightChildId = moverId;
    } else {
      leftChildId = moverId;
      rightChildId = targetId;
    }
    nodes[wrapperId] = {
      id: wrapperId,
      label: wrapperLabel,
      word: '',
      aboveWords: [],
      belowWords: [],
      parentId: targetNode.parentId,
      children: [leftChildId, rightChildId],
      isLeaf: false,
      isHead: true   // adjunction wrapper IS still a head projection (X⁰),
                     // even though it has children. This is what allows
                     // further head movement (V→v→T chains).
    };

    // 3) Splice the wrapper into target's parent's children, in target's spot.
    // If target was a root, the wrapper becomes the new root.
    if (targetNode.parentId !== null && targetNode.parentId !== undefined) {
      var targetParent = nodes[targetNode.parentId];
      if (targetParent && targetParent.children) {
        var tpos = targetParent.children.indexOf(targetId);
        if (tpos >= 0) targetParent.children[tpos] = wrapperId;
      }
    }

    // 4) Reparent target and mover under the wrapper
    targetNode.parentId = wrapperId;
    moverNode.parentId = wrapperId;
    moverNode.isCopy = true;
    moverNode.movementGroup = idx;

    selectedIds = [];
    // Adjunction is "standard" — heads don't have to dominate each other
    lastInternalMergeWasNonStandard = false;
    clearCanvasNotice();
    snapshot();
    render();
  }



  // MARKED WHERE THE CHAIN IS BORN. Covert is not a style a reader picks and not
  // a mode the drawing is viewed in: it is a fact about WHEN the movement was
  // made. Recording it here, at the one point a chain comes into existence,
  // means it cannot be set wrongly and cannot drift out of step with the tree.
  //
  // It rides on movementMeta, which is saved with the document, restored with
  // it and carried in undo snapshots — so a chain built after Spell-Out stays
  // covert however the file is put down and picked up again. The dashed drawing
  // is DERIVED from it rather than stored beside it: a line style set by hand
  // would then be a second opinion about the same thing.
  // ONE WAY, AND SAID SO BEFORE IT HAPPENS. A derivation does not run backwards,
  // so this does not come back off — and a control that cannot be undone has to
  // say as much while the reader can still decline. Undo is a different matter
  // and still works: the switch is part of the document state and travels in
  // snapshots, so stepping back past it leaves the tree where it was. What
  // cannot be done is flipping it back while standing still.
  function enterLFMode() {
    if (lfMode) return;
    if (!window.confirm(t('lf.confirm'))) return;
    lfMode = true;
    snapshot();
    render();
    showNotice(t('lf.entered'));
  }

  function markIfCovert(group) {
    if (!lfMode) return;
    if (!movementMeta[group]) movementMeta[group] = {};
    movementMeta[group].covert = true;
  }

  function doInternalMerge(parentLabel) {
    if (selectedIds.length !== 2) return;
    var firstId = selectedIds[0];
    var secondId = selectedIds[1];
    var firstNode = nodes[firstId];
    var secondNode = nodes[secondId];
    if (!firstNode || !secondNode) return;

    // Decide mover and target
    var moverId, targetId;
    var nonStandard = false;
    if (isAncestor(firstId, secondId)) {
      moverId = secondId;
      targetId = firstId;
    } else if (isAncestor(secondId, firstId)) {
      moverId = firstId;
      targetId = secondId;
    } else {
      moverId = firstId;
      targetId = secondId;
      nonStandard = true;
    }

    // ----- Adjunction (head-to-head movement) detection -----
    // If both the mover and the target are HEADS (X⁰), this is a head
    // movement / adjunction case (e.g. V-to-T, or v-to-T after V→v already
    // happened). The result is that target's own node is wrapped:
    // [T [T_orig] [V_mover]], not a new top above the tree root.
    //
    // "Head" means: explicitly flagged isHead, OR (for backward compat with
    // older trees that don't have isHead set) just a leaf. Adjunction
    // wrappers are flagged isHead=true even though they have children, which
    // is what enables further head movement (V→v→T chains).
    //
    // Sibling-style movement is normal between heads (they live in different
    // parts of the tree), so we do NOT trigger the non-standard warning.
    var moverNode_pre = nodes[moverId];
    var targetNode_pre = nodes[targetId];
    function nodeIsHead(n) {
      if (!n) return false;
      if (typeof n.isHead === 'boolean') return n.isHead;
      // Legacy fallback: a leaf with no isHead set is treated as a head.
      return !!n.isLeaf;
    }
    if (moverNode_pre && targetNode_pre &&
        nodeIsHead(moverNode_pre) && nodeIsHead(targetNode_pre) &&
        !moverNode_pre.isTrace && !targetNode_pre.isTrace) {
      // Movement must be UPWARD: the landing site has to c-command the launch
      // site. For phrasal movement that is automatic, since the mover becomes
      // the new top. Head movement adjoins INTO the target, so the target's
      // own position is the landing site — and heads never dominate one
      // another, so the isAncestor test above always fell through to selection
      // order. That silently allowed LOWERING (click T then V and T adjoined
      // down to V). Check c-command explicitly here.
      if (!cCommands(targetId, moverId)) {
        if (cCommands(moverId, targetId)) {
          // Selected in the other order — the intended direction is clear, so
          // fix it rather than making the user redo the selection.
          var swapTmp = moverId; moverId = targetId; targetId = swapTmp;
          moverNode_pre = nodes[moverId]; targetNode_pre = nodes[targetId];
        } else {
          // Neither c-commands the other: this would be sideward movement.
          showNotice(t('alert.moveNotUpward'));
          return;
        }
      }
      doAdjunction(moverId, targetId, parentLabel);
      return;
    }

    var targetRoot = getRoot(targetId);
    if (!targetRoot) return;

    if (moverId === targetRoot.id) {
      showNotice(t('alert.moveRoot'));
      return;
    }
    if (isAncestor(moverId, targetId)) {
      showNotice(t('alert.intoDescendant'));
      return;
    }

    var moverNode = nodes[moverId];
    var targetRootNode = nodes[targetRoot.id];
    // Successive-cyclic movement: if the mover is ALREADY a copy (the highest
    // link of an existing chain), moving it again extends the SAME chain —
    // reuse its movement index instead of allocating a new one. This way the
    // chain keeps one index (e.g. DPᵢ … tᵢ … tᵢ) with multiple coindexed
    // traces, rather than orphaning the original trace.
    var reuseGroup = (moverNode.isCopy && moverNode.movementGroup);
    var idx = reuseGroup ? moverNode.movementGroup : nextMovementIndex();
    markIfCovert(idx);

    // Strategy:
    //   - The MOVER node itself (with its entire subtree) is relocated to the
    //     new high position. Mark it as the copy.
    //   - In its original location, we INSERT a new trace node (fresh id) that
    //     shares the same movementGroup index. The trace inherits only the
    //     mover's label — no word, no children, no triangle. This is the
    //     "ghost" left behind.
    //
    // This way we don't have to deep-copy the subtree.

    // Create the trace node (will go into mover's old slot in its parent)
    var traceId = nextId++;
    nodes[traceId] = {
      id: traceId,
      label: moverNode.label,
      word: '',
      aboveWords: [],
      belowWords: [],
      triangle: false,
      triangleScale: 1.0,
      isLeaf: true,   // trace has no children
      // Inherit headness from the mover — the trace stands in for the mover's
      // syntactic category (X⁰ if the mover was X⁰, XP if it was XP).
      isHead: !!moverNode.isHead,
      isTrace: true,
      movementGroup: idx,
      // A TRACE AND ITS ANTECEDENT ARE ONE CONSTITUENT IN TWO PLACES, so they
      // share a referential index. The chain subscript and the referential index
      // are separate systems here — one says which movement this is, the other
      // says what is coindexed with what — and a trace carried only the first.
      // It was therefore invisible to binding, and the constraint on bound
      // anaphora is stated in terms of a trace: a pronoun is read as a variable
      // when the TRACE of a quantifier c-commands it. The binder the program
      // could name was the quantifier in its landing position, which is the one
      // thing that cannot do the binding — an operator there, not an argument.
      //
      // Both trace-creating sites, phrasal and head movement. One of the two
      // would have left the property true of some chains and not others.
      refIndex: moverNode.refIndex,
      parentId: moverNode.parentId,
      children: []
    };

    // Splice the trace into mover's old parent's children list, in mover's spot
    if (moverNode.parentId !== null && moverNode.parentId !== undefined) {
      var moverParent = nodes[moverNode.parentId];
      if (moverParent && moverParent.children) {
        var pos = moverParent.children.indexOf(moverId);
        if (pos >= 0) {
          moverParent.children[pos] = traceId;
        }
      }
    }

    // Now build new top node above target root, with mover (now the copy) as one child
    var newTopId = nextId++;
    var leftChildId, rightChildId;
    if (firstSide === 'left') {
      leftChildId = moverId;
      rightChildId = targetRoot.id;
    } else {
      leftChildId = targetRoot.id;
      rightChildId = moverId;
    }
    nodes[newTopId] = {
      id: newTopId,
      label: parentLabel || '',
      word: '',
      aboveWords: [],
      belowWords: [],
      parentId: null,
      children: [leftChildId, rightChildId],
      isLeaf: false,
      isHead: false,  // phrasal new top — XP
      // STRUCTURE THAT EXISTS ONLY AT LF. This node is brought into being by the
      // movement: past Spell-Out it is not part of the pronounced tree, and the
      // handout draws it, and the branches under it, dashed — the node quantifier
      // raising creates above TP is drawn exactly that way. Marked on the node
      // rather than worked out from the chain, because the node is what the
      // branches hang from and a chain can be edited away beneath it.
      lfBorn: lfMode || undefined
    };

    // Mover is now a copy living under the new top
    moverNode.parentId = newTopId;
    moverNode.isCopy = true;
    moverNode.movementGroup = idx;

    // Target root used to be a root; now it's a child of newTop
    targetRootNode.parentId = newTopId;

    selectedIds = [];
    if (nonStandard) {
      lastInternalMergeWasNonStandard = true;
      showCanvasNotice(t('notice.nonStandardMovement'));
      console.log('[Merge] non-standard internal merge triggered, notice shown');
    } else {
      lastInternalMergeWasNonStandard = false;
      clearCanvasNotice();
    }
    snapshot();
    render();
  }

  // ============================================================
  // Movement arrows
  // ============================================================
  // Draws an arrow from each trace to its corresponding mover.
  // Returns SVG markup to be concatenated into the main canvas.
  // ============================================================
  // IN-WORD TRACES
  //
  // A trace written inside an unanalysed run — `his daughter would read t_j`
  // — has no node of its own, so a chain link ending there has nothing to
  // point at. The glyph is on screen all the same and its position can be
  // computed, so the arrow is aimed at the LETTER. What this must not do is
  // make the CONTAINING node a member of the chain: that node is a whole
  // clause, and saying it moved is the mistake v202 fixed in another guise.
  // These are therefore DISPLAY anchors only. They carry no movementGroup,
  // take no part in government or in any check, and the link that ends on one
  // is drawn dashed to say that it has no structure behind it.
  // ============================================================

  // Real measurement, used ONLY here. The layout estimates widths as
  // length x size x 0.55, which spaces a tree well enough but cannot locate a
  // glyph inside a string: over a twenty-character prefix the estimate drifts
  // by more than two characters. The word's <text> is anchored middle, so the
  // browser centres the TRUE width on the node's x — true measurement is what
  // finds the glyph, and measuring here leaves the layout untouched.
  var _measureCtx;
