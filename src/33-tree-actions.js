  // ============================================================
  // ACTIONS
  // ============================================================
  // WHAT MAY STILL HAPPEN AFTER SPELL-OUT. Move-alpha and delete-alpha, and
  // nothing else: the lexicon feeds D-Structure, so no new lexical material
  // enters a derivation once it has passed Spell-Out. External merge is
  // therefore refused past that point, and internal merge — which is movement —
  // is not.
  //
  // Refused rather than hidden. A control that vanishes leaves a reader
  // wondering what they did wrong; one that says why is the rule being taught,
  // which is the whole reason this mode restricts anything at all.
  function refusedPastSpellOut() {
    if (!lfMode) return false;
    showNotice(t('lf.refused'));
    return true;
  }

  function addLeafNode(label, word, above, below, refIndex, nominalType, triangle, scopeBearing) {
    var id = nextId++;
    nodes[id] = {
      id: id,
      label: label || '',
      word: '',
      aboveWords: [],
      belowWords: [],
      triangle: !!triangle,
      triangleScale: 1.0,
      parentId: null,
      children: [],
      isLeaf: true,
      isHead: true   // X⁰ — distinguishes from XP wrappers; used by adjunction detection
    };
    var ri = (refIndex || '').trim();
    if (ri) nodes[id].refIndex = ri;
    propagateRefIndexAcrossChain(id);
    var nt = (nominalType || '').trim();
    if (nt) nodes[id].nominalType = nt;
    if (scopeBearing) nodes[id].scopeBearing = true;
    setWordContent(nodes[id], word || '', above || [], below || []);
    snapshot();
    render();
  }

  function renameLeafNode(id, label, word, above, below, refIndex) {
    if (!nodes[id]) return;
    var newLabel = label || '';
    var newWord = word || '';
    var newAbove = (above || []).slice();
    var newBelow = (below || []).slice();
    var newRefIndex = (refIndex || '').trim();
    var n = nodes[id];
    var oldAbove = n.aboveWords || [];
    var oldBelow = n.belowWords || [];
    var changed = n.label !== newLabel
                || (n.word || '') !== newWord
                || (n.refIndex || '') !== newRefIndex
                || oldAbove.length !== newAbove.length
                || oldBelow.length !== newBelow.length;
    if (!changed) {
      for (var i = 0; i < newAbove.length; i++) {
        if ((oldAbove[i] || '') !== (newAbove[i] || '')) { changed = true; break; }
      }
    }
    if (!changed) {
      for (var j = 0; j < newBelow.length; j++) {
        if ((oldBelow[j] || '') !== (newBelow[j] || '')) { changed = true; break; }
      }
    }
    if (!changed) return;
    n.label = newLabel;
    propagateLabelAcrossChain(id);
    if (newRefIndex) n.refIndex = newRefIndex; else delete n.refIndex;
    propagateRefIndexAcrossChain(id);
    setWordContent(n, newWord, newAbove, newBelow);
    snapshot();
    render();
  }

  // A trace is a COPY of the mover (§2.4), so the two cannot carry different
  // categories: the label is one fact about the CHAIN, not one held separately
  // by each member. doInternalMerge sets it when the trace is created, but
  // nothing kept the two in step afterwards, so relabelling the landing site
  // left the trace behind. It shows up most after an import, where a chain
  // often arrives labelled ? at both ends and only the top gets corrected.
  // Editing ANY member now relabels the rest; which end the user works from is
  // their business. The word does not travel, a trace being unpronounced.
  //
  // THE REFERENTIAL INDEX DOES TRAVEL, and this note used to say the opposite —
  // that it is a separate system whose values are not shared along a chain. The
  // first half is true and the conclusion drawn from it was not. A chain is one
  // constituent in several positions, so its members are necessarily coindexed,
  // and the constraint on bound anaphora is stated in terms of the TRACE of a
  // quantifier: with the index stopping at the landing site, a trace could bind
  // nothing and the reading could not be drawn at all.
  // COPIED AT CREATION IS NOT KEPT IN STEP. The trace took the index from the
  // mover when it was made, which is right and is not enough: the index is
  // usually typed AFTER the movement is drawn, and a value copied once stays at
  // whatever it was copied from. Propagated on every edit instead, from whichever
  // member the reader is working on.
  function propagateRefIndexAcrossChain(id) {
    var n = nodes[id];
    if (!n || !n.movementGroup) return;
    var keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var o = nodes[keys[i]];
      if (!o || o.id === n.id) continue;
      if (o.movementGroup !== n.movementGroup) continue;
      if (n.refIndex) o.refIndex = n.refIndex; else delete o.refIndex;
    }
  }

  function propagateLabelAcrossChain(id) {
    var n = nodes[id];
    if (!n || !n.movementGroup) return;
    var keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var o = nodes[keys[i]];
      if (!o || o.id === n.id) continue;
      if (o.movementGroup !== n.movementGroup) continue;
      o.label = n.label;
    }
  }

  function renameInternalNode(id, label) {
    if (!nodes[id]) return;
    var newLabel = label || '';
    if (nodes[id].label === newLabel) return;
    nodes[id].label = newLabel;
    propagateLabelAcrossChain(id);
    snapshot();
    render();
  }

  // Live updates during editing — no snapshot, just re-render so the user
  // sees the tree update in real time. Snapshot is taken once when the popup closes.
  function liveUpdateLeaf(id, label, word, above, below, refIndex, nominalType, scopeBearing) {
    if (!nodes[id]) return;
    nodes[id].label = label || '';
    propagateLabelAcrossChain(id);
    var ri = (refIndex || '').trim();
    if (ri) nodes[id].refIndex = ri; else delete nodes[id].refIndex;
    propagateRefIndexAcrossChain(id);
    var nt = (nominalType || '').trim();
    if (nt) nodes[id].nominalType = nt; else delete nodes[id].nominalType;
    if (scopeBearing) nodes[id].scopeBearing = true; else delete nodes[id].scopeBearing;
    setWordContent(nodes[id], word || '', above || [], below || []);
    render();
  }
  function liveUpdateInternal(id, label, refIndex, nominalType, scopeBearing) {
    if (!nodes[id]) return;
    nodes[id].label = label || '';
    propagateLabelAcrossChain(id);
    // Binding annotation on a PHRASAL node (e.g. DPᵢ): the binder of an
    // anaphor is the whole DP, so the index belongs on the phrase itself.
    if (arguments.length > 2) {
      var ri = (refIndex || '').trim();
      if (ri) nodes[id].refIndex = ri; else delete nodes[id].refIndex;
      propagateRefIndexAcrossChain(id);
      var nt = (nominalType || '').trim();
      if (nt) nodes[id].nominalType = nt; else delete nodes[id].nominalType;
      if (scopeBearing) nodes[id].scopeBearing = true; else delete nodes[id].scopeBearing;
    }
    render();
  }
  // Called when an edit popup closes — if the value differs from the original,
  // record one snapshot so undo can revert the entire edit session as one step.
  function commitEditSnapshot(id, origLabel, origWord, origAbove, origBelow, origRefIndex, origNominalType, origScopeBearing) {
    if (!nodes[id]) return;
    var n = nodes[id];
    var curAbove = n.aboveWords || [];
    var curBelow = n.belowWords || [];
    var oa = origAbove || [];
    var ob = origBelow || [];
    var changed = n.label !== origLabel
                || (n.word || '') !== (origWord || '')
                || (n.refIndex || '') !== (origRefIndex || '')
                || (n.nominalType || '') !== (origNominalType || '')
                || !!n.scopeBearing !== !!origScopeBearing
                || curAbove.length !== oa.length
                || curBelow.length !== ob.length;
    if (!changed) {
      for (var i = 0; i < curAbove.length; i++) {
        if ((curAbove[i] || '') !== (oa[i] || '')) { changed = true; break; }
      }
    }
    if (!changed) {
      for (var j = 0; j < curBelow.length; j++) {
        if ((curBelow[j] || '') !== (ob[j] || '')) { changed = true; break; }
      }
    }
    if (changed) snapshot();
  }

  function swapChildren(id) {
    var node = nodes[id];
    if (!node || !node.children || node.children.length !== 2) return;
    var tmp = node.children[0];
    node.children[0] = node.children[1];
    node.children[1] = tmp;
    snapshot();
    render();
  }

  function toggleTriangle(id) {
    var node = nodes[id];
    if (!node || !node.isLeaf) return;
    node.triangle = !node.triangle;
    if (node.triangleScale === undefined) node.triangleScale = 1.0;
    snapshot();
    render();
  }

  // Collapse an internal node into a triangle (abbreviate its subtree). The
  // subtree is preserved (non-destructive) — only hidden and drawn as a
  // triangle over its pronounced yield. Reversible via expandNode().
  function collapseNode(id) {
    var node = nodes[id];
    if (!node || !node.children || node.children.length === 0) return;
    if (node.collapsed) return;
    node.collapsed = true;
    if (node.triangleScale === undefined) node.triangleScale = 1.0;
    // Collapsing hides any selected descendant — clear selection to avoid a
    // dangling selection badge on a now-invisible node.
    selectedIds = selectedIds.filter(function(sid) {
      return !hasCollapsedAncestor(nodes[sid]);
    });
    snapshot();
    render();
  }
  function expandNode(id) {
    var node = nodes[id];
    if (!node || !node.collapsed) return;
    node.collapsed = false;
    snapshot();
    render();
  }
  function toggleCollapse(id) {
    var node = nodes[id];
    if (!node) return;
    if (isCollapsed(node)) expandNode(id);
    else collapseNode(id);
  }

  // Delete a stash subtree — removes the node and all its descendants.
  // Only allowed for stash items (i.e. roots that aren't part of the main tree).
  // Internal version: does the work but does NOT take a snapshot. Returns true
  // if anything was deleted.
  function _deleteStashSubtreeRaw(rootId) {
    var node = nodes[rootId];
    if (!node) return false;
    // Must be a root (no parent)
    if (node.parentId !== null) return false;
    // MUST NOT BE THE TREE ON THE CANVAS — and what is on the canvas is decided
    // by where render draws things, which is exactly what stashIdsInOrder says.
    // Asking findMainTreeId gave a different answer for one case: it has a
    // fallback treating a lone root as the tree even when that root is a leaf,
    // so that Shift+M has something to merge into on an otherwise empty canvas.
    // render never promotes a leaf, so a single new leaf was drawn in the
    // holding area AND reported here as the main tree, and its delete button
    // refused to do anything.
    //
    // The question this guard means to ask is whether the node is in the
    // holding area at all, so it asks that.
    if (stashIdsInOrder().indexOf(rootId) < 0) return false;

    var toDelete = [];
    function collect(id) {
      toDelete.push(id);
      var n = nodes[id];
      if (n.children) {
        for (var i = 0; i < n.children.length; i++) collect(n.children[i]);
      }
    }
    collect(rootId);

    selectedIds = selectedIds.filter(function(sid) { return toDelete.indexOf(sid) < 0; });
    for (var k = 0; k < toDelete.length; k++) delete nodes[toDelete[k]];
    return true;
  }

  // Single-delete API: deletes one stash subtree, takes a snapshot, re-renders.
  function deleteStashSubtree(rootId) {
    if (_deleteStashSubtreeRaw(rootId)) {
      snapshot();
      render();
    }
  }

  // Batch-delete API: deletes multiple stash subtrees as a single undoable
  // operation. Takes ONE snapshot at the end.
  // Same shape as deleting from the main tree: an asker and a doer. The holding
  // area used to delete without asking at all, which was an accident of history
  // rather than a decision — a reader clearing several pieces at once has more
  // at stake than one taking a single subtree out of the main tree, not less.
  //
  // The threshold is the same and for the same reason: ask only when more than
  // one node goes. Pulling one leaf out of the holding area is cheap.
  function deleteStashSubtrees(rootIds) {
    var total = 0;
    for (var i = 0; i < rootIds.length; i++) {
      total += countSubtreeNodes(rootIds[i]);
    }
    if (total <= 1) { performDeleteStashSubtrees(rootIds); return; }
    confirmAtNode(rootIds[0],
      t('confirm.deleteSubtree', { n: total }),
      t('confirm.delete'),
      function() { performDeleteStashSubtrees(rootIds); });
  }

  function performDeleteStashSubtrees(rootIds) {
    var anyDeleted = false;
    var removed = 0;
    for (var i = 0; i < rootIds.length; i++) {
      var n = countSubtreeNodes(rootIds[i]);
      if (_deleteStashSubtreeRaw(rootIds[i])) { anyDeleted = true; removed += n; }
    }
    if (anyDeleted) {
      snapshot();
      render();
      noticeDeleted(removed);
    }
  }

  // ============================================================
  // Main-tree node operations: unmerge & delete-subtree
  // ============================================================
  // These operate on nodes that are part of the main tree (i.e. their root is
  // the main tree root, not a stash item).

  // Unmerge: remove the given node from the tree, and promote its children to
  // be independent stash items. The node itself is deleted. Information is
  // preserved (children survive; only the parent label is lost).
  //
  // Special case: a node with zero children has nothing to promote, so unmerge
  // simply removes the node itself (equivalent to delete subtree).
  //
  // Parent is NOT auto-cleaned even if it becomes empty after the removal —
  // the user can choose to unmerge / delete the parent separately.
  //
  // Only valid for non-leaf nodes. For leaves, use deleteSubtreeFromTree().
  // Helper: collect movement groups affected by deleting `deletedIds`. For
  // each affected group, the OTHER members (still alive) are stripped of their
  // movement marks (becoming plain nodes again). The movementMeta entry for
  // the group is also removed.
  //
  // Call this BEFORE actually deleting the nodes from `nodes`, so we can read
  // their movementGroup. The deletion itself is the caller's job.
  function cleanupMovementForDeleted(deletedIdsSet) {
    var affectedGroups = {};
    for (var did in deletedIdsSet) {
      var n = nodes[did];
      if (n && n.movementGroup) affectedGroups[n.movementGroup] = true;
    }
    var groupKeys = Object.keys(affectedGroups);
    if (groupKeys.length === 0) return;

    // For each affected group, strip movement marks from any survivors.
    var allKeys = Object.keys(nodes);
    for (var i = 0; i < allKeys.length; i++) {
      var nn = nodes[allKeys[i]];
      if (!nn.movementGroup) continue;
      if (deletedIdsSet[allKeys[i]]) continue;  // about to be deleted anyway
      if (affectedGroups[nn.movementGroup]) {
        delete nn.movementGroup;
        delete nn.isCopy;
        delete nn.isTrace;
      }
    }
    // Remove movementMeta entries for affected groups
    for (var g = 0; g < groupKeys.length; g++) {
      delete movementMeta[groupKeys[g]];
    }
  }

  // ============================================================
  // Main-tree node deletion: unmerge & delete-subtree
  // ============================================================

  function unmergeNode(nodeId) {
    var node = nodes[nodeId];
    if (!node) return;
    if (node.isLeaf) return;

    // Promote each child to be a stash root (no-op if there are no children)
    if (node.children) {
      for (var i = 0; i < node.children.length; i++) {
        var child = nodes[node.children[i]];
        if (child) child.parentId = null;
      }
    }

    // Detach this node from its parent (if any)
    var parentId = node.parentId;

    // Movement cleanup: if this node is part of a movement, restore its pair
    var deletedSet = {}; deletedSet[nodeId] = true;
    cleanupMovementForDeleted(deletedSet);

    delete nodes[nodeId];
    selectedIds = selectedIds.filter(function(s) { return s !== nodeId; });

    if (parentId !== null && parentId !== undefined) {
      var parent = nodes[parentId];
      if (parent && parent.children) {
        parent.children = parent.children.filter(function(cid) { return cid !== nodeId; });
      }
    }

    snapshot();
    render();
  }

  // Counts a node and everything under it. Both askers need this number to say
  // how much is about to go, and it was written inline in one of them before
  // the holding area needed it too.
  // Is there anything to export, present or save a picture of? Asked in several
  // places that used to each find out by trying and then apologising.
  function hasDrawableTree() {
    return findMainTreeId() !== null;
  }

  // WHERE A NODE'S COLOUR COMES FROM, in order. The diagnostic colours are not
  // in this chain: they are applied AFTER it, in the renderer, so that they win.
  // When the engine has something to say about a node it says it in the colour
  // the legend explains, whatever the reader painted that node — otherwise two
  // trees could not be compared, and a highlight would be able to impersonate a
  // verdict.
  // null clears the override and the node goes back to the document's default.
  function setNodeColor(ids, field, value) {
    var key = (field === 'label') ? 'labelColor' : 'wordColor';
    var changed = false;
    for (var i = 0; i < ids.length; i++) {
      var n = nodes[ids[i]];
      if (!n) continue;
      if (value === null) { if (n[key]) { delete n[key]; changed = true; } }
      else if (n[key] !== value) { n[key] = value; changed = true; }
    }
    if (changed) { snapshot(); render(); }
  }

  function labelColorOf(n, forExport) {
    return n.labelColor || docLabelColor || treeInk(forExport);
  }
  function wordColorOf(n, forExport) {
    return n.wordColor || docWordColor || treeInk(forExport);
  }

  function countSubtreeNodes(id) {
    var n = nodes[id];
    if (!n) return 0;
    var c = 1;
    if (n.children) {
      for (var i = 0; i < n.children.length; i++) c += countSubtreeNodes(n.children[i]);
    }
    return c;
  }

  // THE ASKER. Split from the doer below because the confirmation is a bubble
  // beside the node now rather than a system dialog, and a bubble cannot hand
  // an answer back on the same line the way confirm() did. The three call sites
  // are unchanged and still call this one.
  function deleteSubtreeFromTree(nodeId) {
    var node = nodes[nodeId];
    if (!node) return;
    // Confirm only when this actually destroys more than the node itself.
    // Deleting a single leaf is cheap and undoable; wiping a whole subtree by
    // a misclick is the case worth guarding, and until now nothing did.
    var descCount = countSubtreeNodes(nodeId) - 1;
    if (descCount === 0) { performDeleteSubtree(nodeId); return; }
    confirmAtNode(nodeId,
      t('confirm.deleteSubtree', { n: descCount + 1 }),
      t('confirm.delete'),
      function() { performDeleteSubtree(nodeId); });
  }

  // THE DOER. Everything below this point is what used to follow the confirm()
  // call and is unchanged; it must stay callable on its own, since the asker
  // skips straight to it when nothing but the node itself is at stake.
  // AFTER, NOT BEFORE. A reader who has just deleted something wants to know
  // two things: how much went, and that it can come back. Neither is knowable
  // from the canvas, which simply has less on it than a moment ago, and undo is
  // discoverable only from a menu nobody opens mid-flow. Saying it here is also
  // what makes the question before the deletion able to stay rare — a warning
  // and a way back are alternatives, and the way back is the cheaper one.
  function noticeDeleted(n) {
    showNotice(t('notice.deleted', { n: n, key: fmtShortcut('Mod+Z') }));
  }

  function performDeleteSubtree(nodeId) {
    var node = nodes[nodeId];
    if (!node) return;
    var removed = countSubtreeNodes(nodeId);
    var parentId = node.parentId;

    // Collect all descendants
    var toDelete = [];
    var deletedSet = {};
    function collect(id) {
      toDelete.push(id);
      deletedSet[id] = true;
      var n = nodes[id];
      if (n && n.children) {
        for (var i = 0; i < n.children.length; i++) collect(n.children[i]);
      }
    }
    collect(nodeId);

    // Movement cleanup BEFORE actually deleting
    cleanupMovementForDeleted(deletedSet);

    for (var k = 0; k < toDelete.length; k++) delete nodes[toDelete[k]];
    selectedIds = selectedIds.filter(function(s) { return toDelete.indexOf(s) < 0; });

    // Detach from parent (no cascade)
    if (parentId !== null && parentId !== undefined) {
      var parent = nodes[parentId];
      if (parent && parent.children) {
        parent.children = parent.children.filter(function(cid) { return cid !== nodeId; });
      }
    }

    snapshot();
    render();
    noticeDeleted(removed);
  }

  // Move an entire main-tree to the holding area, clearing it from the
  // workspace. The node must be a ROOT (parentId === null) — we only allow
  // sending the whole tree, not detaching an interior subtree (that would
  // leave the parent malformed). Marking isStashRoot = true is enough:
  // render() then classifies it as a stash item and lays it out in the
  // holding-area pane instead of the main canvas.
  //
  // Typical use: build a clause (e.g. a clausal subject), send it to the
  // holding area, build another tree, then Merge the two big pieces.
  function sendTreeToStash(nodeId) {
    var node = nodes[nodeId];
    if (!node) return;
    // Must be a root and an internal node (a single leaf is already a
    // perfectly good stash item, but the entry point for this is the
    // internal-node popup, so node here is internal).
    if (node.parentId !== null && node.parentId !== undefined) return;
    node.isStashRoot = true;
    // Deselect so the workspace visibly clears.
    selectedIds = [];
    snapshot();
    render();
  }

  // True iff this node is part of the main tree (its root is the main tree).
  function isInMainTree(nodeId) {
    var rt = getRoot(nodeId);
    if (!rt) return false;
    var mainId = findMainTreeId();
    return rt.id === mainId;
  }

  function startTriangleResize(nodeId, startClientX) {
    var node = nodes[nodeId];
    if (!node || !showsTriangle(node)) return;
    var startScale = node.triangleScale || 1.0;
    var autoHalf = getTriangleAutoHalf(node);
    var startHalf = autoHalf * startScale;
    var changed = false;

    function onMove(e) {
      var dx = Math.abs(e.clientX - startClientX);
      // figure out which side of the triangle we're dragging:
      // determine direction — if dragging outward (away from center), grow
      var nodeCenterClientX = startClientX; // approximate; doesn't matter, we use sign below
      // simpler approach: increase if mouse moves outward (relative to node center)
      // but we only know startClientX. Let's just use distance-based scaling:
      // newHalf = startHalf + (current mouse distance from start) * direction
      // Actually simplest: start dragging from the handle, so distance from handle = direct change.
      var direction = e.clientX > startClientX ? 1 : -1;
      // We need to know which side the handle was on. We'll deduce that from the node and starting point.
      // The node's screen X is roughly: canvas left + node.x. If startClientX > node screen X, handle is on right.
      var canvasRect = canvas.getBoundingClientRect();
      var canvasArea = document.getElementById('canvasArea');
      var nodeScreenX = canvasRect.left + node.x - (canvasArea ? canvasArea.scrollLeft : 0);
      var handleSide = startClientX > nodeScreenX ? 1 : -1;  // +1 = right handle, -1 = left handle
      // dragging right handle to the right (+) = grow; left handle to the left (-) = grow
      var growAmount = (e.clientX - startClientX) * handleSide;
      var newHalf = startHalf + growAmount;
      // minimum half: must be >= word half + small padding
      var minHalf = (node.wordWidth || 24) / 2 + 4;
      if (newHalf < minHalf) newHalf = minHalf;
      var newScale = newHalf / autoHalf;
      // clamp scale to a reasonable range
      if (newScale < 0.4) newScale = 0.4;
      if (newScale > 4) newScale = 4;
      if (Math.abs(newScale - node.triangleScale) > 0.001) {
        node.triangleScale = newScale;
        changed = true;
        render();
      }
    }
    function onUp() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      if (changed) snapshot();
    }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  // ================================================================
  // WHOLE-TREE EDITS, from the Edit menu. Each takes one snapshot, so a sweep
  // over every label is one undo step. They rewrite label TEXT only: the
  // engine reads I and T as one category and strips zero marks, so none of
  // them changes a verdict. They work on the raw label, tags and all, so a
  // bold I-bar stays bold and comes out a bold T-bar.
  // ================================================================

  // Rename a category: the letters before a bar mark, a P, a zero mark, a tag
  // or the end, and nothing else -- Infl is not I, Top is not T.
  function renameCategoryInLabel(label, from, to) {
    var re = new RegExp('(^|>)' + from + "(?=['\u2032\u2033P\u00B0\u2070<]|$)");
    return String(label || '').replace(re, '$1' + to);
  }
  function renameCategoryAcrossTree(from, to) {
    var keys = Object.keys(nodes), changed = 0;
    for (var i = 0; i < keys.length; i++) {
      var n = nodes[keys[i]];
      if (!n || !n.label) continue;
      var nl = renameCategoryInLabel(n.label, from, to);
      if (nl !== n.label) { n.label = nl; changed++; }
    }
    if (changed) { snapshot(); render(); }
    return changed;
  }

  // Bar marks: the typewriter apostrophe or the typographic prime, one or
  // two of them. The engine reads both; this is for the page.
  function setBarMarkStyleAcrossTree(style) {
    var keys = Object.keys(nodes), changed = 0;
    for (var i = 0; i < keys.length; i++) {
      var n = nodes[keys[i]];
      if (!n || !n.label) continue;
      var nl = (style === 'prime')
        ? n.label.replace(/''/g, '\u2033').replace(/'/g, '\u2032')
        : n.label.replace(/\u2033/g, "''").replace(/\u2032/g, "'");
      if (nl !== n.label) { n.label = nl; changed++; }
    }
    if (changed) { snapshot(); render(); }
    return changed;
  }

  // Zero marks on heads: none, a superscript zero, a degree sign, or the
  // digit as superscript markup. Every form the engine reads is stripped
  // first, so the styles convert into one another. Heads only: a phrase
  // label over a triangle is not a head, and neither is the placeholder.
  function stripZeroMarkFromLabel(label) {
    var s = String(label || '');
    s = s.replace(/<sup>\s*0\s*<\/sup>/g, '').replace(/<sub>\s*0\s*<\/sub>/g, '').replace(/[\u00B0\u2070]/g, '');
    s = s.replace(/([A-Za-z])0(?=(<\/[a-z]+>)*$)/, '$1');
    return s;
  }
  function setZeroMarkStyleAcrossTree(style) {
    var mark = style === 'sup' ? '<sup>0</sup>' : style === 'degree' ? '\u00B0' : style === 'digit' ? '\u2070' : '';
    var keys = Object.keys(nodes), changed = 0;
    for (var i = 0; i < keys.length; i++) {
      var n = nodes[keys[i]];
      if (!n || !n.label || n.isTrace) continue;
      if (plainLabelOf(n) === '?') continue;
      if (!isSyntacticHead(n)) continue;
      var nl = stripZeroMarkFromLabel(n.label) + mark;
      if (nl !== n.label) { n.label = nl; changed++; }
    }
    if (changed) { snapshot(); render(); }
    return changed;
  }

  // Clear annotations of the chosen kinds everywhere: a finished tree becomes
  // a bare one for a handout or an exercise. Movement chains are not among
  // the kinds -- a chain without its traces is not a tree with less on it,
  // it is a different tree.
  // A color written INTO the text by the formatting bar -- a span or a font
  // tag -- is a node color to the reader as much as one set from the menu.
  function stripRichColor(html) {
    return String(html || '')
      .replace(/(<[^>]*style=")([^"]*)(")/gi, function (m, a, b, c) { return a + b.replace(/\s*color\s*:[^;"]*;?/gi, '') + c; })
      .replace(/<font([^>]*)\scolor="[^"]*"/gi, '<font$1');
  }
  function clearAnnotationsAcrossTree(kinds) {
    var keys = Object.keys(nodes), changed = 0;
    for (var i = 0; i < keys.length; i++) {
      var n = nodes[keys[i]];
      if (!n) continue;
      if (kinds.refIndex && n.refIndex) { delete n.refIndex; changed++; }
      if (kinds.nominalType && n.nominalType) { delete n.nominalType; changed++; }
      if (kinds.scopeBearing && n.scopeBearing) { delete n.scopeBearing; changed++; }
      if (kinds.colors) {
        var hadColor = !!(n.labelColor || n.wordColor);
        delete n.labelColor; delete n.wordColor;
        var nl = stripRichColor(n.label), nw = stripRichColor(n.word);
        if (nl !== String(n.label || '')) { n.label = nl; hadColor = true; }
        if (nw !== String(n.word || '')) { n.word = nw; hadColor = true; }
        var lists = ['aboveWords', 'belowWords'];
        for (var li = 0; li < lists.length; li++) {
          var arr = n[lists[li]] || [];
          for (var ai = 0; ai < arr.length; ai++) { var s2 = stripRichColor(arr[ai]); if (s2 !== String(arr[ai] || '')) { arr[ai] = s2; hadColor = true; } }
        }
        if (hadColor) changed++;
      }
      if (kinds.notes && ((n.aboveWords && n.aboveWords.length) || (n.belowWords && n.belowWords.length))) {
        n.aboveWords = []; n.belowWords = []; changed++;
      }
    }
    if (kinds.colors && (docLabelColor || docWordColor)) { docLabelColor = null; docWordColor = null; changed++; }
    if (changed) { snapshot(); render(); }
    return changed;
  }

  // Renumber indices in order of first appearance, reading the tree the way
  // the page is read: main tree first, left to right, top to bottom. The
  // referential index and the chain index share one letter pool and are
  // renumbered by one map, so a letter that happened to serve both keeps
  // serving both and every coindexation survives. Chain styling is keyed by
  // the letter and is rekeyed with it.
  function renumberIndicesAcrossTree() {
    var order = [];
    function walk(id) { var n = nodes[id]; if (!n) return; order.push(n); for (var i = 0; i < (n.children || []).length; i++) walk(n.children[i]); }
    var mainId = findMainTreeId();
    if (mainId !== null && mainId !== undefined && nodes[mainId]) walk(mainId);
    var keys = Object.keys(nodes);
    for (var k = 0; k < keys.length; k++) {
      var r = nodes[keys[k]];
      if (r && (r.parentId === null || r.parentId === undefined) && r.id !== mainId) walk(r.id);
    }
    var map = {}, next = 0;
    function assign(v) {
      if (v === undefined || v === null || v === '') return;
      if (!(String(v) in map)) { map[String(v)] = MOVEMENT_LETTERS[next] || ('i' + next); next++; }
    }
    for (var o = 0; o < order.length; o++) { assign(order[o].refIndex); assign(order[o].movementGroup); }
    var changed = 0;
    for (var j = 0; j < keys.length; j++) {
      var n = nodes[keys[j]];
      if (!n) continue;
      if (n.refIndex && map[String(n.refIndex)] !== n.refIndex) { n.refIndex = map[String(n.refIndex)]; changed++; }
      if (n.movementGroup && map[String(n.movementGroup)] !== n.movementGroup) { n.movementGroup = map[String(n.movementGroup)]; changed++; }
    }
    var mm = {};
    for (var g in movementMeta) if (movementMeta.hasOwnProperty(g)) mm[map[g] !== undefined ? map[g] : g] = movementMeta[g];
    movementMeta = mm;
    if (changed) { snapshot(); render(); }
    return changed;
  }
