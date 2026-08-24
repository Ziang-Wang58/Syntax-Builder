  // ============================================================
  // STRUCTURE
  // ============================================================
  function getRoot(id) {
    var current = nodes[id];
    while (current && current.parentId) current = nodes[current.parentId];
    return current;
  }
  function getRootIds() {
    var roots = [];
    var keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      if (nodes[keys[i]].parentId === null) roots.push(parseInt(keys[i], 10));
    }
    return roots;
  }

  // ============================================================
  // SUBTREE COPY / PASTE
  // ============================================================
  // Deep-clone the subtree rooted at `rootId` into a standalone packet.
  // Captures all descendant nodes (deep copy) plus any movementMeta entries
  // for movement groups fully contained inside the subtree. Movement groups
  // that straddle the subtree (mover inside, trace outside or vice versa)
  // are dropped — only complete pairs are preserved.
  function copySubtreeToClipboard(rootId) {
    if (!nodes[rootId]) return false;

    // Collect all ids in subtree
    var subtreeIds = [];
    (function collect(id) {
      subtreeIds.push(id);
      var n = nodes[id];
      if (n.children) {
        for (var i = 0; i < n.children.length; i++) collect(n.children[i]);
      }
    })(rootId);

    // For each movementGroup that has any participating node inside the
    // subtree, check if BOTH the trace and the mover_copy are inside. If
    // either is outside, we can't preserve the link.
    var groupNodes = {};  // group -> { trace: id, mover: id } (whichever are inside)
    for (var i = 0; i < subtreeIds.length; i++) {
      var n = nodes[subtreeIds[i]];
      if (!n.movementGroup) continue;
      if (!groupNodes[n.movementGroup]) groupNodes[n.movementGroup] = {};
      if (n.isTrace) groupNodes[n.movementGroup].trace = subtreeIds[i];
      else if (n.isCopy) groupNodes[n.movementGroup].mover = subtreeIds[i];
    }
    var preservedGroups = {};  // group -> true if both endpoints in subtree
    var gkeys = Object.keys(groupNodes);
    for (var gi = 0; gi < gkeys.length; gi++) {
      var g = gkeys[gi];
      var pair = groupNodes[g];
      if (pair.trace && pair.mover) preservedGroups[g] = true;
    }

    // Deep-clone the nodes. We keep the original ids inside the packet —
    // they get remapped on paste.
    var clonedNodes = {};
    for (var ci = 0; ci < subtreeIds.length; ci++) {
      var src = nodes[subtreeIds[ci]];
      var copy = JSON.parse(JSON.stringify(src));
      // If this node carries a movementGroup that's not fully inside the
      // subtree, strip the movement so it becomes a plain node on paste.
      if (copy.movementGroup && !preservedGroups[copy.movementGroup]) {
        delete copy.movementGroup;
        delete copy.isTrace;
        delete copy.isCopy;
      }
      clonedNodes[copy.id] = copy;
    }

    // Clone the relevant movementMeta entries
    var clonedMeta = {};
    var preservedKeys = Object.keys(preservedGroups);
    for (var pk = 0; pk < preservedKeys.length; pk++) {
      var pkey = preservedKeys[pk];
      if (movementMeta[pkey]) clonedMeta[pkey] = JSON.parse(JSON.stringify(movementMeta[pkey]));
    }

    subtreeClipboard = {
      rootId: rootId,            // id inside clonedNodes (not the live tree)
      nodes: clonedNodes,
      movementMeta: clonedMeta
    };
    lastClipboardKind = 'subtree';
    return true;
  }

  // Paste the clipboard subtree as a new stash item. Allocates fresh ids
  // for every cloned node, remaps parent/child links, remaps movement
  // groups to fresh letters, and adds the result to the live `nodes` dict
  // with the root's parentId = null and isStashRoot = true so render()
  // treats it as a stash item even if it's an internal node.
  function pasteSubtreeFromClipboard() {
    if (!subtreeClipboard) return false;

    var packet = subtreeClipboard;
    var idMap = {};  // packetId -> newId in live nodes
    var pkeys = Object.keys(packet.nodes);
    for (var i = 0; i < pkeys.length; i++) {
      idMap[pkeys[i]] = nextId++;
    }

    // Build a map of movementGroup → freshly allocated index, so movement
    // groups in the paste don't collide with existing ones.
    var groupMap = {};
    var seenGroups = {};
    var nodeKeys = Object.keys(packet.nodes);
    for (var nk = 0; nk < nodeKeys.length; nk++) {
      var pn_g = packet.nodes[nodeKeys[nk]];
      if (pn_g.movementGroup && !seenGroups[pn_g.movementGroup]) {
        seenGroups[pn_g.movementGroup] = true;
      }
    }
    var groupKeysList = Object.keys(seenGroups);
    // We must allocate sequentially so each call to nextMovementIndex sees
    // groups we've already added.
    for (var gk = 0; gk < groupKeysList.length; gk++) {
      var oldG = groupKeysList[gk];
      var newG = nextMovementIndex();
      groupMap[oldG] = newG;
      // Temporarily mark a placeholder in nodes so subsequent
      // nextMovementIndex() calls see this letter as used. We use a
      // throwaway sentinel id that won't conflict (very large negative).
      var sentinelId = -1 - gk;
      nodes[sentinelId] = { id: sentinelId, movementGroup: newG };
    }
    // Now remove the sentinels
    for (var gk2 = 0; gk2 < groupKeysList.length; gk2++) {
      delete nodes[-1 - gk2];
    }

    // Now place the cloned nodes into live `nodes`, remapping ids,
    // parentId, children, and movementGroup.
    for (var ki = 0; ki < pkeys.length; ki++) {
      var packetId = pkeys[ki];
      var src = packet.nodes[packetId];
      var dst = JSON.parse(JSON.stringify(src));
      dst.id = idMap[packetId];
      // Remap parentId; the root's parentId becomes null (stash root)
      if (parseInt(packetId, 10) === packet.rootId) {
        dst.parentId = null;
        dst.isStashRoot = true;
      } else if (dst.parentId !== null && dst.parentId !== undefined && idMap[dst.parentId] !== undefined) {
        dst.parentId = idMap[dst.parentId];
      } else {
        dst.parentId = null;
      }
      // Remap children
      if (dst.children) {
        var newChildren = [];
        for (var ch = 0; ch < dst.children.length; ch++) {
          var oldCh = dst.children[ch];
          if (idMap[oldCh] !== undefined) newChildren.push(idMap[oldCh]);
        }
        dst.children = newChildren;
      }
      // Remap movementGroup
      if (dst.movementGroup && groupMap[dst.movementGroup]) {
        dst.movementGroup = groupMap[dst.movementGroup];
      }
      nodes[dst.id] = dst;
    }

    // Remap movementMeta keys
    var metaKeys = Object.keys(packet.movementMeta || {});
    for (var mk = 0; mk < metaKeys.length; mk++) {
      var oldKey = metaKeys[mk];
      var newKey = groupMap[oldKey];
      if (newKey) movementMeta[newKey] = JSON.parse(JSON.stringify(packet.movementMeta[oldKey]));
    }

    selectedIds = [idMap[packet.rootId]];
    snapshot();
    render();
    return true;
  }

