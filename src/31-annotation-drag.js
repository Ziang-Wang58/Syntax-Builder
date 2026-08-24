  // ============================================================
  // ANNOTATION INTERACTION (mousedown on layer; mousemove/up on document)
  // ============================================================
  function bindAnnotationInteraction() {
    var canvas = document.getElementById('canvasArea');
    var layer = document.getElementById('annotationLayer');
    if (!layer) return;

    // Click on canvas while a tool is armed → drop annotation. For
    // endpoint types (arrow / line) we use click-and-drag to define
    // the line; for bbox types we drop on click.
    canvas.addEventListener('mousedown', function(e) {
      if (!pendingAnnotationType) return;
      // Ignore clicks on existing annotations
      if (e.target.closest('.annotation-item') ||
          e.target.closest('.annotation-handle') ||
          e.target.closest('.annotation-rotate-handle') ||
          e.target.closest('.annotation-endpoint-handle') ||
          e.target.closest('.annotation-curve-handle')) return;
      var rect = canvas.getBoundingClientRect();
      var px = client2cx(e.clientX - rect.left + canvas.scrollLeft);
      var py = client2cx(e.clientY - rect.top + canvas.scrollTop);
      var type = pendingAnnotationType;
      pendingAnnotationType = null;
      canvas.classList.remove('annotation-arming');
      var hint = document.getElementById('annotationHint');
      if (hint) hint.remove();
      e.preventDefault();
      e.stopPropagation();

      if (type === 'arrow' || type === 'line') {
        // Drag-to-draw: x1,y1 = mousedown pos; x2,y2 follows the mouse.
        startDrawEndpointAnnotation(type, px, py, e);
      } else {
        addAnnotation(type, px, py);
      }
    }, true);

    // Mousedown on layer: dispatch to the right handle / item
    layer.addEventListener('mousedown', function(e) {
      var endpointH = e.target.closest('.annotation-endpoint-handle');
      var curveH    = e.target.closest('.annotation-curve-handle');
      var handle    = e.target.closest('.annotation-handle');
      var rotHandle = e.target.closest('.annotation-rotate-handle');
      var item      = e.target.closest('.annotation-item');
      var sel       = e.target.closest('.annotation-selection');

      if (endpointH && sel) {
        var epid = parseInt(sel.getAttribute('data-ann-id'), 10);
        startDragEndpoint(epid, endpointH.getAttribute('data-handle'), e);
        e.preventDefault(); e.stopPropagation();
        return;
      }
      if (curveH && sel) {
        var curid = parseInt(sel.getAttribute('data-ann-id'), 10);
        startDragCurvature(curid, e);
        e.preventDefault(); e.stopPropagation();
        return;
      }
      if (handle && sel) {
        var hid = parseInt(sel.getAttribute('data-ann-id'), 10);
        startResizeAnnotation(hid, handle.getAttribute('data-handle'), e);
        e.preventDefault(); e.stopPropagation();
        return;
      }
      if (rotHandle && sel) {
        var rid = parseInt(sel.getAttribute('data-ann-id'), 10);
        startRotateAnnotation(rid, e);
        e.preventDefault(); e.stopPropagation();
        return;
      }
      if (item) {
        var aid = parseInt(item.getAttribute('data-ann-id'), 10);
        if (editingAnnotationId === aid) return;
        var isShift = e.shiftKey;
        var isCmd = e.metaKey || e.ctrlKey;
        var alreadySelected = (selectedAnnotationIds.indexOf(aid) >= 0);
        if (isShift || isCmd) {
          if (alreadySelected) {
            selectedAnnotationIds = selectedAnnotationIds.filter(function(x){return x !== aid;});
          } else {
            selectedAnnotationIds = selectedAnnotationIds.concat([aid]);
          }
          selectedIds = [];
          render();
          e.preventDefault(); e.stopPropagation();
          return;
        }
        // Single-select click: update the selection state but DEFER the
        // render. If we render right now, the next click in a potential
        // double-click lands on a freshly-rebuilt DOM element — which
        // is technically a different node, so `dblclick` never fires.
        // Instead, let startMoveAnnotation handle re-rendering when an
        // actual drag begins (or on mouseup if no drag occurred and a
        // re-render is needed for the selection overlay).
        var selectionChanged = false;
        if (!alreadySelected) {
          selectedAnnotationIds = [aid];
          selectedIds = [];
          selectionChanged = true;
        }
        if (selectedAnnotationIds.length > 1) {
          startMoveAnnotations(selectedAnnotationIds.slice(), e, selectionChanged);
        } else {
          startMoveAnnotation(aid, e, selectionChanged);
        }
        e.preventDefault(); e.stopPropagation();
        return;
      }
    });

    // Double-click on text annotation → enter edit mode
    layer.addEventListener('dblclick', function(e) {
      var item = e.target.closest('.annotation-item');
      if (!item) return;
      var aid = parseInt(item.getAttribute('data-ann-id'), 10);
      var ann = getAnnotation(aid);
      if (ann && ann.type === 'text') {
        startEditingAnnotation(aid);
        e.preventDefault(); e.stopPropagation();
      }
    });
  }

  // ----- Endpoint-mode drawing (click and drag on empty canvas) -----
  function startDrawEndpointAnnotation(type, startCanvasX, startCanvasY, downEvent) {
    var ann = makeDefaultAnnotation(type, startCanvasX, startCanvasY);
    ann.x1 = startCanvasX;
    ann.y1 = startCanvasY;
    ann.x2 = startCanvasX;     // initially zero-length; updated on mousemove
    ann.y2 = startCanvasY;
    syncEndpointBBox(ann);
    annotations.push(ann);
    selectedAnnotationIds = [ann.id];
    selectedIds = [];
    render();
    var startMouseX = downEvent.clientX, startMouseY = downEvent.clientY;
    function onMove(e) {
      ann.x2 = startCanvasX + (e.clientX - startMouseX);
      ann.y2 = startCanvasY + (e.clientY - startMouseY);
      syncEndpointBBox(ann);
      renderAnnotations();
    }
    function onUp() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      // If user just clicked without dragging, leave a default-length line
      // (so the annotation is visible & selectable).
      var dlen2 = (ann.x2 - ann.x1) * (ann.x2 - ann.x1) + (ann.y2 - ann.y1) * (ann.y2 - ann.y1);
      if (dlen2 < 25) {
        ann.x2 = ann.x1 + 100;
        ann.y2 = ann.y1;
        syncEndpointBBox(ann);
        render();
      }
      snapshot();
    }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  // ----- Endpoint drag (move x1,y1 or x2,y2 of an existing arrow/line) -----
  function startDragEndpoint(id, which, downEvent) {
    var ann = getAnnotation(id);
    if (!ann) return;
    var origX1 = ann.x1, origY1 = ann.y1, origX2 = ann.x2, origY2 = ann.y2;
    var startX = downEvent.clientX, startY = downEvent.clientY;
    function onMove(e) {
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      var px, py;
      if (which === 'ep1') {
        px = origX1 + dx; py = origY1 + dy;
      } else {
        px = origX2 + dx; py = origY2 + dy;
      }
      // Snap the point to tree-node / annotation edges
      var snap = computePointSnap(px, py, e.altKey);
      if (which === 'ep1') {
        ann.x1 = snap.x; ann.y1 = snap.y;
      } else {
        ann.x2 = snap.x; ann.y2 = snap.y;
      }
      activeSnapGuides = snap.guides;
      syncEndpointBBox(ann);
      renderAnnotations();
    }
    function onUp() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      activeSnapGuides = [];
      renderAnnotations();
      snapshot();
    }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  // ----- Curvature drag (for curved arrow or line) -----
  function startDragCurvature(id, downEvent) {
    var ann = getAnnotation(id);
    if (!ann || (ann.type !== 'arrow' && ann.type !== 'line')) return;
    if (ann.pathStyle !== 'curved') return;
    var origCurv = ann.curvature || 0;
    // The handle is positioned at midpoint + perp * curvature. When user
    // drags, project the new position onto the perpendicular axis to get
    // the new curvature value.
    var midX = (ann.x1 + ann.x2) / 2;
    var midY = (ann.y1 + ann.y2) / 2;
    var dx = ann.x2 - ann.x1, dy = ann.y2 - ann.y1;
    var len = Math.sqrt(dx*dx + dy*dy) || 1;
    var perpX = -dy / len, perpY = dx / len;
    // Convert clientXY to canvas coords:
    var canvas = document.getElementById('canvasArea');
    var crect = canvas.getBoundingClientRect();
    function onMove(e) {
      var mx = client2cx(e.clientX - crect.left + canvas.scrollLeft);
      var my = client2cx(e.clientY - crect.top + canvas.scrollTop);
      // Project (mx - midX, my - midY) onto perpendicular axis
      var newCurv = (mx - midX) * perpX + (my - midY) * perpY;
      ann.curvature = newCurv;
      syncEndpointBBox(ann);
      renderAnnotations();
    }
    function onUp() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      snapshot();
    }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  // ============================================================
  // SNAPPING (drag-to-align)
  // ============================================================
  // Returns an object { dx, dy, guides } given a candidate movement
  // delta. If snapping engages on either axis, the delta is adjusted so
  // the candidate snap lines up exactly, and a guide line description is
  // appended to `guides` for drawing.
  //
  // `subject` is either an annotation object {x,y,w,h} or a group bbox.
  // For groups, pass `excludeIds` so the targets list excludes the
  // moving group members.
  function computeMoveSnap(subject, dx, dy, altHeld, excludeIds) {
    var result = { dx: dx, dy: dy, guides: [] };
    if (!snapEnabled || altHeld) return result;

    var sx = subject.x + dx;
    var sy = subject.y + dy;
    var sw = subject.w, sh = subject.h;
    var subjLines = {
      v: [sx, sx + sw / 2, sx + sw],   // left / center-x / right
      h: [sy, sy + sh / 2, sy + sh]    // top / center-y / bottom
    };

    var targets = collectSnapTargets(excludeIds || (subject.id != null ? [subject.id] : []));

    // For each axis, find the closest target line under threshold
    var bestX = { dist: SNAP_THRESHOLD + 1, adjust: 0, guide: null };
    var bestY = { dist: SNAP_THRESHOLD + 1, adjust: 0, guide: null };
    for (var i = 0; i < subjLines.v.length; i++) {
      var sxi = subjLines.v[i];
      for (var j = 0; j < targets.v.length; j++) {
        var tv = targets.v[j];
        var d = Math.abs(sxi - tv.x);
        if (d < bestX.dist) {
          bestX.dist = d;
          bestX.adjust = tv.x - sxi;
          // Guide line spans from min subj/target top to max bottom
          var startY = Math.min(sy, tv.minY != null ? tv.minY : sy);
          var endY   = Math.max(sy + sh, tv.maxY != null ? tv.maxY : sy + sh);
          bestX.guide = { axis: 'v', x: tv.x, start: startY, end: endY };
        }
      }
    }
    for (var k = 0; k < subjLines.h.length; k++) {
      var syk = subjLines.h[k];
      for (var l = 0; l < targets.h.length; l++) {
        var th = targets.h[l];
        var d2 = Math.abs(syk - th.y);
        if (d2 < bestY.dist) {
          bestY.dist = d2;
          bestY.adjust = th.y - syk;
          var startX = Math.min(sx, th.minX != null ? th.minX : sx);
          var endX   = Math.max(sx + sw, th.maxX != null ? th.maxX : sx + sw);
          bestY.guide = { axis: 'h', y: th.y, start: startX, end: endX };
        }
      }
    }

    if (bestX.dist <= SNAP_THRESHOLD) {
      result.dx = dx + bestX.adjust;
      if (bestX.guide) result.guides.push(bestX.guide);
    }
    if (bestY.dist <= SNAP_THRESHOLD) {
      result.dy = dy + bestY.adjust;
      if (bestY.guide) result.guides.push(bestY.guide);
    }
    return result;
  }

  // Same idea but for a single point (used for endpoint dragging).
  // Returns { x, y, guides }.
  function computePointSnap(px, py, altHeld) {
    var result = { x: px, y: py, guides: [] };
    if (!snapEnabled || altHeld) return result;
    var targets = collectSnapTargets([]);
    var bestX = { dist: SNAP_THRESHOLD + 1, x: px, guide: null };
    var bestY = { dist: SNAP_THRESHOLD + 1, y: py, guide: null };
    for (var i = 0; i < targets.v.length; i++) {
      var tv = targets.v[i];
      var d = Math.abs(px - tv.x);
      if (d < bestX.dist) {
        bestX.dist = d;
        bestX.x = tv.x;
        var sY = Math.min(py - 8, tv.minY != null ? tv.minY : py);
        var eY = Math.max(py + 8, tv.maxY != null ? tv.maxY : py);
        bestX.guide = { axis: 'v', x: tv.x, start: sY, end: eY };
      }
    }
    for (var j = 0; j < targets.h.length; j++) {
      var th = targets.h[j];
      var d2 = Math.abs(py - th.y);
      if (d2 < bestY.dist) {
        bestY.dist = d2;
        bestY.y = th.y;
        var sX = Math.min(px - 8, th.minX != null ? th.minX : px);
        var eX = Math.max(px + 8, th.maxX != null ? th.maxX : px);
        bestY.guide = { axis: 'h', y: th.y, start: sX, end: eX };
      }
    }
    if (bestX.dist <= SNAP_THRESHOLD) {
      result.x = bestX.x;
      if (bestX.guide) result.guides.push(bestX.guide);
    }
    if (bestY.dist <= SNAP_THRESHOLD) {
      result.y = bestY.y;
      if (bestY.guide) result.guides.push(bestY.guide);
    }
    return result;
  }

  // Gather snap target lines. Returns { v: [{x, minY, maxY}, ...], h: [...] }
  // Targets include: other annotations' edges + centers, and tree nodes'
  // left/center/right edges and top/center/bottom (using the node-hit
  // rectangles in the rendered SVG).
  function collectSnapTargets(excludeIds) {
    var vert = [];     // vertical guide lines (constant x)
    var horz = [];     // horizontal guide lines (constant y)

    // Annotations (other than the moving ones)
    for (var i = 0; i < annotations.length; i++) {
      var a = annotations[i];
      if (excludeIds.indexOf(a.id) >= 0) continue;
      var ax = a.x, ay = a.y, aw = a.w, ah = a.h;
      vert.push({ x: ax,           minY: ay, maxY: ay + ah });
      vert.push({ x: ax + aw / 2,  minY: ay, maxY: ay + ah });
      vert.push({ x: ax + aw,      minY: ay, maxY: ay + ah });
      horz.push({ y: ay,           minX: ax, maxX: ax + aw });
      horz.push({ y: ay + ah / 2,  minX: ax, maxX: ax + aw });
      horz.push({ y: ay + ah,      minX: ax, maxX: ax + aw });
    }

    // Tree node hit boxes (in canvas coords). These have data-id and are
    // children of the canvasSvg. We read their x/y/width/height attributes
    // (which are in svg coords, same as the canvas coord system).
    try {
      var canvas = document.getElementById('canvasArea');
      var hits = canvas.querySelectorAll('.node-hit');
      for (var h = 0; h < hits.length; h++) {
        var hb = hits[h];
        var nx = parseFloat(hb.getAttribute('x'));
        var ny = parseFloat(hb.getAttribute('y'));
        var nw = parseFloat(hb.getAttribute('width'));
        var nh = parseFloat(hb.getAttribute('height'));
        if (isNaN(nx) || isNaN(ny) || isNaN(nw) || isNaN(nh)) continue;
        vert.push({ x: nx,           minY: ny, maxY: ny + nh });
        vert.push({ x: nx + nw / 2,  minY: ny, maxY: ny + nh });
        vert.push({ x: nx + nw,      minY: ny, maxY: ny + nh });
        horz.push({ y: ny,           minX: nx, maxX: nx + nw });
        horz.push({ y: ny + nh / 2,  minX: nx, maxX: nx + nw });
        horz.push({ y: ny + nh,      minX: nx, maxX: nx + nw });
      }
    } catch (err) { /* ignore — defensive */ }

    // For each leaf with word content, add the word's bbox edges and
    // — most importantly — the visual VERTICAL CENTER of each word line
    // as snap targets. SVG <text> uses baseline for its y attribute,
    // which is not the visual center; the visual center sits roughly
    // WORD_FONT_SIZE * 0.35 above the baseline (typical x-height).
    try {
      var keys = Object.keys(nodes);
      var visualCenterOffset = WORD_FONT_SIZE * 0.35;  // baseline -> visual center
      for (var k = 0; k < keys.length; k++) {
        var n = nodes[keys[k]];
        if (!n.isLeaf || !hasWordContent(n)) continue;
        if (typeof n.x !== 'number' || typeof n.y !== 'number') continue;
        var entries = getWordEntries(n);
        if (!entries || entries.length === 0) continue;

        var aboveLines = Array.isArray(n.aboveWords) ? n.aboveWords : [];
        var belowLines = Array.isArray(n.belowWords) ? n.belowWords : [];
        var aboveCount = aboveLines.length;
        var hasMain    = (n.word !== undefined && n.word !== null && n.word !== '');

        // Widest line width for the X edges
        var maxWordW = 0;
        for (var ei = 0; ei < entries.length; ei++) {
          var ww = estimateRichWidth(entries[ei].html, WORD_FONT_SIZE,
                                      entries[ei].italic);
          if (ww > maxWordW) maxWordW = ww;
        }
        if (maxWordW <= 0) continue;
        var wLeft  = n.x - maxWordW / 2;
        var wRight = n.x + maxWordW / 2;

        // Y range spanning the whole word band — top is the first line's
        // top-edge, bottom is the last line's bottom-edge.
        var firstTop = (aboveCount > 0) ? getAboveTopOffset(n)
                                        : getMainWordTopOffset(n);
        var wTop = n.y + firstTop;
        var wBot = n.y + getLeafTotalHeight(n);

        vert.push({ x: wLeft,  minY: wTop, maxY: wBot });
        vert.push({ x: n.x,    minY: wTop, maxY: wBot });
        vert.push({ x: wRight, minY: wTop, maxY: wBot });

        // Visual center Y of every word line. We compute the same way
        // the renderer does: y = top-of-band + WORD_FONT_SIZE - 4 gives
        // the BASELINE; the visual center is one x-height higher.
        var mainTopOff = getMainWordTopOffset(n);
        // above lines
        var aTop = getAboveTopOffset(n);
        for (var ai = 0; ai < aboveCount; ai++) {
          var aBase = n.y + aTop + ai * WORD_LINE_HEIGHT + WORD_FONT_SIZE - 4;
          horz.push({ y: aBase - visualCenterOffset,
                       minX: wLeft, maxX: wRight });
        }
        // main word
        if (hasMain) {
          var mBase = n.y + mainTopOff + WORD_FONT_SIZE - 4;
          horz.push({ y: mBase - visualCenterOffset,
                       minX: wLeft, maxX: wRight });
        }
        // below lines
        var belowStartOff = mainTopOff + (hasMain ? WORD_LINE_HEIGHT : 0);
        for (var bi = 0; bi < belowLines.length; bi++) {
          var bBase = n.y + belowStartOff + bi * WORD_LINE_HEIGHT + WORD_FONT_SIZE - 4;
          horz.push({ y: bBase - visualCenterOffset,
                       minX: wLeft, maxX: wRight });
        }
        // Also the overall top & bottom of the whole word band
        horz.push({ y: wTop, minX: wLeft, maxX: wRight });
        horz.push({ y: wBot, minX: wLeft, maxX: wRight });
      }
    } catch (err2) { /* ignore */ }

    return { v: vert, h: horz };
  }


  function startMoveAnnotation(id, downEvent, selectionChanged) {
    var ann = getAnnotation(id);
    if (!ann) return;
    var isEndpoint = (ann.type === 'arrow' || ann.type === 'line');
    var origX = ann.x, origY = ann.y;
    var origX1, origY1, origX2, origY2;
    if (isEndpoint) {
      origX1 = ann.x1; origY1 = ann.y1;
      origX2 = ann.x2; origY2 = ann.y2;
    }
    var startX = downEvent.clientX, startY = downEvent.clientY;
    var movedFar = false;
    function onMove(e) {
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      // Tiny initial wiggles don't count as a drag — this is important
      // for letting native dblclick fire when the user is double-clicking.
      if (!movedFar && Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
      movedFar = true;
      var snap = computeMoveSnap(ann, dx, dy, e.altKey);
      dx = snap.dx; dy = snap.dy;
      if (isEndpoint) {
        ann.x1 = origX1 + dx; ann.y1 = origY1 + dy;
        ann.x2 = origX2 + dx; ann.y2 = origY2 + dy;
        syncEndpointBBox(ann);
      } else {
        ann.x = origX + dx;
        ann.y = origY + dy;
      }
      activeSnapGuides = snap.guides;
      renderAnnotations();
    }
    function onUp() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      activeSnapGuides = [];
      // Render only if we actually moved (so the selection overlay
      // catches up) or if the click changed selection. A pure no-op
      // click on an already-selected annotation skips render entirely
      // so that a follow-up click can still trigger dblclick.
      if (movedFar) {
        renderAnnotations();
        snapshot();
      } else if (selectionChanged) {
        renderAnnotations();
      }
    }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  // Move multiple selected annotations together. All endpoints / bbox
  // positions are shifted by the same delta. Snapping uses the BBOX of
  // the whole group.
  function startMoveAnnotations(ids, downEvent, selectionChanged) {
    var origs = [];
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (var i = 0; i < ids.length; i++) {
      var a = getAnnotation(ids[i]);
      if (!a) continue;
      var o = { id: ids[i], x: a.x, y: a.y };
      if (a.type === 'arrow' || a.type === 'line') {
        o.x1 = a.x1; o.y1 = a.y1; o.x2 = a.x2; o.y2 = a.y2;
      }
      origs.push(o);
      if (a.x < minX) minX = a.x;
      if (a.y < minY) minY = a.y;
      if (a.x + a.w > maxX) maxX = a.x + a.w;
      if (a.y + a.h > maxY) maxY = a.y + a.h;
    }
    var groupBbox = { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
    var startX = downEvent.clientX, startY = downEvent.clientY;
    var movedFar = false;
    function onMove(e) {
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      if (!movedFar && Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
      movedFar = true;
      var snap = computeMoveSnap(groupBbox, dx, dy, e.altKey, ids);
      dx = snap.dx; dy = snap.dy;
      for (var i = 0; i < origs.length; i++) {
        var o = origs[i];
        var a = getAnnotation(o.id);
        if (!a) continue;
        if (a.type === 'arrow' || a.type === 'line') {
          a.x1 = o.x1 + dx; a.y1 = o.y1 + dy;
          a.x2 = o.x2 + dx; a.y2 = o.y2 + dy;
          syncEndpointBBox(a);
        } else {
          a.x = o.x + dx; a.y = o.y + dy;
        }
      }
      activeSnapGuides = snap.guides;
      renderAnnotations();
    }
    function onUp() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      activeSnapGuides = [];
      if (movedFar) {
        renderAnnotations();
        snapshot();
      } else if (selectionChanged) {
        renderAnnotations();
      }
    }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  function startResizeAnnotation(id, handle, downEvent) {
    var ann = getAnnotation(id);
    if (!ann) return;
    var origX = ann.x, origY = ann.y, origW = ann.w, origH = ann.h;
    var origCx = origX + origW / 2;
    var origCy = origY + origH / 2;
    var origFs = ann.fontSize || 12;
    var rotRad = (ann.rotation || 0) * Math.PI / 180;
    var cos = Math.cos(rotRad), sin = Math.sin(rotRad);
    var startX = downEvent.clientX, startY = downEvent.clientY;

    // The "opposite" reference of this handle (in unrotated local coords,
    // centered at the box center). For a corner we keep the diagonal
    // corner fixed; for an edge we keep the opposite edge midpoint fixed.
    // Coordinates are half-extents along (+x = east, +y = south).
    var oppSign = {
      'nw': [ 0.5,  0.5],   // opposite = SE
      'n':  [ 0,    0.5],   // opposite = S edge midpoint
      'ne': [-0.5,  0.5],
      'e':  [-0.5,  0],
      'se': [-0.5, -0.5],
      's':  [ 0,   -0.5],
      'sw': [ 0.5, -0.5],
      'w':  [ 0.5,  0]
    }[handle];

    function onMove(e) {
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      // Express screen delta in the box's unrotated local frame
      var ldx =  dx * cos + dy * sin;
      var ldy = -dx * sin + dy * cos;

      var newW = origW, newH = origH;
      if (handle.indexOf('e') >= 0) newW = Math.max(10, origW + ldx);
      else if (handle.indexOf('w') >= 0) newW = Math.max(10, origW - ldx);
      if (handle.indexOf('s') >= 0) newH = Math.max(10, origH + ldy);
      else if (handle.indexOf('n') >= 0) newH = Math.max(10, origH - ldy);

      // Keep the OPPOSITE reference (corner or edge midpoint) visually
      // fixed. The opposite-ref position in world coords (before resize):
      //   P = origC + R · (oppX * origW, oppY * origH)
      // and after resize, since R is the same:
      //   P = newC + R · (oppX * newW, oppY * newH)
      // → newC = origC + R · (oppX * (origW - newW), oppY * (origH - newH))
      var lOffsetX = oppSign[0] * (origW - newW);
      var lOffsetY = oppSign[1] * (origH - newH);
      var newCx = origCx + (lOffsetX * cos - lOffsetY * sin);
      var newCy = origCy + (lOffsetX * sin + lOffsetY * cos);

      ann.x = newCx - newW / 2;
      ann.y = newCy - newH / 2;
      ann.w = newW;
      ann.h = newH;
      // For text annotations, sync font size to the box's height — that's
      // how the user resizes text in this app (no separate font-size
      // picker; just drag a handle). Then re-fit the box width to the
      // actual rendered text width so the box hugs the content.
      if (ann.type === 'text') {
        var ratio = newH / origH;
        var newFs = Math.max(6, Math.round((origFs * ratio) * 10) / 10);
        ann.fontSize = newFs;
        // Live-fit while the user is dragging
        renderAnnotations();
        var elT = document.querySelector('.annotation-item[data-ann-id="' + ann.id + '"] span, .annotation-item[data-ann-id="' + ann.id + '"] [contenteditable]');
        if (elT) fitTextAnnotationBoxToContent(ann, elT);
        return;
      }
      renderAnnotations();
    }
    function onUp() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      snapshot();
    }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  function startRotateAnnotation(id, downEvent) {
    var ann = getAnnotation(id);
    if (!ann) return;
    var origRot = ann.rotation || 0;
    // Find center of annotation in client coords
    var canvas = document.getElementById('canvasArea');
    var rect = canvas.getBoundingClientRect();
    // Center in canvas coords:
    var cx = ann.x + ann.w / 2;
    var cy = ann.y + ann.h / 2;
    // Convert to client:
    var clientCx = rect.left + cx2client(cx) - canvas.scrollLeft;
    var clientCy = rect.top + cx2client(cy) - canvas.scrollTop;
    var startAngle = Math.atan2(downEvent.clientY - clientCy, downEvent.clientX - clientCx);
    function onMove(e) {
      var ang = Math.atan2(e.clientY - clientCy, e.clientX - clientCx);
      var deg = origRot + (ang - startAngle) * 180 / Math.PI;
      // Snap to 15° when shift held
      if (e.shiftKey) deg = Math.round(deg / 15) * 15;
      ann.rotation = deg;
      renderAnnotations();
    }
    function onUp() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      snapshot();
    }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  function deselectAnnotation() {
    if (selectedAnnotationIds.length > 0) {
      selectedAnnotationIds = [];
      renderAnnotations();
    }
  }

  function armAnnotationTool(type) {
    pendingAnnotationType = type;
    var canvas = document.getElementById('canvasArea');
    if (canvas) canvas.classList.add('annotation-arming');
    // Floating hint banner
    var existingHint = document.getElementById('annotationHint');
    if (existingHint) existingHint.remove();
    var hint = document.createElement('div');
    hint.id = 'annotationHint';
    var isEndpoint = (type === 'arrow' || type === 'line');
    hint.textContent = isEndpoint ? t('ann.hint.drag') : t('ann.hint.click');
    hint.style.cssText =
      'position:absolute;top:60px;left:50%;transform:translateX(-50%);' +
      'background:var(--ink);color:white;padding:6px 14px;border-radius:18px;' +
      'font-size:12px;z-index:1500;pointer-events:none;box-shadow:0 2px 8px rgba(0,0,0,0.15);';
    document.body.appendChild(hint);
  }

  function cancelAnnotationTool() {
    pendingAnnotationType = null;
    var canvas = document.getElementById('canvasArea');
    if (canvas) canvas.classList.remove('annotation-arming');
    var hint = document.getElementById('annotationHint');
    if (hint) hint.remove();
  }


