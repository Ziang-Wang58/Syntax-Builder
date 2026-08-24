  // Compute triangle geometry for a leaf node (assuming n.triangle is true)
  // Returns { halfBase, height, apexY, baseY } where apex is at (n.x, apexY) and
  // base goes from (n.x - halfBase, baseY) to (n.x + halfBase, baseY).
  // Aspect ratio: height ≈ baseWidth / 3 (matches typical textbook triangles),
  // with a sensible minimum so very narrow triangles still look like triangles.
  function getTriangleAutoHalf(n) {
    return (n.wordWidth || 24) / 2 + TRIANGLE_PAD;
  }
  function getTriangleAutoHeight(n) {
    var autoHalf = getTriangleAutoHalf(n);
    var h = (autoHalf * 2) / 3;
    if (h < 12) h = 12;
    if (h > 36) h = 36;
    return h;
  }
  function getTriangleGeom(n) {
    var scale = n.triangleScale || 1.0;
    var autoHalf = getTriangleAutoHalf(n);
    var autoHeight = getTriangleAutoHeight(n);
    var minHalf = (n.wordWidth || 24) / 2 + 4;  // minimum: just slightly wider than word
    var halfBase = Math.max(autoHalf * scale, minHalf);
    var height = autoHeight * scale;
    var apexY = n.y + getTriangleApexOffset(n);
    var baseY = apexY + height;
    return { halfBase: halfBase, height: height, apexY: apexY, baseY: baseY };
  }

  // ============================================================
  // Collapse (triangle abbreviation)
  // ============================================================
  // A node can be "collapsed": its entire subtree is hidden and drawn as a
  // single triangle whose base spells out the constituent's *pronounced
  // terminal string* (its yield). This is the classic triangle-notation
  // abbreviation used to suppress internal structure that's irrelevant to
  // the point being made (e.g. drawing a whole CP as a triangle over
  // "that John will take the exam").
  //
  // Design commitments (kept deliberately):
  //   - Non-destructive & reversible: we only set n.collapsed = true and
  //     hide the children; the subtree data is preserved so the user can
  //     expand again. The triangle is a *display* abstraction, never a
  //     structural claim.
  //   - The yield counts only *pronounced* terminals: traces / lower copies
  //     (isTrace) contribute nothing (they aren't spelled out at PF). Only
  //     each leaf's MAIN word is collected — above-features and below-glosses
  //     are not part of the terminal string.
  //   - Movement arrows whose trace or copy lands inside a collapsed
  //     constituent are hidden (the internal derivation is abstracted away).
  function isCollapsed(n) {
    return !!(n && n.collapsed && n.children && n.children.length > 0);
  }
  // Should this node be drawn with a triangle? True for collapsed internal
  // nodes and for leaves that the user has toggled to triangle notation.
  function showsTriangle(n) {
    return !!(n && ((n.isLeaf && n.triangle) || isCollapsed(n)));
  }
  // "Leaf-like" for layout/rendering purposes: a real leaf, or a collapsed
  // node (which renders as a terminal triangle).
  function effLeaf(n) {
    return !!(n && (n.isLeaf || isCollapsed(n)));
  }
  // Is this node hidden because one of its ancestors is collapsed?
  function hasCollapsedAncestor(n) {
    if (!n) return false;
    var p = nodes[n.parentId];
    while (p) {
      if (isCollapsed(p)) return true;
      p = nodes[p.parentId];
    }
    return false;
  }
  // Compute the pronounced terminal string (yield) of a subtree as rich HTML.
  // In-order traversal collecting each leaf's terminal content.
  //
  // "Silent" elements — traces, the null symbol ∅, and null operators (Op) —
  // are included by DEFAULT (the triangle shows the full structural terminal
  // string). When `collapseHideSilent` is on, they are omitted so the triangle
  // shows only the *pronounced* (PF) string. This is a user choice exposed in
  // the Tree menu.
  //   - Trace nodes carry no word; when shown they render as an italic t with
  //     the movement's subscript index (the conventional linear notation).
  //   - Collapsed descendants are traversed through (their material is still
  //     part of the ancestor's string).
  function computeYieldHtml(rootId) {
    var parts = [];
    (function walk(id) {
      var n = nodes[id];
      if (!n) return;
      if (n.isTrace) {
        if (!collapseHideSilent) {
          var idx = n.movementGroup
            ? ('<sub>' + escapeXml(String(n.movementGroup)) + '</sub>')
            : '';
          parts.push('<i>t</i>' + idx);
        }
        return;
      }
      if (n.children && n.children.length > 0) {
        for (var i = 0; i < n.children.length; i++) walk(n.children[i]);
      } else {
        if (n.word && !richIsEmpty(n.word)) {
          if (collapseHideSilent && isNullWordText(richToPlain(n.word))) return;
          parts.push(n.word);
        }
      }
    })(rootId);
    return parts.join(' ');
  }
  // Recognized phonologically-null tokens (used only when hiding silent
  // elements). Matched against the leaf's plain-text word, AFTER stripping a
  // trailing index/subscript — so Op, Op₁, Op1 (from <sub>1</sub>), Opᵢ, tⱼ …
  // all count. Extend the base set as needed.
  function isNullWordText(txt) {
    var s = (txt || '').trim();
    if (!s) return false;
    var BASES = ['∅', 'Ø', 'Op', 'OP', 'op', 't'];
    if (BASES.indexOf(s) >= 0) return true;
    // Strip a trailing numeric / unicode-subscript index (₀-₉, ᵢ, ⱼ, 0-9, …).
    var noNum = s.replace(/[\u2080-\u209C\u1D62-\u1D6A\u2C7C0-9]+$/, '').trim();
    if (noNum !== s && BASES.indexOf(noNum) >= 0) return true;
    // Strip a trailing single alphabetic index (i/j/k/l/m/n), e.g. from
    // <sub>i</sub> which flattens to "Opi" / "ti".
    var mAlpha = s.match(/^(.*[^\s])[ijklmn]$/i);
    if (mAlpha && BASES.indexOf(mAlpha[1]) >= 0) return true;
    return false;
  }
  // The visible triangle a hidden node belongs to: its OUTERMOST collapsed
  // ancestor (the one actually drawn). null if the node is not hidden.
  function outermostCollapsedAncestor(node) {
    if (!node) return null;
    var result = null;
    var p = nodes[node.parentId];
    while (p) {
      if (isCollapsed(p)) result = p;   // keep the highest one found
      p = nodes[p.parentId];
    }
    return result;
  }
  // The word-HTML a node displays as its main line: its yield when collapsed,
  // otherwise its own stored word.
  function effectiveWordHtml(n) {
    if (!n) return '';
    if (isCollapsed(n)) return computeYieldHtml(n.id);
    return n.word || '';
  }

  // Whether collapsed triangles hide phonologically-null material (traces,
  // ∅, null operators). Default OFF → the triangle shows the full structural
  // terminal string. Persisted; toggled from the Tree menu.
  var COLLAPSE_HIDE_SILENT_KEY = 'merge.syntaxtree.collapseHideSilent.v1';
  var collapseHideSilent = (function() {
    try { return localStorage.getItem(COLLAPSE_HIDE_SILENT_KEY) === '1'; }
    catch (e) { return false; }
  })();
  function setCollapseHideSilent(v) {
    collapseHideSilent = !!v;
    try { localStorage.setItem(COLLAPSE_HIDE_SILENT_KEY, collapseHideSilent ? '1' : '0'); } catch (e) {}
    render();
  }

  // ============================================================
  // Leaf vertical layout
  // ============================================================
  // Vertical layout of a leaf (top to bottom):
  //
  //   [label]
  //   [above word lines]   (M lines, M = node.aboveWords.length)
  //   [triangle, if any]
  //   [main word line]     (1 line if node.word is non-empty, else 0)
  //   [below word lines]   (N lines)
  //
  // The triangle sits between "above" and "main+below" so that features above
  // the word stay tight to the head label, and the triangle visually wraps
  // only the lexical material (main word + glosses below).
  //
  // All Y values are measured from node.y (which is the top of the label).

  function getAboveCount(n) {
    if (!n || !n.isLeaf) return 0;
    return Array.isArray(n.aboveWords) ? n.aboveWords.length : 0;
  }
  function getBelowCount(n) {
    if (!n || !n.isLeaf) return 0;
    return Array.isArray(n.belowWords) ? n.belowWords.length : 0;
  }
  function hasMainWord(n) {
    if (isCollapsed(n)) return !richIsEmpty(computeYieldHtml(n.id));
    return n && n.isLeaf && n.word !== undefined && n.word !== null && n.word !== '';
  }

  // Does this node have a non-empty label?
  // The label can be rich HTML — empty string, or HTML that renders to no
  // text (e.g. just <br>), counts as empty.
  function hasLabel(n) {
    if (!n) return false;
    if (typeof n.label !== 'string') return false;
    if (!n.label) return false;
    // Trace nodes always show a label (the decorated index/strikethrough)
    if (n.isTrace) return true;
    // Strip tags to check for actual rendered content
    var tmp = document.createElement('div');
    tmp.innerHTML = n.label;
    return tmp.textContent.trim() !== '';
  }
  // Height occupied by the label line for layout. If the node has a label,
  // it takes LABEL_LINE_HEIGHT; if not, we can either zero it out so the
  // word sits at the node position, or keep some minimum if there's no
  // word either. We zero only when the node has a word — otherwise the
  // node would collapse to nothing and branch lines have nowhere to land.
  function labelHeightOf(n) {
    if (hasLabel(n)) return LABEL_LINE_HEIGHT;
    // No label: only collapse if there's word content to take the
    // anchor position. Otherwise keep label height so the node has a
    // visible footprint.
    if (n && n.isLeaf && hasWordContent(n)) return 0;
    return LABEL_LINE_HEIGHT;
  }

  // Y of the top of the FIRST above word line (relative to node.y).
  // Equal to LABEL_LINE_HEIGHT + LEAF_LABEL_TO_WORD if there are above lines.
  function getAboveTopOffset(n) {
    return labelHeightOf(n) + LEAF_LABEL_TO_WORD;
  }
  function getTriangleApexOffset(n) {
    var aboveCount = getAboveCount(n);
    var off = labelHeightOf(n);
    if (aboveCount > 0) {
      off = getAboveTopOffset(n) + aboveCount * WORD_LINE_HEIGHT - 2;
    }
    return off + TRIANGLE_TOP_GAP;
  }
  function getMainWordTopOffset(n) {
    var aboveCount = getAboveCount(n);
    if (showsTriangle(n)) {
      var apexOff = getTriangleApexOffset(n);
      var height = getTriangleAutoHeight(n) * (n.triangleScale || 1.0);
      return apexOff + height + TRIANGLE_BOT_GAP;
    }
    if (aboveCount > 0) {
      return getAboveTopOffset(n) + aboveCount * WORD_LINE_HEIGHT;
    }
    return labelHeightOf(n) + LEAF_LABEL_TO_WORD;
  }

  function getLeafTotalHeight(n) {
    if (!effLeaf(n)) return labelHeightOf(n);
    if (!hasWordContent(n)) return labelHeightOf(n);
    var aboveCount = getAboveCount(n);
    var belowCount = getBelowCount(n);
    var mainLines = hasMainWord(n) ? 1 : 0;
    if (mainLines === 0 && belowCount === 0 && !showsTriangle(n)) {
      return getAboveTopOffset(n) + aboveCount * WORD_LINE_HEIGHT;
    }
    var mainTop = getMainWordTopOffset(n);
    return mainTop + (mainLines + belowCount) * WORD_LINE_HEIGHT;
  }

  // Bottom Y of a subtree's visual extent (the deepest leaf's bottom). Used
  // for placing movement arrowheads so they point to the whole projection
  // (e.g. an entire [v [v] [V pet]] head wrapper) rather than just the root
  // node's label.
  function getSubtreeBottomY(n) {
    if (!n) return 0;
    var myBottom = n.y + getLeafTotalHeight(n);
    if (!n.children || n.children.length === 0 || isCollapsed(n)) return myBottom;
    var maxChildBottom = myBottom;
    for (var i = 0; i < n.children.length; i++) {
      var c = nodes[n.children[i]];
      if (!c) continue;
      var cb = getSubtreeBottomY(c);
      if (cb > maxChildBottom) maxChildBottom = cb;
    }
    return maxChildBottom;
  }

  // For nested movement (e.g. V→v then v→T), the inner mover (V) physically
  // travels along with the outer mover (v) when the outer movement happens.
  // Visually we don't want V's arrow to chase its copy across the whole tree
  // — we want it to point at "where V was adjoined to" (the original v
  // position), which is now the outer movement's trace.
  //
  // So: walk up from the mover's copy. If we find an ancestor that is
  // itself a copy of an outer movement, redirect the arrow to point at
  // THAT outer movement's trace position. Recurse if needed.
  //
  // Returns the node whose position should be used as the arrow endpoint.
  function findEffectiveArrowEnd(moverCopy) {
    if (!moverCopy) return moverCopy;
    var p = nodes[moverCopy.parentId];
    while (p) {
      if (p.isCopy && p.movementGroup) {
        // Find the trace for this outer group
        var keys = Object.keys(nodes);
        for (var i = 0; i < keys.length; i++) {
          var n = nodes[keys[i]];
          if (n.isTrace && n.movementGroup === p.movementGroup) {
            // Recurse — that trace might itself be inside another moved subtree
            return findEffectiveArrowEnd(n);
          }
        }
        // No trace found (corrupt state) — fall back to current copy
        return moverCopy;
      }
      p = nodes[p.parentId];
    }
    return moverCopy;
  }


  // Legacy: distance from node.y to top of "word block" (used in old code).
  // Now returns the Y of the FIRST visible word entry.
  function getLeafWordOffset(n) {
    if (!n.isLeaf || !hasWordContent(n)) return 0;
    if (getAboveCount(n) > 0) return getAboveTopOffset(n);
    if (n.triangle && hasMainWord(n)) return getMainWordTopOffset(n);
    if (hasMainWord(n)) return getMainWordTopOffset(n);
    if (getBelowCount(n) > 0) return getMainWordTopOffset(n);
    return labelHeightOf(n) + LEAF_LABEL_TO_WORD;
  }

  function estimateTextWidth(text, fontSize, italic) {
    if (!text) return 0;
    var avg = italic ? 0.52 : 0.55;
    return text.length * fontSize * avg;
  }

