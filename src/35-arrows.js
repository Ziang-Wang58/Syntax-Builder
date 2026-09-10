  function measureTextReal(text, fontSize, italic, bold) {
    if (!text) return 0;
    if (_measureCtx === undefined) {
      try { _measureCtx = document.createElement('canvas').getContext('2d'); }
      catch (e) { _measureCtx = null; }
    }
    if (!_measureCtx) return estimateTextWidth(text, fontSize, italic);
    _measureCtx.font = (italic ? 'italic ' : '') + (bold ? 'bold ' : '') +
                       fontSize + 'px Georgia, "Times New Roman", serif';
    return _measureCtx.measureText(text).width;
  }
  function measureRunsReal(runs, baseFontSize) {
    var w = 0;
    for (var i = 0; i < runs.length; i++) {
      var r = runs[i];
      var fs = (r.baseline && r.baseline !== 'normal') ? baseFontSize * 0.7 : baseFontSize;
      w += measureTextReal(r.text, fs, r.italic, r.bold);
    }
    return w;
  }

  // Every trace written inside this node's word, as an offset from the word's
  // centre. A trace is a `t` standing as its own token with a subscripted
  // index immediately after it.
  function inWordTraceAnchors(node) {
    if (!node || !node.isLeaf) return [];
    var html = effectiveWordHtml(node);
    if (!html || html.indexOf('<sub') < 0) return [];
    var runs = richToRuns(html);
    var total = measureRunsReal(runs, WORD_FONT_SIZE);
    // wordTspansForNode appends the node's OWN index after the word, and the
    // whole lot is what gets centred, so it counts towards the width.
    var own = [];
    if (node.movementGroup) own.push(String(node.movementGroup));
    if (node.refIndex) own.push(String(node.refIndex));
    if (own.length) total += measureTextReal(own.join(','), WORD_FONT_SIZE * 0.7, false, false);

    return traceAnchorsFromRuns(runs, total);
  }

  // The arithmetic on its own: given the runs and the width the browser will
  // centre, where is each trace glyph relative to that centre?
  function traceAnchorsFromRuns(runs, total) {
    var out = [], acc = 0;
    for (var i = 0; i < runs.length; i++) {
      var r = runs[i], nx = runs[i + 1];
      var isSub = (r.baseline === 'sub');
      var fs = isSub ? WORD_FONT_SIZE * 0.7 : WORD_FONT_SIZE;
      if (!isSub && nx && nx.baseline === 'sub' &&
          /(^|\s)t$/.test(r.text) && /^[A-Za-z0-9]+$/.test(nx.text)) {
        var before = r.text.slice(0, r.text.length - 1);
        var pre = acc + measureTextReal(before, fs, r.italic, r.bold);
        var glyph = measureTextReal('t', fs, r.italic, r.bold);
        out.push({ group: nx.text, dx: pre + glyph / 2 - total / 2 });
      }
      acc += measureTextReal(r.text, fs, r.italic, r.bold);
    }
    return out;
  }

  // The same anchors as points on the canvas, grouped by chain index.
  function inWordTracePoints() {
    var byGroup = {}, keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var n = nodes[keys[i]];
      if (!n || !n.isLeaf || typeof n.x !== 'number') continue;
      var anchors = inWordTraceAnchors(n);
      for (var a = 0; a < anchors.length; a++) {
        if (!byGroup[anchors[a].group]) byGroup[anchors[a].group] = [];
        byGroup[anchors[a].group].push({
          x: n.x + anchors[a].dx,
          y: n.y + getMainWordTopOffset(n) + WORD_FONT_SIZE - 4,
          host: n, inWord: true
        });
      }
    }
    return byGroup;
  }

  // ARROWS BELONG TO ONE TREE, AND THE CALLER SAYS WHICH. Every root is laid
  // out in its own coordinate space — the canvas tree in the canvas SVG, each
  // holding-area piece inside its own card in the pane SVG — so an arrow is
  // only meaningful in the SVG of the tree its chain lives in. This used to
  // gather every chain in the document and draw all of them on the canvas:
  // an internal merge made INSIDE a holding-area piece then produced an arrow
  // on the canvas, at coordinates that were only ever true inside the pane.
  //
  // rootId is required. Nothing is drawn for a null root rather than
  // everything, because "everything" is exactly the fault.
  //
  // opts.inert — for the holding area: no drag handle, no pointer, and the
  // canvas-sizing record (lastArrowBounds) is left alone. _arrowExtent is
  // still filled, so the caller can size the card around the arc.
  function renderMovementArrows(forExport, rootId, opts) {
    if (!arrowDefaults.arrowVisible) return '';
    if (rootId === null || rootId === undefined) return '';
    var inert = !!(opts && opts.inert);

    // Group the chains OF THIS TREE by their group key.
    var groups = {};
    var keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var n = nodes[keys[i]];
      if (!n.movementGroup) continue;
      var nr = getRoot(n.id);
      if (!nr || nr.id !== rootId) continue;
      if (!groups[n.movementGroup]) groups[n.movementGroup] = { traces: [], mover: null };
      if (n.isTrace) groups[n.movementGroup].traces.push(n);
      else if (n.isCopy) groups[n.movementGroup].mover = n;
    }

    var inWordPoints = inWordTracePoints();
    var defsMarkup = (opts && opts.noDefs) ? '' : movementArrowDefs(forExport);

    var arrowsMarkup = '';
    var groupKeys = Object.keys(groups);
    // For stepped arrows, assign each group an index in alphabetical order so
    // their horizontal segments don't overlap. Curve and straight don't need
    // this because they fan out naturally with distance.
    var sortedKeys = groupKeys.slice().sort();
    var steppedIndex = {};
    for (var si = 0; si < sortedKeys.length; si++) {
      steppedIndex[sortedKeys[si]] = si;
    }

    // To avoid arrows cutting through tree nodes, compute the deepest Y any
    // node OF THIS TREE reaches. Long-haul arrows (those whose start and end
    // span a wide horizontal distance) can route below this line.
    var treeMaxY = 0;
    var treeMinX = Infinity, treeMaxX = -Infinity;
    for (var nk in nodes) {
      var nn = nodes[nk];
      if (!nn) continue;
      var nnRoot = getRoot(nn.id);
      if (!nnRoot || nnRoot.id !== rootId) continue;
      if (hasCollapsedAncestor(nn)) continue;      // hidden inside a triangle
      var b = nn.y + getLeafTotalHeight(nn);
      if (b > treeMaxY) treeMaxY = b;
      var nhw = Math.max((nn.nodeFootprint || 24) / 2, 12);
      if (nn.x - nhw < treeMinX) treeMinX = nn.x - nhw;
      if (nn.x + nhw > treeMaxX) treeMaxX = nn.x + nhw;
    }
    var treeCenterX = (treeMinX === Infinity) ? 0 : (treeMinX + treeMaxX) / 2;
    var anyArrow = false;
    _arrowExtent = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
    for (var g = 0; g < groupKeys.length; g++) {
      var gk = groupKeys[g];
      var pair = groups[gk];
      if (!pair.mover) continue;
      if ((!pair.traces || pair.traces.length === 0) && !(inWordPoints[gk] || []).length) continue;
      var meta = getMovementMeta(gk);
      var isGhost = false;
      if (!meta.arrowVisible) {
        if (showHiddenArrows) {
          // render this hidden arrow as a pale ghost so the user can find &
          // restore it
          isGhost = true;
        } else {
          continue;
        }
      }
      // Build the movement CHAIN: all traces + the highest copy (mover),
      // ordered from the deepest (base) up to the mover. We draw one arrow
      // per consecutive link, so successive-cyclic movement reads as a series
      // of hops (base → intermediate Spec → … → landing site). For a simple
      // one-step movement this is just a single trace → mover arrow.
      var members = pair.traces.slice();
      members = members.concat(inWordPoints[gk] || []);
      members.push(pair.mover);
      members.sort(function(a, b) { return b.y - a.y; });  // deepest first
      // Each link points at the nearest member above that c-commands it — the
      // next one for a linear chain, the mover for every base trace of an
      // across-the-board chain. One label per chain, on the first link that
      // reaches the mover.
      var targets = chainLinkTargets(members);
      var labelDone = false;
      for (var li = 0; li < members.length - 1; li++) {
        var lower = members[li];
        var higher = members[targets[li]];
        var lowerHost = lower.inWord ? lower.host : lower;
        var higherHost = higher.inWord ? higher.host : higher;
        // Skip a link whose two ends collapse into the SAME triangle (that
        // hop is internal to an abstracted constituent).
        var lo = outermostCollapsedAncestor(lowerHost);
        var ho = outermostCollapsedAncestor(higherHost);
        if (lo && ho && lo.id === ho.id) continue;
        var isTopLink = (targets[li] === members.length - 1) && !labelDone;
        if (isTopLink) labelDone = true;
        // Each link carries its own curve handle; only the top link shows the
        // (single per-group) label.
        var arrow = buildArrowMarkup(lowerHost, higherHost, meta, gk, isGhost,
                                     steppedIndex[gk] || 0, treeMaxY, isTopLink, treeCenterX, forExport,
                                     undefined,
                                     lower.inWord ? lower : null,
                                     higher.inWord ? higher : null,
                                     !!(lower.inWord || higher.inWord),
                                     inert);
        if (arrow) {
          arrowsMarkup += arrow;
          anyArrow = true;
        }
      }
    }
    if (!anyArrow) return '';
    if (!inert) {
      lastArrowBounds = (_arrowExtent.minX === Infinity)
        ? null
        : { minX: _arrowExtent.minX, maxX: _arrowExtent.maxX,
            minY: _arrowExtent.minY, maxY: _arrowExtent.maxY };
    }
    return defsMarkup + arrowsMarkup;
  }

  // The marker definitions every arrow refers to. Emitted once per SVG: the
  // canvas gets them with its arrows, the holding-area pane gets them once
  // however many cards carry a chain.
  function movementArrowDefs(forExport) {
    return (
      '<defs>' +
        // Solid triangle (default, end)
        '<marker id="mv-arr-triangle-end" viewBox="0 0 10 10" refX="9" refY="5" ' +
          'markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
          '<path d="M 0 0 L 10 5 L 0 10 z" fill="context-stroke"/>' +
        '</marker>' +
        // Solid triangle (start; orient="auto" so it flips with reverse direction)
        '<marker id="mv-arr-triangle-start" viewBox="0 0 10 10" refX="9" refY="5" ' +
          'markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
          '<path d="M 0 0 L 10 5 L 0 10 z" fill="context-stroke"/>' +
        '</marker>' +
        // Open triangle (hollow), end
        '<marker id="mv-arr-triangle-open-end" viewBox="0 0 10 10" refX="9" refY="5" ' +
          'markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
          '<path d="M 0 0 L 10 5 L 0 10 z" fill="' + (forExport ? 'white' : screenSurface) + '" stroke="context-stroke" stroke-width="1"/>' +
        '</marker>' +
        '<marker id="mv-arr-triangle-open-start" viewBox="0 0 10 10" refX="9" refY="5" ' +
          'markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
          '<path d="M 0 0 L 10 5 L 0 10 z" fill="' + (forExport ? 'white' : screenSurface) + '" stroke="context-stroke" stroke-width="1"/>' +
        '</marker>' +
        // Dot
        '<marker id="mv-arr-dot-end" viewBox="0 0 10 10" refX="5" refY="5" ' +
          'markerWidth="5" markerHeight="5" orient="auto-start-reverse">' +
          '<circle cx="5" cy="5" r="3.5" fill="context-stroke"/>' +
        '</marker>' +
        '<marker id="mv-arr-dot-start" viewBox="0 0 10 10" refX="5" refY="5" ' +
          'markerWidth="5" markerHeight="5" orient="auto-start-reverse">' +
          '<circle cx="5" cy="5" r="3.5" fill="context-stroke"/>' +
        '</marker>' +
        // Highlight versions (red — used while editing in popup)
        '<marker id="mv-arr-triangle-end-hl" viewBox="0 0 10 10" refX="9" refY="5" ' +
          'markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
          '<path d="M 0 0 L 10 5 L 0 10 z" fill="#B5471F"/>' +
        '</marker>' +
        '<marker id="mv-arr-triangle-start-hl" viewBox="0 0 10 10" refX="9" refY="5" ' +
          'markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
          '<path d="M 0 0 L 10 5 L 0 10 z" fill="#B5471F"/>' +
        '</marker>' +
        '<marker id="mv-arr-triangle-open-end-hl" viewBox="0 0 10 10" refX="9" refY="5" ' +
          'markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
          '<path d="M 0 0 L 10 5 L 0 10 z" fill="white" stroke="#B5471F" stroke-width="1"/>' +
        '</marker>' +
        '<marker id="mv-arr-triangle-open-start-hl" viewBox="0 0 10 10" refX="9" refY="5" ' +
          'markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
          '<path d="M 0 0 L 10 5 L 0 10 z" fill="white" stroke="#B5471F" stroke-width="1"/>' +
        '</marker>' +
        '<marker id="mv-arr-dot-end-hl" viewBox="0 0 10 10" refX="5" refY="5" ' +
          'markerWidth="5" markerHeight="5" orient="auto-start-reverse">' +
          '<circle cx="5" cy="5" r="3.5" fill="#B5471F"/>' +
        '</marker>' +
        '<marker id="mv-arr-dot-start-hl" viewBox="0 0 10 10" refX="5" refY="5" ' +
          'markerWidth="5" markerHeight="5" orient="auto-start-reverse">' +
          '<circle cx="5" cy="5" r="3.5" fill="#B5471F"/>' +
        '</marker>' +
      '</defs>');
  }

  // Build the SVG markup for a single arrow from trace → mover.
  // `inert` is the holding-area case: the link is drawn but takes no pointer
  // and carries no handle, since the drag and double-click code listens on the
  // canvas SVG and a control that looks live and is not would be worse than
  // none. Its chain can be styled once the piece is merged into the tree.
  function buildArrowMarkup(traceNode, moverNode, meta, groupKey, isGhost, stackIdx, treeMaxY, isTopLink, treeCenterX, forExport, endHeightOverride, startPoint, endPoint, isUnanchored, inert) {
    // RESOLVED PER HOP, ONCE, at the top. This function draws ONE link of a
    // chain, and everything below reads `meta` — the dash pattern, the width,
    // the head, the colour — so overriding it here is what makes a per-hop
    // setting reach all of them without each having to remember to ask.
    // A hop with no settings of its own gets the chain's, unchanged.
    meta = getLinkMeta(groupKey, traceNode ? traceNode.id : null);
    // Compute the EFFECTIVE arrow endpoint. If the mover is sitting inside
    // an outer movement's copy (e.g. V was first adjoined to v, then v moved
    // to T — V's copy is now inside the moved v), we want V's arrow to
    // point at v's trace (the original v location), not chase V's copy
    // across the tree.
    var effectiveEnd = findEffectiveArrowEnd(moverNode);
    // If an endpoint is hidden inside a collapsed constituent, redirect it to
    // the visible triangle (its outermost collapsed ancestor) so the arrow
    // points at the triangle / its yield text instead of vanishing.
    var startNode = outermostCollapsedAncestor(traceNode) || traceNode;
    effectiveEnd = outermostCollapsedAncestor(effectiveEnd) || effectiveEnd;
    var traceBottom = startNode.y + getLeafTotalHeight(startNode);
    // For the endpoint, point at the BOTTOM of the entire subtree, so the
    // arrow visually targets "the whole head/projection" rather than just
    // the root node's label. Especially relevant for adjunction wrappers
    // like [v [v] [V pet]], where targeting just the wrapper label would
    // make the arrowhead land too high.
    var endSubtreeBottom = getSubtreeBottomY(effectiveEnd);
    // Present mode: while the moved element RESTS at an intermediate landing,
    // that position displays the (tall) mover content instead of a short trace.
    // endHeightOverride lets the caller push the endpoint below that content so
    // the arrowhead doesn't land inside it.
    if (typeof endHeightOverride === 'number') {
      endSubtreeBottom = Math.max(endSubtreeBottom, effectiveEnd.y + endHeightOverride);
    }
    var startX = startNode.x;
    var startY = traceBottom + 4;
    var endX = effectiveEnd.x;
    var endY = endSubtreeBottom + 14;
    // An endpoint inside a word is given directly: it is a glyph, not a node,
    // so nothing about the node's box applies to it.
    if (startPoint) { startX = startPoint.x; startY = startPoint.y + 5; }
    if (endPoint) { endX = endPoint.x; endY = endPoint.y + 7; }
    // Stepped arrows can collide when multiple movements share the same
    // vertical region. Stagger their horizontal segments by group order so
    // they read as separate paths. 20px gap is enough to be visually
    // distinct without making the stepped shape look chaotic.
    var stepStagger = (typeof stackIdx === 'number' ? stackIdx : 0) * 20;

    var pathD;
    // We also compute a "natural" midpoint and a unit normal for label placement
    var midX_default, midY_default, normalX, normalY;
    if (meta.arrowStyle === 'straight') {
      pathD = 'M ' + startX + ',' + startY + ' L ' + endX + ',' + endY;
      midX_default = (startX + endX) / 2;
      midY_default = (startY + endY) / 2;
      // Normal: perpendicular to (endX-startX, endY-startY), pointing "up"
      var dxL = endX - startX, dyL = endY - startY;
      var lenL = Math.sqrt(dxL * dxL + dyL * dyL) || 1;
      normalX = -dyL / lenL;
      normalY = dxL / lenL;
      // ensure normal points up (negative Y in SVG)
      if (normalY > 0) { normalX = -normalX; normalY = -normalY; }
    } else if (meta.arrowStyle === 'stepped') {
      // Base step depth — enough to clear the local node area
      var baseStep = Math.max(startY, endY) + 30 + stepStagger;
      // For long-haul arrows that span a wide horizontal distance, route
      // BELOW the entire tree to avoid cutting through nodes. Threshold:
      // if the chord is wider than ~250px, treat it as long-haul.
      var chord = Math.abs(endX - startX);
      var stepY;
      if (chord > 250 && treeMaxY > 0) {
        stepY = treeMaxY + 30 + stepStagger;
      } else {
        stepY = baseStep;
      }
      pathD = 'M ' + startX + ',' + startY +
              ' L ' + startX + ',' + stepY +
              ' L ' + endX + ',' + stepY +
              ' L ' + endX + ',' + endY;
      midX_default = (startX + endX) / 2;
      midY_default = stepY;
      normalX = 0;
      normalY = -1;  // up
    } else {
      // 'curve' (default) — quadratic bezier bowing gently downward. Depth is
      // bounded and scales with the horizontal span, so the arc stays modest
      // even for long movements. We deliberately do NOT (a) bow sideways
      // around the tree, nor (b) dive below the whole tree for wide spans —
      // both produced absurd, oversized loops. A small bow is preferred; the
      // user can drag the handle to deepen it if a particular arc grazes a node.
      var midX_c = (startX + endX) / 2;
      var dx = Math.abs(endX - startX);
      var depth = Math.max(40, Math.min(120, dx * 0.32));
      var ctrlY = Math.max(startY, endY) + depth;
      // User-controlled adjustment: dragging this link's handle adds an offset
      // to ctrlY. Each link of a chain has its OWN offset, keyed by the link's
      // lower endpoint id (traceNode is the lower member of this hop). Falls
      // back to the group-wide curveDepthOffset for legacy single-arrow files.
      var linkKey = traceNode.id;
      var userOffset;
      if (meta.linkCurveOffsets && typeof meta.linkCurveOffsets[linkKey] === 'number') {
        userOffset = meta.linkCurveOffsets[linkKey];
      } else {
        userOffset = meta.curveDepthOffset || 0;
      }
      ctrlY += userOffset * 2;
      var userOffsetX = (meta.linkCurveOffsetsX && typeof meta.linkCurveOffsetsX[linkKey] === 'number')
        ? meta.linkCurveOffsetsX[linkKey] : 0;
      midX_c += userOffsetX * 2;
      pathD = 'M ' + startX + ',' + startY +
              ' Q ' + midX_c + ',' + ctrlY + ' ' + endX + ',' + endY;
      midX_default = (startX + 2 * midX_c + endX) / 4;
      midY_default = (startY + 2 * ctrlY + endY) / 4;
      var tx = endX - startX, ty = endY - startY;
      var tlen = Math.sqrt(tx * tx + ty * ty) || 1;
      normalX = -ty / tlen;
      normalY = tx / tlen;
      if (normalY > 0) { normalX = -normalX; normalY = -normalY; }
    }

    // A COVERT MOVEMENT IS DRAWN DASHED, and the dashes are derived from the
    // fact rather than stored as a style: recorded once where the chain is born,
    // so nothing can set a chain covert and leave it looking overt, or the
    // reverse. A line style chosen by hand still wins, because a reader who has
    // reached for that control is answering a question about the drawing and not
    // about the derivation.
    var dashAttr = '';
    if (meta.lineStyle === 'dashed') dashAttr = ' stroke-dasharray="6 4"';
    else if (meta.lineStyle === 'dotted') dashAttr = ' stroke-dasharray="1.5 3"';

    var lineWidth = meta.lineWidth || 1.2;
    var isHighlighted = (typeof _highlightedGroup !== 'undefined' && _highlightedGroup === groupKey);
    // EACH HOP CARRIES ITS OWN KEY, the same one the curve handle already uses:
    // the id of the link's lower endpoint. Without it a double-click knew only
    // which CHAIN it had landed on, so every appearance setting had to apply to
    // the whole chain — while the drag handle, keyed this way from the start,
    // was already per hop. A successive-cyclic chain is several movements and
    // there is no reason its hops cannot be styled apart.
    var groupAttrs = 'class="movement-arrow' + (isGhost ? ' movement-arrow-ghost' : '') + (isHighlighted ? ' movement-arrow-highlight' : '') + '" data-group="' + escapeXml(groupKey) + '" data-link="' + escapeXml(String(traceNode.id)) + '" style="' + (inert ? 'pointer-events:none;' : 'cursor:pointer;') + '"';

    // Ghost mode: pale grey, thinner, dashed regardless of lineStyle
    // THE ORDER MATTERS. Ghost and highlight are states of the drawing — a link
    // being previewed, a link under the pointer — and they must show whatever
    // the reader has coloured the chain, or the feedback stops being feedback.
    // A chain colour is content and comes next; the ink is the fallback.
    var chainColor = normalizeHexColor(meta.color);
    var strokeColor = isGhost
      ? (forExport ? '#C8C4BA' : screenGhost)
      : (isHighlighted
          ? (forExport ? '#B5471F' : screenAccent)
          : (chainColor || (forExport ? PAPER_INK_STRONG : screenInkStrong)));
    // A link with an endpoint inside a word is dashed whatever the group's own
    // line style: it is drawn from a glyph, not from a constituent, and no
    // locality or ECP check can ever reach it.
    var effectiveDash = isGhost ? ' stroke-dasharray="3 3"'
                      : (isUnanchored ? ' stroke-dasharray="5 3"' : dashAttr);
    var effectiveWidth = isGhost ? Math.max(0.7, lineWidth * 0.7) : (isHighlighted ? lineWidth + 0.6 : lineWidth);

    // Compose marker attributes based on head shape + start/end choices.
    // ghost mode renders no markers (already pale enough).
    var markerAttr = '';
    if (!isGhost) {
      var head = meta.arrowHead || 'triangle';
      if (head !== 'none') {
        var hlSuffix = isHighlighted ? '-hl' : '';
        var endMarkerId = 'mv-arr-' + head + '-end' + hlSuffix;
        markerAttr += ' marker-end="url(#' + endMarkerId + ')"';
        if (meta.arrowAtStart) {
          var startMarkerId = 'mv-arr-' + head + '-start' + hlSuffix;
          markerAttr += ' marker-start="url(#' + startMarkerId + ')"';
        }
      }
    }

    var pathMarkup =
      '<g ' + groupAttrs + '>' +
        // Invisible thick path for easier clicking
        '<path d="' + pathD + '" stroke="transparent" stroke-width="14" fill="none"/>' +
        // Visible path
        '<path d="' + pathD + '" stroke="' + strokeColor + '" stroke-width="' + effectiveWidth + '" fill="none"' +
          effectiveDash +
          markerAttr + '/>';

    // Drag handle for curves — one per LINK, sitting at that link's apex.
    // Drag in EITHER direction: vertically sinks or raises the hop, sideways
    // slides its apex along the span. data-link carries the link's
    // lower-endpoint id so the drag writes per-link offsets.
    if (!isGhost && !forExport && !inert && meta.arrowStyle === 'curve') {
      pathMarkup +=
        '<circle class="arrow-curve-handle" data-group="' + escapeXml(groupKey) + '" ' +
          'data-link="' + escapeXml(String(traceNode.id)) + '" ' +
          'cx="' + midX_default + '" cy="' + midY_default + '" r="6" ' +
          'fill="' + screenSurface + '" stroke="' + screenAccent + '" stroke-width="1.2" ' +
          'style="cursor:move;"/>';
    }

    // Optional label (rich text) — only on the chain's TOP link (one label per
    // movement group), skipped in ghost mode for visual clarity.
    if (!isGhost && isTopLink && meta.label && !richIsEmpty(meta.label)) {
      var labelFs = meta.labelFontSize || 10;
      // Apply offset along tangent (T) and along normal (N).
      // labelOffsetT in [-1, 1] shifts along the chord (rough proxy for sliding along curve)
      // labelOffsetN in pixels shifts perpendicular (toward normal direction = "up" = away from curve)
      var tShift = meta.labelOffsetT || 0;
      var nShift = meta.labelOffsetN || 0;

      // For tangent shift, use the chord direction
      var chordDx = endX - startX;
      var chordDy = endY - startY;
      var chordLen = Math.sqrt(chordDx * chordDx + chordDy * chordDy) || 1;
      var tDirX = chordDx / chordLen;
      var tDirY = chordDy / chordLen;
      // tShift of 1.0 = move halfway from default-mid to endpoint along chord
      var halfChord = chordLen / 2;
      var labelX = midX_default + tDirX * tShift * halfChord + normalX * nShift;
      var labelY = midY_default + tDirY * tShift * halfChord + normalY * nShift - 4; // small lift for visual baseline

      // Render label text — supports rich HTML
      var labelRuns = richToRuns(meta.label);
      var labelTspans = runsToSvgTspans(labelRuns, labelFs, false);

      // Estimate text width for background pill
      var labelW = estimateRichWidth(meta.label, labelFs, false);
      var pillW = labelW + 12;
      var pillH = labelFs + 6;

      pathMarkup +=
        // White background pill
        '<rect x="' + (labelX - pillW / 2) + '" y="' + (labelY - pillH + 2) + '" ' +
          'width="' + pillW + '" height="' + pillH + '" rx="3" ' +
          'fill="' + (forExport ? 'rgba(250,248,244,0.92)' : screenGlass) + '" stroke="none"/>' +
        '<text x="' + labelX + '" y="' + labelY + '" text-anchor="middle" ' +
          'font-family="JetBrains Mono, Menlo, Consolas, monospace" font-size="' + labelFs + '" ' +
          'fill="' + treeInkStrong(forExport) + '" style="pointer-events:none;user-select:none;">' +
          labelTspans +
        '</text>';
    }

    pathMarkup += '</g>';
    // Record this arrow's bounding extent so the canvas (and exports) can grow
    // to include the arc instead of clipping it. midX/midY_default is the arc's
    // apex, which for a downward bow is its lowest point.
    if (_arrowExtent) {
      var arcLoX = Math.min(startX, endX, midX_default);
      var arcHiX = Math.max(startX, endX, midX_default);
      var arcLoY = Math.min(startY, endY, midY_default);
      var arcHiY = Math.max(startY, endY, midY_default);
      if (arcLoX < _arrowExtent.minX) _arrowExtent.minX = arcLoX;
      if (arcHiX > _arrowExtent.maxX) _arrowExtent.maxX = arcHiX;
      if (arcLoY < _arrowExtent.minY) _arrowExtent.minY = arcLoY;
      if (arcHiY > _arrowExtent.maxY) _arrowExtent.maxY = arcHiY;
    }
    return pathMarkup;
  }

  // Tracks whether the most recent internal merge was non-standard (sideward).
  // Used to display a hint at the bottom of the canvas.
  var lastInternalMergeWasNonStandard = false;

