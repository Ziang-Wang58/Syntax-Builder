  // ============================================================
  // LAYOUT
  // ============================================================
  function computeNodeWidths(node) {
    var labelW = estimateRichWidth(node.label, LABEL_FONT_SIZE, false);
    var wordW = 0;
    if (node.isLeaf || isCollapsed(node)) {
      var entries = getWordEntries(node);
      for (var li = 0; li < entries.length; li++) {
        var lw = estimateRichWidth(entries[li].html, WORD_FONT_SIZE, entries[li].italic);
        if (lw > wordW) wordW = lw;
      }
    }

    // Index subscripts add width (~8px each). Two systems may apply:
    //   - movementGroup (chain index) — on the trace's label, or after the
    //     copy's word (or its label when wordless)
    //   - refIndex (referential/binding index) — after the word (or the label
    //     when the node has no main word)
    // A node can carry both; reserve room for each so neighbors don't crowd
    // the subscripts.
    var subscriptW = 8;
    if (node.movementGroup) {
      if (node.isTrace) {
        labelW += subscriptW;
      } else {
        if (wordW > 0) wordW += subscriptW;
        else labelW += subscriptW;
      }
    }
    if (node.refIndex) {
      // Referential index rides with the word when there is one, else the label.
      if (wordW > 0) wordW += subscriptW;
      else labelW += subscriptW;
    }

    node.labelWidth = labelW;
    node.wordWidth = wordW;
    var fp = Math.max(labelW, wordW, 24);
    // If this leaf is drawn as a triangle (abbreviated subtree), its base
    // can be much wider than the word — especially after the user drags to
    // enlarge it (triangleScale). Fold the triangle's base width into the
    // footprint so the layout reserves room for it and neighboring nodes
    // re-flow when the triangle is resized.
    if (showsTriangle(node)) {
      var scale = node.triangleScale || 1.0;
      var autoHalf = (wordW || 24) / 2 + TRIANGLE_PAD;
      var minHalf = (wordW || 24) / 2 + 4;
      var halfBase = Math.max(autoHalf * scale, minHalf);
      // Reserve a bit more than the bare base: a triangle's sloped sides
      // come visually close to neighbors, so add extra margin on each side
      // so adjacent nodes/branches don't crowd the hypotenuse.
      var triW = halfBase * 2 + TRIANGLE_NEIGHBOR_MARGIN * 2;
      if (triW > fp) fp = triW;
    }
    node.nodeFootprint = fp;
  }

  function layoutSubtree(rootId) {
    // ---- Reingold–Tilford style layout with contour packing ----
    // Each node gets a preliminary x (node.relX) plus a mod value that is
    // pushed down to descendants in a final pass. Sibling subtrees are
    // packed using left/right contours so that an asymmetric subtree can
    // nestle tightly against its neighbor instead of being pushed away by
    // its full bounding-box width. This keeps wide trees compact and makes
    // upper-level branch angles steeper without overlap, while keeping all
    // nodes of the same depth on the same horizontal line.

    var MIN_SUBTREE_SEP = SIBLING_GAP;   // min horizontal gap between the
                                         // facing edges of two subtrees

    // Half-width of a node's label/word box — used so wide labels don't
    // collide even if their center contours are far enough apart.
    function halfW(node) { return (node.nodeFootprint || 24) / 2; }

    function recurse(id) {
      var node = nodes[id];
      computeNodeWidths(node);
      if (!node.children || node.children.length === 0 || isCollapsed(node)) {
        node.relX = 0;   // a leaf (or collapsed node) sits at its own origin
        return;
      }
      var n = node.children.length;
      // Layout each child subtree first (in its own local frame, root at 0)
      for (var i = 0; i < n; i++) recurse(node.children[i]);

      // Place children left→right. The first child's root sits at 0; each
      // subsequent child is shifted right by the larger of:
      //   (a) the contour-packing distance (tight nestle), and
      //   (b) a fixed branch target 2*BRANCH_DX between adjacent roots
      //       (so simple/narrow cases get a uniform, pleasant angle).
      var childX = [];
      childX[0] = 0;
      nodes[node.children[0]].relX = 0;
      nodes[node.children[0]].mod = nodes[node.children[0]].mod || 0;
      for (var j = 1; j < n; j++) {
        var cur = node.children[j];
        // requiredShiftCombined returns the absolute X at which cur's root
        // must sit to clear all already-placed siblings' combined contour.
        var packTarget = requiredShiftCombined(node.children, j, childX, cur);
        var fixedTarget = childX[j-1] + 2 * BRANCH_DX;
        var target = Math.max(packTarget, fixedTarget);
        // If this child AND its left neighbor are both non-leaf subtrees,
        // add breathing room between them so movement lines have a clear
        // corridor (e.g. a clausal-subject CP next to a T').
        var prevCh = nodes[node.children[j-1]];
        var curCh = nodes[cur];
        var bothBranching = prevCh.children && prevCh.children.length &&
                            curCh.children && curCh.children.length;
        if (bothBranching && SUBTREE_BREATHING > 0) {
          target += SUBTREE_BREATHING;
        }
        childX[j] = target;
        nodes[cur].relX = childX[j];
      }
      // First child relX was 0; rewrite all to absolute childX
      for (var q = 0; q < n; q++) nodes[node.children[q]].relX = childX[q];

      // Parent centered over first & last child roots
      var parentCenter = (childX[0] + childX[n-1]) / 2;

      // Express children relative to parent center; parent's own relX is 0
      // in its local frame. Descendants keep their already-relative coords.
      for (var r = 0; r < n; r++) {
        var ch = nodes[node.children[r]];
        ch.relX = childX[r] - parentCenter;   // relative to parent center
      }
      node.relX = 0;
    }

    // Required shift for `curId` (currently a fresh subtree at local 0) so
    // it clears the combined right-contour of siblings[0..upto-1], which
    // are already placed at childX[...]. Returns an absolute target X for
    // curId's root.
    function requiredShiftCombined(siblings, upto, childX, curId) {
      // Build combined right contour of the already-placed block.
      var combined = {};
      for (var p = 0; p < upto; p++) {
        var rc = contourAt(siblings[p], 'right', childX[p]);
        for (var d in rc) {
          if (combined[d] === undefined || rc[d] > combined[d]) combined[d] = rc[d];
        }
      }
      // Left contour of cur (at local 0 for now)
      var lc = contourAt(curId, 'left', 0);
      var shift = 0;
      var has = false;
      for (var d2 in combined) {
        if (lc[d2] !== undefined) {
          has = true;
          var need = (combined[d2] + MIN_SUBTREE_SEP) - lc[d2];
          if (need > shift) shift = need;
        }
      }
      // If no shared depth (shouldn't happen for adjacent), fall back to
      // placing just right of previous root.
      return shift;
    }

    // Contour of a subtree placed so its ROOT center is at absolute
    // `originX`. The subtree's internal relX values are relative to its
    // own root, so the root contributes at originX and each descendant at
    // originX + (sum of relX down the path).
    function contourAt(id, side, originX) {
      var map = {};
      (function walk(nid, depth, centerX) {
        var node = nodes[nid];
        var edge = (side === 'left') ? (centerX - halfW(node))
                                     : (centerX + halfW(node));
        function put(d) {
          if (map[d] === undefined) map[d] = edge;
          else map[d] = (side === 'left') ? Math.min(map[d], edge)
                                          : Math.max(map[d], edge);
        }
        put(depth);
        // A leaf-like node (real leaf or collapsed triangle) with tall content
        // — features above, a triangle, the main word, glosses below — extends
        // DOWN past its own row into the rows where deeper siblings live. Its
        // width must be reserved at those deeper rows too, otherwise a
        // neighbour's descendants pack right up against (or under) the word /
        // triangle. e.g. a triangle "DP/John" sister to a T' whose own T child
        // sits one level down would otherwise collide with "John".
        if (effLeaf(node)) {
          var extra = Math.floor(getLeafTotalHeight(node) / LEVEL_GAP);
          for (var k = 1; k <= extra; k++) put(depth + k);
        }
        if (node.children && !isCollapsed(node)) {
          for (var i = 0; i < node.children.length; i++) {
            var ch = nodes[node.children[i]];
            walk(node.children[i], depth + 1, centerX + (ch.relX || 0));
          }
        }
      })(id, 0, originX);
      return map;
    }

    recurse(rootId);

    // Final pass: fold mod values into absolute x. We also track the
    // overall min x to normalize the whole tree to start at 0.
    var minX = Infinity, maxX = -Infinity;
    (function place(id, accX, depth) {
      var node = nodes[id];
      node._depth = depth;
      var centerX = accX + node.relX;
      node.x = centerX;
      var l = centerX - halfW(node), rr = centerX + halfW(node);
      if (l < minX) minX = l;
      if (rr > maxX) maxX = rr;
      if (node.children && !isCollapsed(node)) {
        for (var i = 0; i < node.children.length; i++) {
          place(node.children[i], centerX, depth + 1);
        }
      }
    })(rootId, 0, 0);

    // Normalize to start at x=0 (+ no negative), record layoutWidth on root
    var shiftAll = -minX;
    (function shiftTree(id) {
      var node = nodes[id];
      node.x += shiftAll;
      if (node.children && !isCollapsed(node)) {
        for (var i = 0; i < node.children.length; i++) shiftTree(node.children[i]);
      }
    })(rootId);
    nodes[rootId].layoutWidth = (maxX - minX);

    function setY(id, baseY) {
      var node = nodes[id];
      node.y = baseY;
      if (node.children && node.children.length && !isCollapsed(node)) {
        var childY = baseY + LEVEL_GAP;
        for (var i = 0; i < node.children.length; i++) {
          setY(node.children[i], childY);
        }
      }
    }
    setY(rootId, 0);
  }

