  // ============================================================
  // ANNOTATIONS
  // ============================================================
  function makeDefaultAnnotation(type, x, y) {
    var base = {
      id: nextAnnotationId++,
      type: type,
      x: x,
      y: y,
      w: 80,
      h: 24,
      rotation: 0
    };
    if (type === 'text') {
      base.text = t('ann.text.default');
      base.fontSize = 12;
      base.fontWeight = 'normal';
      base.fontStyle = 'normal';
      base.color = '#2C2A26';
      base.w = 60;
      base.h = 22;
    } else if (type === 'brace') {
      // Vertical brace, opens to the right by default (the { form) — most
      // common usage is grouping items on the right side.
      base.w = 18;
      base.h = 120;
      base.direction = 'left';   // 'left' { · 'right' } · 'up' ⏞ · 'down' ⏟
      base.strokeWidth = 1.2;
      base.color = '#2C2A26';
    } else if (type === 'ellipse') {
      base.w = 80;
      base.h = 36;
      base.strokeWidth = 1.2;
      base.color = '#2C2A26';
      base.fill = 'none';   // 'none' or color string
    } else if (type === 'rectangle') {
      base.w = 80;
      base.h = 40;
      base.strokeWidth = 1.2;
      base.color = '#2C2A26';
      base.fill = 'none';
    } else if (type === 'arrow' || type === 'line') {
      // Endpoint model: x1,y1 → x2,y2. The (x, y, w, h) fields are kept
      // in sync (bounding box) for code that expects a rect, but the
      // canonical coords are the endpoints.
      base.x1 = x;
      base.y1 = y;
      base.x2 = x + 100;
      base.y2 = y;
      base.strokeWidth = 1.2;
      base.color = '#2C2A26';
      // pathStyle controls how endpoints are connected:
      //   'straight' — direct line
      //   'curved'   — quadratic curve, perpendicular bulge by `curvature`
      //   'stepped'  — orthogonal Z-shape with right angles
      base.pathStyle = 'straight';
      base.curvature = 0;
      if (type === 'arrow') {
        base.arrowEnd = true;
        base.arrowStart = false;
      } else {
        base.lineStyle = 'solid';  // dash pattern: solid | dashed | dotted | dashdot
      }
      // bbox just to satisfy generic code paths
      base.x = Math.min(base.x1, base.x2) - 4;
      base.y = Math.min(base.y1, base.y2) - 4;
      base.w = Math.abs(base.x2 - base.x1) + 8;
      base.h = Math.abs(base.y2 - base.y1) + 8;
      delete base.rotation;  // endpoints encode angle; no separate rotation
    }
    return base;
  }

  // Add a new annotation to the canvas at (canvasX, canvasY) in canvas-area
  // coordinates. The annotation is placed with its top-left at (x, y) minus
  // a small offset so it appears centered on the click point.
  function addAnnotation(type, canvasX, canvasY) {
    var ann = makeDefaultAnnotation(type, canvasX, canvasY);
    // Center on click point
    ann.x = canvasX - ann.w / 2;
    ann.y = canvasY - ann.h / 2;
    annotations.push(ann);
    selectedAnnotationIds = [ann.id];
    snapshot();
    render();
    // For text annotations, immediately enter edit mode so user can type
    if (type === 'text') {
      setTimeout(function() { startEditingAnnotation(ann.id); }, 30);
    }
  }

  function getAnnotation(id) {
    for (var i = 0; i < annotations.length; i++) {
      if (annotations[i].id === id) return annotations[i];
    }
    return null;
  }

  function deleteAnnotation(id) {
    annotations = annotations.filter(function(a) { return a.id !== id; });
    if (selectedAnnotationIds.indexOf(id) >= 0) selectedAnnotationIds = selectedAnnotationIds.filter(function(x){return x !== id;});
    if (editingAnnotationId === id) editingAnnotationId = null;
    snapshot();
    render();
  }

  // Delete every annotation in the current selection. Single snapshot
  // for the whole batch so undo restores all of them at once.
  function deleteSelectedAnnotations() {
    if (selectedAnnotationIds.length === 0) return;
    var ids = selectedAnnotationIds.slice();
    annotations = annotations.filter(function(a) { return ids.indexOf(a.id) < 0; });
    selectedAnnotationIds = [];
    editingAnnotationId = null;
    snapshot();
    render();
  }

  // Deep-clone an annotation into the shared clipboard. Replaces whatever
  // was there before (last-write-wins). Returns true on success.
  function copyAnnotationToClipboard(id) {
    var ann = getAnnotation(id);
    if (!ann) return false;
    annotationClipboard = { items: [JSON.parse(JSON.stringify(ann))] };
    lastClipboardKind = 'annotation';
    return true;
  }

  // Copy ALL selected annotations into the clipboard, preserving their
  // relative positions. On paste they're all offset by (+20, +20).
  function copySelectedAnnotationsToClipboard() {
    if (selectedAnnotationIds.length === 0) return false;
    var items = [];
    for (var i = 0; i < selectedAnnotationIds.length; i++) {
      var ann = getAnnotation(selectedAnnotationIds[i]);
      if (ann) items.push(JSON.parse(JSON.stringify(ann)));
    }
    if (items.length === 0) return false;
    annotationClipboard = { items: items };
    lastClipboardKind = 'annotation';
    return true;
  }

  // Paste the clipboard annotation as a new item, offset slightly so the
  // new copy is visible next to the original. Assigns a fresh id and
  // selects the new annotation.
  function pasteAnnotationFromClipboard() {
    if (!annotationClipboard) return false;
    // Backward compatibility: old clipboard stored a single annotation
    // directly. New format is { items: [...] }.
    var items;
    if (annotationClipboard.items) {
      items = annotationClipboard.items;
    } else {
      items = [annotationClipboard];
    }
    if (items.length === 0) return false;

    var newIds = [];
    for (var i = 0; i < items.length; i++) {
      var copy = JSON.parse(JSON.stringify(items[i]));
      copy.id = nextAnnotationId++;
      // Endpoint-model: shift x1/y1/x2/y2 too
      if (copy.type === 'arrow' || copy.type === 'line') {
        copy.x1 = (copy.x1 || 0) + 20;
        copy.y1 = (copy.y1 || 0) + 20;
        copy.x2 = (copy.x2 || 0) + 20;
        copy.y2 = (copy.y2 || 0) + 20;
      }
      copy.x = (copy.x || 0) + 20;
      copy.y = (copy.y || 0) + 20;
      annotations.push(copy);
      newIds.push(copy.id);
    }
    selectedAnnotationIds = newIds;
    selectedIds = [];
    editingAnnotationId = null;
    snapshot();
    render();
    return true;
  }

  // ----- Annotation z-order (controlled by array position; later = top) -----
  // direction: 'front' (end of array) | 'back' (start) | 'forward' (+1) | 'backward' (-1)
  function arrangeAnnotation(id, direction) {
    var idx = -1;
    for (var i = 0; i < annotations.length; i++) {
      if (annotations[i].id === id) { idx = i; break; }
    }
    if (idx < 0) return false;
    var ann = annotations[idx];
    if (direction === 'front') {
      if (idx === annotations.length - 1) return false;
      annotations.splice(idx, 1);
      annotations.push(ann);
    } else if (direction === 'back') {
      if (idx === 0) return false;
      annotations.splice(idx, 1);
      annotations.unshift(ann);
    } else if (direction === 'forward') {
      if (idx === annotations.length - 1) return false;
      annotations.splice(idx, 1);
      annotations.splice(idx + 1, 0, ann);
    } else if (direction === 'backward') {
      if (idx === 0) return false;
      annotations.splice(idx, 1);
      annotations.splice(idx - 1, 0, ann);
    } else {
      return false;
    }
    snapshot();
    render();
    return true;
  }

  function canArrangeAnnotation(id, direction) {
    var idx = -1;
    for (var i = 0; i < annotations.length; i++) {
      if (annotations[i].id === id) { idx = i; break; }
    }
    if (idx < 0) return false;
    if (direction === 'front' || direction === 'forward') return idx < annotations.length - 1;
    if (direction === 'back'  || direction === 'backward') return idx > 0;
    return false;
  }

  function startEditingAnnotation(id) {
    var ann = getAnnotation(id);
    if (!ann || ann.type !== 'text') return;
    editingAnnotationId = id;
    selectedAnnotationIds = [id];
    renderAnnotations();
    // Focus the contenteditable
    var el = document.querySelector('.annotation-item[data-ann-id="' + id + '"] [contenteditable]');
    if (el) {
      el.focus();
      // Select all text for easy replacement
      var range = document.createRange();
      range.selectNodeContents(el);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    }
  }

  function stopEditingAnnotation(commit) {
    if (editingAnnotationId === null) return;
    var ann = getAnnotation(editingAnnotationId);
    if (ann && commit !== false) {
      var el = document.querySelector('.annotation-item[data-ann-id="' + ann.id + '"] [contenteditable]');
      if (el) {
        // Sanitize: keep only inline formatting via the existing rich
        // sanitizer (which strips block-level tags, br, etc).
        ann.text = sanitizeRichHtml(el.innerHTML) || '';
        // Fit the box to the final content size (handles last-keystroke
        // measurement before we destroy the live element).
        fitTextAnnotationBoxToContent(ann, el);
      }
    }
    editingAnnotationId = null;
    snapshot();
    render();
  }

  // ============================================================
  // ANNOTATION RENDERING (DOM-based, overlay above the SVG)
  // ============================================================
  function renderAnnotations() {
    var layer = document.getElementById('annotationLayer');
    if (!layer) return;
    layer.innerHTML = '';
    for (var i = 0; i < annotations.length; i++) {
      var ann = annotations[i];
      var item = buildAnnotationDom(ann);
      layer.appendChild(item);
    }
    // Selection overlays — one per selected annotation.
    for (var s = 0; s < selectedAnnotationIds.length; s++) {
      var selAnn = getAnnotation(selectedAnnotationIds[s]);
      if (selAnn) {
        var ov = buildAnnotationSelectionDom(selAnn, selectedAnnotationIds.length > 1);
        layer.appendChild(ov);
      }
    }
    // Toolbar only when exactly one annotation is selected. Multi-select
    // hides the toolbar (style editing requires a single target).
    if (selectedAnnotationIds.length === 1) {
      var only = getAnnotation(selectedAnnotationIds[0]);
      if (only) {
        var tb = buildAnnotationToolbarDom(only);
        if (tb) layer.appendChild(tb);
      }
    }
    // Snap guidelines (transient overlay during drags)
    renderSnapGuides();
  }

  function renderSnapGuides() {
    var layer = document.getElementById('annotationLayer');
    if (!layer) return;
    if (!activeSnapGuides || activeSnapGuides.length === 0) return;
    for (var i = 0; i < activeSnapGuides.length; i++) {
      var g = activeSnapGuides[i];
      var el = document.createElement('div');
      el.className = 'annotation-snap-guide';
      if (g.axis === 'h') {
        // horizontal alignment line (constant y)
        el.style.left = g.start + 'px';
        el.style.top = g.y + 'px';
        el.style.width = (g.end - g.start) + 'px';
        el.style.height = '1px';
      } else {
        el.style.left = g.x + 'px';
        el.style.top = g.start + 'px';
        el.style.width = '1px';
        el.style.height = (g.end - g.start) + 'px';
      }
      layer.appendChild(el);
    }
  }

