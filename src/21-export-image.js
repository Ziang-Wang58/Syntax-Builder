  // ============================================================
  // Export-annotations confirm dialog
  // ============================================================
  // Pop a small modal asking whether to include annotations in the
  // export. Callback receives:
  //   true  → include annotations
  //   false → tree only
  //   null  → cancel (don't export)
  // If the canvas has no annotations, the callback is invoked immediately
  // with `false` (no point asking).
  function askIncludeAnnotations(callback) {
    if (!annotations || annotations.length === 0) {
      callback(false);
      return;
    }

    // Build modal
    var overlay = document.createElement('div');
    overlay.style.cssText =
      'position:fixed;inset:0;background:rgba(0,0,0,0.35);z-index:5000;' +
      'display:flex;align-items:center;justify-content:center;';

    var dialog = document.createElement('div');
    dialog.style.cssText =
      'background:white;border-radius:8px;box-shadow:0 8px 32px rgba(0,0,0,0.18);' +
      'padding:20px 22px;min-width:340px;max-width:440px;' +
      'font-family:var(--sans);color:var(--ink);';

    var title = document.createElement('div');
    title.style.cssText = 'font-weight:600;font-size:14px;margin-bottom:8px;';
    title.textContent = t('export.annotations.title');
    dialog.appendChild(title);

    var msg = document.createElement('div');
    msg.style.cssText = 'font-size:13px;color:var(--ink-soft);margin-bottom:18px;line-height:1.5;';
    msg.textContent = t('export.annotations.msg');
    dialog.appendChild(msg);

    var btnRow = document.createElement('div');
    btnRow.style.cssText = 'display:flex;justify-content:flex-end;gap:8px;';

    function makeBtn(label, primary) {
      var b = document.createElement('button');
      b.textContent = label;
      b.style.cssText =
        'padding:6px 14px;font-size:13px;border-radius:5px;cursor:pointer;' +
        'font-family:inherit;border:0.5px solid var(--line-strong);' +
        (primary
          ? 'background:var(--accent);color:white;border-color:var(--accent);'
          : 'background:white;color:var(--ink);');
      return b;
    }

    var cancelBtn = makeBtn(t('export.annotations.cancel'), false);
    var excludeBtn = makeBtn(t('export.annotations.exclude'), false);
    var includeBtn = makeBtn(t('export.annotations.include'), true);

    function close(result) {
      document.body.removeChild(overlay);
      callback(result);
    }
    cancelBtn.addEventListener('click', function() { close(null); });
    excludeBtn.addEventListener('click', function() { close(false); });
    includeBtn.addEventListener('click', function() { close(true); });
    overlay.addEventListener('click', function(e) {
      if (e.target === overlay) close(null);
    });
    // Escape cancels
    function escHandler(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        document.removeEventListener('keydown', escHandler, true);
        close(null);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        document.removeEventListener('keydown', escHandler, true);
        close(true);  // default = include
      }
    }
    document.addEventListener('keydown', escHandler, true);

    btnRow.appendChild(cancelBtn);
    btnRow.appendChild(excludeBtn);
    btnRow.appendChild(includeBtn);
    dialog.appendChild(btnRow);
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);

    // Focus the primary action so Enter triggers it directly
    setTimeout(function() { includeBtn.focus(); }, 30);
  }


  // ============================================================
  // Annotation → SVG markup (for export)
  // ============================================================
  // Render one annotation as an SVG <g> element. Coordinates passed in
  // are the offset/shift to apply to the annotation's canvas coords so
  // they land in the right place in the export SVG.
  function renderAnnotationToSVG(ann, shiftX, shiftY) {
    // Effective top-left in export SVG coords
    var x = ann.x + shiftX;
    var y = ann.y + shiftY;
    var cx = x + ann.w / 2;
    var cy = y + ann.h / 2;
    var rot = ann.rotation || 0;

    // Outer group with rotation around the visual center
    var transform = '';
    if (Math.abs(rot) > 0.001) {
      transform = ' transform="rotate(' + rot.toFixed(3) + ' ' + cx.toFixed(3) + ' ' + cy.toFixed(3) + ')"';
    }

    var body = '';
    if (ann.type === 'text') {
      var fs = ann.fontSize || 12;
      var fw = ann.fontWeight === 'bold' ? 'bold' : 'normal';
      var fst = ann.fontStyle === 'italic' ? 'italic' : 'normal';
      var color = ann.color || '#2C2A26';
      // Escape & strip — same approach as tree label text. We use plain
      // text (no inline runs for italic/bold of substrings yet).
      var text = ann.text || '';
      // Strip HTML tags but keep the visual text (basic plain-text fallback;
      // since the toolbar only sets weight/style/color globally per
      // annotation, full rich-text within isn't needed yet).
      var plain = text.replace(/<[^>]*>/g, '');
      // SVG text: position the baseline. We use dominant-baseline so
      // multi-line behaviour is sane, and anchor in the center.
      body =
        '<text x="' + cx.toFixed(3) + '" y="' + cy.toFixed(3) + '" ' +
        'text-anchor="middle" dominant-baseline="central" ' +
        'font-family="\'Iowan Old Style\', \'Constantia\', \'Cambria\', \'Georgia\', serif" ' +
        'font-size="' + fs + '" ' +
        'font-weight="' + fw + '" ' +
        'font-style="' + fst + '" ' +
        'fill="' + color + '">' +
        escapeXml(plain) +
        '</text>';
    } else if (ann.type === 'brace') {
      var braceSvg = svgBraceMarkup(ann.w, ann.h, ann.color || '#2C2A26',
                                     ann.strokeWidth || 1.2,
                                     ann.direction || 'left');
      // svgBraceMarkup returns a <svg>…<path/></svg>; we extract the
      // <path> and re-emit it in our coords. Easier: wrap the whole
      // returned svg in a <g> that translates to (x, y).
      // Strip the outer <svg> tags so we can place the path directly.
      var pathMatch = braceSvg.match(/<path[^>]*\/>/);
      if (pathMatch) {
        body = '<g transform="translate(' + x.toFixed(3) + ' ' + y.toFixed(3) + ')">' +
                 pathMatch[0] +
               '</g>';
      }
    } else if (ann.type === 'ellipse') {
      var ecx = x + ann.w / 2;
      var ecy = y + ann.h / 2;
      var esw = ann.strokeWidth || 1.2;
      var rx = (ann.w - esw) / 2;
      var ry = (ann.h - esw) / 2;
      body =
        '<ellipse cx="' + ecx.toFixed(3) + '" cy="' + ecy.toFixed(3) + '" ' +
        'rx="' + rx.toFixed(3) + '" ry="' + ry.toFixed(3) + '" ' +
        'stroke="' + (ann.color || '#2C2A26') + '" ' +
        'stroke-width="' + esw + '" ' +
        'fill="' + (ann.fill || 'none') + '"/>';
    } else if (ann.type === 'rectangle') {
      var rsw = ann.strokeWidth || 1.2;
      body =
        '<rect x="' + (x + rsw/2).toFixed(3) + '" y="' + (y + rsw/2).toFixed(3) + '" ' +
        'width="' + (ann.w - rsw).toFixed(3) + '" height="' + (ann.h - rsw).toFixed(3) + '" ' +
        'stroke="' + (ann.color || '#2C2A26') + '" ' +
        'stroke-width="' + rsw + '" ' +
        'fill="' + (ann.fill || 'none') + '"/>';
    } else if (ann.type === 'arrow' || ann.type === 'line') {
      // Endpoint type — use the absolute endpoint coords + shift.
      // No rotation (transform was an empty string anyway since rotation
      // isn't a field for endpoint types).
      var ax1 = ann.x1 + shiftX, ay1 = ann.y1 + shiftY;
      var ax2 = ann.x2 + shiftX, ay2 = ann.y2 + shiftY;
      var asw = ann.strokeWidth || 1.2;
      var acolor = ann.color || '#2C2A26';
      if (ann.type === 'arrow') {
        // Compute path + arrowhead tangents the same way as svgArrowMarkup.
        var dxA = ax2 - ax1, dyA = ay2 - ay1;
        var lenA = Math.sqrt(dxA*dxA + dyA*dyA) || 1;
        var midXA = (ax1 + ax2) / 2, midYA = (ay1 + ay2) / 2;
        var perpXA = -dyA / lenA, perpYA = dxA / lenA;
        var headLenA = Math.max(8, asw * 5);
        var headWidA = Math.max(6, asw * 4);
        var pathD, t1X, t1Y, t2X, t2Y;
        var pStyle = ann.pathStyle || 'straight';
        if (pStyle === 'curved' && Math.abs(ann.curvature || 0) > 0.1) {
          var cpXA = midXA + perpXA * ann.curvature;
          var cpYA = midYA + perpYA * ann.curvature;
          pathD = 'M ' + ax1 + ' ' + ay1 + ' Q ' + cpXA + ' ' + cpYA + ' ' + ax2 + ' ' + ay2;
          var t1dx = cpXA - ax1, t1dy = cpYA - ay1;
          var t1L = Math.sqrt(t1dx*t1dx + t1dy*t1dy) || 1;
          t1X = t1dx / t1L; t1Y = t1dy / t1L;
          var t2dx = cpXA - ax2, t2dy = cpYA - ay2;
          var t2L = Math.sqrt(t2dx*t2dx + t2dy*t2dy) || 1;
          t2X = t2dx / t2L; t2Y = t2dy / t2L;
        } else if (pStyle === 'stepped') {
          // L-shape: one right angle. Direction from `stepDirection`
          // (or auto = major axis).
          var stepDirExp = decideStepDirection(ann.stepDirection || 'auto', dxA, dyA);
          if (stepDirExp === 'h') {
            pathD = 'M ' + ax1 + ' ' + ay1 + ' L ' + ax2 + ' ' + ay1 +
                    ' L ' + ax2 + ' ' + ay2;
            t1X = (ax2 >= ax1) ? 1 : -1; t1Y = 0;
            t2X = 0; t2Y = (ay1 >= ay2) ? 1 : -1;
          } else {
            pathD = 'M ' + ax1 + ' ' + ay1 + ' L ' + ax1 + ' ' + ay2 +
                    ' L ' + ax2 + ' ' + ay2;
            t1X = 0; t1Y = (ay2 >= ay1) ? 1 : -1;
            t2X = (ax1 >= ax2) ? 1 : -1; t2Y = 0;
          }
        } else {
          pathD = 'M ' + ax1 + ' ' + ay1 + ' L ' + ax2 + ' ' + ay2;
          t1X = dxA / lenA; t1Y = dyA / lenA;
          t2X = -dxA / lenA; t2Y = -dyA / lenA;
        }
        function head(px, py, tanX, tanY) {
          var bx = px + tanX * headLenA, by = py + tanY * headLenA;
          var ppX = -tanY, ppY = tanX;
          var p1x = bx + ppX * headWidA / 2, p1y = by + ppY * headWidA / 2;
          var p2x = bx - ppX * headWidA / 2, p2y = by - ppY * headWidA / 2;
          return '<path d="M ' + px + ' ' + py + ' L ' + p1x + ' ' + p1y +
                 ' L ' + p2x + ' ' + p2y + ' Z" fill="' + acolor + '" stroke="none"/>';
        }
        body = '<path d="' + pathD + '" stroke="' + acolor +
               '" stroke-width="' + asw + '" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
        if (ann.arrowEnd)   body += head(ax2, ay2, t2X, t2Y);
        if (ann.arrowStart) body += head(ax1, ay1, t1X, t1Y);
      } else {
        // Line: same path shape options (straight / curved / stepped) plus
        // the dash pattern from lineStyle.
        var dashAttr = '';
        var lst = ann.lineStyle || 'solid';
        if (lst === 'dashed')  dashAttr = ' stroke-dasharray="' + (asw * 4) + ' ' + (asw * 3) + '"';
        else if (lst === 'dotted')  dashAttr = ' stroke-dasharray="' + asw + ' ' + (asw * 2) + '"';
        else if (lst === 'dashdot') dashAttr = ' stroke-dasharray="' + (asw * 4) + ' ' + (asw * 2) + ' ' + asw + ' ' + (asw * 2) + '"';
        var dL;
        var pStyleL = ann.pathStyle || 'straight';
        if (pStyleL === 'curved' && Math.abs(ann.curvature || 0) > 0.1) {
          var dxL = ax2 - ax1, dyL = ay2 - ay1;
          var lenL = Math.sqrt(dxL*dxL + dyL*dyL) || 1;
          var mxL = (ax1 + ax2) / 2, myL = (ay1 + ay2) / 2;
          var pxL = -dyL / lenL, pyL = dxL / lenL;
          var cpx = mxL + pxL * ann.curvature, cpy = myL + pyL * ann.curvature;
          dL = 'M ' + ax1 + ' ' + ay1 + ' Q ' + cpx + ' ' + cpy + ' ' + ax2 + ' ' + ay2;
        } else if (pStyleL === 'stepped') {
          var stepDirL = decideStepDirection(ann.stepDirection || 'auto', ax2 - ax1, ay2 - ay1);
          if (stepDirL === 'h') {
            dL = 'M ' + ax1 + ' ' + ay1 + ' L ' + ax2 + ' ' + ay1 +
                 ' L ' + ax2 + ' ' + ay2;
          } else {
            dL = 'M ' + ax1 + ' ' + ay1 + ' L ' + ax1 + ' ' + ay2 +
                 ' L ' + ax2 + ' ' + ay2;
          }
        } else {
          dL = 'M ' + ax1 + ' ' + ay1 + ' L ' + ax2 + ' ' + ay2;
        }
        body = '<path d="' + dL + '" stroke="' + acolor + '" stroke-width="' + asw +
               '"' + dashAttr + ' fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
      }
      // Endpoint types render in world coords (no per-annotation transform)
      return '<g class="annotation">' + body + '</g>';
    }

    return '<g class="annotation"' + transform + '>' + body + '</g>';
  }

  function escapeXml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }


  // The tree is laid out from (PADDING, PADDING) and the SVG width/height match the tree.
  // If `includeAnnotations` is true, annotations are added to the SVG too,
  // positioned relative to the tree (same relative offset as on screen).
  function buildExportSVG(scaleFactor, includeAnnotations) {
    var rootId = findMainTreeId();
    if (rootId === null) return null;

    // Save current node positions so we can restore them, since layoutSubtree mutates them
    var saved = {};
    var allKeys = Object.keys(nodes);
    for (var i = 0; i < allKeys.length; i++) {
      var n = nodes[allKeys[i]];
      saved[n.id] = { x: n.x, y: n.y };
    }

    // Capture the on-screen tree bounds BEFORE we mutate node positions.
    // Used to compute annotation shift (annotation canvas coords ↔ export coords).
    var screenBounds = lastMainTreeViewBounds;

    try {
      // Lay out the tree starting at origin
      layoutSubtree(rootId);
      var bounds = computeBounds(rootId);
      // Shift so tree's top-left becomes (PADDING, PADDING)
      var dx = EXPORT_PADDING - bounds.minX;
      var dy = EXPORT_PADDING - bounds.minY;
      applyOffset(rootId, dx, dy);

      var newBounds = computeBounds(rootId);
      var width = newBounds.maxX + EXPORT_PADDING;
      var height = newBounds.maxY + EXPORT_PADDING;

      var inner = renderSubtreeSVG(rootId, true);
      // Movement arrows, in export coords (node positions are already shifted
      // to EXPORT_PADDING origin here). forExport=true suppresses the drag
      // handles. renderMovementArrows sets lastArrowBounds in these coords.
      var arrowsInner = renderMovementArrows(true, rootId);
      var arrowExportBounds = arrowsInner ? lastArrowBounds : null;
      inner += arrowsInner;

      // ---- Annotations ----
      // The annotation's canvas coord (ann.x) was placed when tree's
      // visual top-left was at screenBounds.minX/minY. In the export,
      // the tree's top-left is at EXPORT_PADDING. So:
      //   shift = EXPORT_PADDING - screenBounds.minX (or minY)
      var annInner = '';
      var extraBounds = null;
      if (includeAnnotations && annotations.length > 0 && screenBounds) {
        var shiftX = EXPORT_PADDING - screenBounds.minX;
        var shiftY = EXPORT_PADDING - screenBounds.minY;
        var minAx = Infinity, minAy = Infinity, maxAx = -Infinity, maxAy = -Infinity;
        for (var a = 0; a < annotations.length; a++) {
          var ann = annotations[a];
          var ax = ann.x + shiftX, ay = ann.y + shiftY;
          // Compute the AABB of the (possibly rotated) annotation
          var corners = [
            { x: ax,           y: ay },
            { x: ax + ann.w,   y: ay },
            { x: ax + ann.w,   y: ay + ann.h },
            { x: ax,           y: ay + ann.h }
          ];
          if (ann.rotation) {
            var rad = ann.rotation * Math.PI / 180;
            var ccos = Math.cos(rad), csin = Math.sin(rad);
            var ccx = ax + ann.w / 2, ccy = ay + ann.h / 2;
            for (var ci = 0; ci < 4; ci++) {
              var px = corners[ci].x - ccx;
              var py = corners[ci].y - ccy;
              corners[ci].x = ccx + px * ccos - py * csin;
              corners[ci].y = ccy + px * csin + py * ccos;
            }
          }
          for (var cj = 0; cj < 4; cj++) {
            if (corners[cj].x < minAx) minAx = corners[cj].x;
            if (corners[cj].y < minAy) minAy = corners[cj].y;
            if (corners[cj].x > maxAx) maxAx = corners[cj].x;
            if (corners[cj].y > maxAy) maxAy = corners[cj].y;
          }
          annInner += renderAnnotationToSVG(ann, shiftX, shiftY);
        }
        extraBounds = { minX: minAx, minY: minAy, maxX: maxAx, maxY: maxAy };
      }

      // Fold the movement-arrow extent into the bounds used to grow/shift the
      // export canvas, so arcs that bow below or beside the tree aren't clipped.
      if (arrowExportBounds) {
        if (!extraBounds) {
          extraBounds = {
            minX: arrowExportBounds.minX, minY: arrowExportBounds.minY,
            maxX: arrowExportBounds.maxX, maxY: arrowExportBounds.maxY
          };
        } else {
          extraBounds.minX = Math.min(extraBounds.minX, arrowExportBounds.minX);
          extraBounds.minY = Math.min(extraBounds.minY, arrowExportBounds.minY);
          extraBounds.maxX = Math.max(extraBounds.maxX, arrowExportBounds.maxX);
          extraBounds.maxY = Math.max(extraBounds.maxY, arrowExportBounds.maxY);
        }
      }

      // If annotations stick out of the tree's bbox (above / left / below /
      // right), grow the canvas and possibly shift everything right/down so
      // nothing is clipped.
      var globalShiftX = 0, globalShiftY = 0;
      if (extraBounds) {
        if (extraBounds.minX < EXPORT_PADDING) globalShiftX = EXPORT_PADDING - extraBounds.minX;
        if (extraBounds.minY < EXPORT_PADDING) globalShiftY = EXPORT_PADDING - extraBounds.minY;
        width += globalShiftX;
        height += globalShiftY;
        if (extraBounds.maxX + globalShiftX + EXPORT_PADDING > width) {
          width = extraBounds.maxX + globalShiftX + EXPORT_PADDING;
        }
        if (extraBounds.maxY + globalShiftY + EXPORT_PADDING > height) {
          height = extraBounds.maxY + globalShiftY + EXPORT_PADDING;
        }
      }

      var outerGroup = '';
      if (globalShiftX || globalShiftY) {
        outerGroup = '<g transform="translate(' + globalShiftX + ' ' + globalShiftY + ')">' +
                       inner + annInner +
                     '</g>';
      } else {
        outerGroup = inner + annInner;
      }

      var sf = scaleFactor || 1;
      var svgStr = '<?xml version="1.0" encoding="UTF-8"?>' +
        '<svg xmlns="http://www.w3.org/2000/svg" ' +
        'width="' + (width * sf) + '" height="' + (height * sf) + '" ' +
        'viewBox="0 0 ' + width + ' ' + height + '">' +
        outerGroup +
        '</svg>';

      return { svg: svgStr, width: width, height: height };
    } finally {
      // Always restore positions, even if something throws
      for (var k = 0; k < allKeys.length; k++) {
        var nn = nodes[allKeys[k]];
        if (saved[nn.id]) {
          nn.x = saved[nn.id].x;
          nn.y = saved[nn.id].y;
        }
      }
    }
  }

  // Save a blob to disk. Prefers File System Access API (Chrome/Edge) which lets
  // the user pick path and filename via a native dialog. Falls back to a prompt +
  // <a download> for other browsers, or for file:// origins where the API is blocked.
  // opts: { suggestedName, mimeType, extension, description }
  // ============================================================
  // WHERE THE SAVE DIALOG OPENS
  // ============================================================
  // The picker takes an id and the browser is supposed to keep a remembered
  // directory per id. It does not survive on a page opened from a file, which
  // is how this program is normally run: the dialog came back to the default
  // folder every time. So the program remembers instead.
  //
  // What is remembered is the HANDLE of the file last saved for that kind, not
  // a path — a page is never told a path. Passing it as startIn opens the
  // dialog in the folder that file is in.
  //
  // Handles are not JSON, so localStorage cannot hold them; IndexedDB can,
  // because it stores structured clones. Everything else in this program is
  // kept in localStorage, and this is the one thing that could not be.
  //
  // THE HANDLES ARE READ AT STARTUP AND HELD IN MEMORY. Reading IndexedDB is
  // asynchronous, and showSaveFilePicker requires a live user gesture: awaiting
  // anything between the click and the call spends the gesture and the picker
  // is refused. So the click path stays synchronous and consults the cache.
  var SAVE_LOC_DB = 'merge.saveLocations';
  var SAVE_LOC_STORE = 'handles';
  var rememberedSaveHandles = {};

  function withSaveLocStore(mode, fn) {
    return new Promise(function(resolve, reject) {
      var req;
      try { req = indexedDB.open(SAVE_LOC_DB, 1); }
      catch (e) { reject(e); return; }
      req.onupgradeneeded = function() {
        if (!req.result.objectStoreNames.contains(SAVE_LOC_STORE)) {
          req.result.createObjectStore(SAVE_LOC_STORE);
        }
      };
      req.onsuccess = function() {
        var db = req.result, out;
        try {
          var tx = db.transaction(SAVE_LOC_STORE, mode);
          out = fn(tx.objectStore(SAVE_LOC_STORE));
          tx.oncomplete = function() { db.close(); resolve(out && out.result); };
          tx.onerror = function() { db.close(); reject(tx.error); };
        } catch (e) { db.close(); reject(e); }
      };
      req.onerror = function() { reject(req.error); };
    });
  }

  function loadRememberedSaveLocations() {
    if (typeof indexedDB === 'undefined' || !indexedDB) return;
    withSaveLocStore('readonly', function(st) { return st.getAllKeys ? st.getAllKeys() : null; })
      .then(function(keys) {
        if (!keys || !keys.length) return;
        keys.forEach(function(k) {
          withSaveLocStore('readonly', function(st) { return st.get(k); })
            .then(function(h) { if (h) rememberedSaveHandles[k] = h; })
            .catch(function() {});
        });
      })
      .catch(function() { /* no memory yet, or none possible here */ });
  }

  function rememberSaveLocation(kind, handle) {
    if (!kind || !handle) return;
    rememberedSaveHandles[kind] = handle;
    if (typeof indexedDB === 'undefined' || !indexedDB) return;
    withSaveLocStore('readwrite', function(st) { return st.put(handle, kind); })
      .catch(function() { /* the in-memory copy still helps this session */ });
  }

  function forgetSaveLocation(kind) {
    if (!kind) return;
    delete rememberedSaveHandles[kind];
    if (typeof indexedDB === 'undefined' || !indexedDB) return;
    withSaveLocStore('readwrite', function(st) { return st.delete(kind); }).catch(function() {});
  }

  function saveBlob(blob, opts) {
    opts = opts || {};
    var suggestedName = opts.suggestedName || 'tree';
    var ext = opts.extension || '';
    var fullName = ext ? (suggestedName + '.' + ext) : suggestedName;

    // Try the File System Access API first. Chromium has it; Firefox and Safari
    // have refused it, and it is absent on every mobile browser, so the download
    // fallback below is the path for those and is not going away.
    //
    // It needs a top-level document and a user gesture, and the spec rejects an
    // opaque origin outright. A page opened from file:// is the way this program
    // is normally run, and the picker does open there in Chromium — confirmed by
    // trying it, since it cannot be tried without a browser.
    var canUsePicker = (typeof window.showSaveFilePicker === 'function');
    if (canUsePicker) {
      // THE DIALOG OPENS WHERE IT LAST DID, per kind of file.
      //
      // A page cannot read or set a path — it never learns where the reader
      // put anything — but the picker takes an id, and the browser keeps one
      // remembered directory per id. So the memory lives where the knowledge
      // does, and no path is stored by us at all.
      //
      // The ids are per KIND rather than one for everything: trees are kept
      // together somewhere, images are for handing to someone else, and a
      // settings file is exported once in a while. Sharing one id would let a
      // single image export move the folder that the trees open in.
      var pickerOpts = {
        suggestedName: fullName,
        types: [{
          description: opts.description || 'File',
          accept: {}
        }]
      };
      // id is kept as well: it costs nothing and does work when the page is
      // served over http, where startIn is the belt and id the braces.
      if (opts.rememberAs) {
        pickerOpts.id = opts.rememberAs;
        var known = rememberedSaveHandles[opts.rememberAs];
        if (known) pickerOpts.startIn = known;
      }
      pickerOpts.types[0].accept[opts.mimeType || 'application/octet-stream'] = ext ? ['.' + ext] : [];

      try {
        window.showSaveFilePicker(pickerOpts).then(function(handle) {
          if (handle && handle.name && opts.onSaved) opts.onSaved(handle.name);
          if (opts.rememberAs) rememberSaveLocation(opts.rememberAs, handle);
          return handle.createWritable().then(function(writable) {
            return writable.write(blob).then(function() {
              return writable.close();
            });
          });
        }).catch(function(err) {
          // User cancelled — silently ignore.
          if (err && err.name === 'AbortError') return;
          // A remembered file can be moved or deleted, and then startIn is the
          // thing that broke. Drop it so the next save starts clean rather than
          // failing the same way for ever.
          if (opts.rememberAs && pickerOpts.startIn) forgetSaveLocation(opts.rememberAs);
          // Other errors fall back to prompt + download.
          console.warn('showSaveFilePicker failed, falling back to prompt:', err);
          legacyPromptDownload(blob, fullName, opts.onSaved);
        });
        return;
      } catch (e) {
        console.warn('showSaveFilePicker threw:', e);
        // fall through to legacy
      }
    }

    legacyPromptDownload(blob, fullName, opts.onSaved);
  }

  // Fallback when File System Access API isn't available: ask the user to
  // confirm/edit the filename, then trigger a normal browser download.
  // Saves to the browser's default download location.
  function legacyPromptDownload(blob, defaultName, onSaved) {
    // Asynchronous now that the name is asked for in a bubble rather than a
    // native prompt. Everything downstream was already callback-driven, so the
    // change stops here. The download is still triggered from inside a click
    // handler, which is what browsers require of a programmatic download.
    promptForFilename(defaultName, function(name) {
      if (onSaved) onSaved(name);
      legacyDownload(blob, name);
    });
  }

  function legacyDownload(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
  }

  // Old name kept for compatibility if anything else used it
  function downloadBlob(blob, filename) {
    legacyDownload(blob, filename);
  }

  // Pick a filename based on the top-level node's label, or 'tree' if none
  function pickExportFilename() {
    var keys = Object.keys(nodes);
    var label = '';
    for (var j = 0; j < keys.length; j++) {
      var nn = nodes[keys[j]];
      if (nn.parentId === null && !nn.isLeaf && !nn.isStashRoot && nn.label) {
        label = richToPlain(nn.label);
        break;
      }
    }
    return (label || 'tree').replace(/[^A-Za-z0-9_\-]/g, '_').slice(0, 32);
  }

  function exportSVG() {
    askIncludeAnnotations(function(includeAnn) {
      if (includeAnn === null) return;  // user cancelled
      var built = buildExportSVG(1, includeAnn);
      if (!built) {
        showNotice(t('alert.emptyExport'));
        return;
      }
      var blob = new Blob([built.svg], { type: 'image/svg+xml;charset=utf-8' });
      saveBlob(blob, {
        suggestedName: pickExportFilename(),
        mimeType: 'image/svg+xml',
        extension: 'svg',
        description: 'SVG image',
        rememberAs: 'sbImage'
      });
    });
  }

  // Render the export SVG to a Canvas at given scale, then export PNG/JPEG.
  // PNG uses transparent background. JPEG fills white background (JPEG can't be transparent).
  function exportRaster(format /* 'png' | 'jpeg' */) {
    askIncludeAnnotations(function(includeAnn) {
      if (includeAnn === null) return;
      var scaleFactor = 2;  // 2x for crisp output on retina / when scaled up in documents
      var built = buildExportSVG(1, includeAnn);
      if (!built) {
        showNotice(t('alert.emptyExport'));
        return;
      }
      var img = new Image();
      var svgBlob = new Blob([built.svg], { type: 'image/svg+xml;charset=utf-8' });
      var url = URL.createObjectURL(svgBlob);

      img.onload = function() {
        try {
          var canvas2 = document.createElement('canvas');
          canvas2.width = built.width * scaleFactor;
          canvas2.height = built.height * scaleFactor;
          var ctx = canvas2.getContext('2d');
          if (format === 'jpeg') {
            // JPEG can't be transparent, so paint white background first
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas2.width, canvas2.height);
          }
          ctx.drawImage(img, 0, 0, canvas2.width, canvas2.height);
          var mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
          var ext = format === 'jpeg' ? 'jpg' : 'png';
          var quality = format === 'jpeg' ? 0.95 : undefined;
          canvas2.toBlob(function(blob) {
            if (!blob) {
              showNotice(t('alert.imgFail'));
              return;
            }
            saveBlob(blob, {
              suggestedName: pickExportFilename(),
              mimeType: mime,
              extension: ext,
              description: format === 'jpeg' ? 'JPEG image' : 'PNG image',
              rememberAs: 'sbImage'
            });
          }, mime, quality);
        } finally {
          URL.revokeObjectURL(url);
        }
      };
      img.onerror = function() {
        URL.revokeObjectURL(url);
        showNotice(t('alert.svgLoadFail'));
      };
      img.src = url;
    });
  }

  function exportPNG() { exportRaster('png'); }
  function exportJPEG() { exportRaster('jpeg'); }

  // ============================================================
  // PDF EXPORT — vector PDF via jsPDF + svg2pdf.js
  // ============================================================
  // Libraries are loaded lazily on first export. Once loaded they're
  // cached on `window`. We use the unpkg CDN which is fast and CORS-
  // friendly. If load fails (offline / file:// blocked), we tell the
  // user to use SVG export instead.
  var _pdfLibsPromise = null;
  function loadPdfLibs() {
    if (_pdfLibsPromise) return _pdfLibsPromise;
    _pdfLibsPromise = new Promise(function(resolve, reject) {
      function loadScript(src) {
        return new Promise(function(res, rej) {
          var s = document.createElement('script');
          s.src = src;
          s.onload = function() { res(); };
          s.onerror = function() { rej(new Error('Failed to load ' + src)); };
          document.head.appendChild(s);
        });
      }
      // jsPDF first, then svg2pdf (depends on jsPDF)
      loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')
        .then(function() {
          return loadScript('https://cdn.jsdelivr.net/npm/svg2pdf.js@2.2.3/dist/svg2pdf.umd.min.js');
        })
        .then(function() {
          // Resolve the exported globals (different builds expose them
          // under slightly different names)
          var jsPDFCtor = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;
          var svg2pdfFn = window.svg2pdf || (window.svg2pdfjs && window.svg2pdfjs.svg2pdf);
          if (!jsPDFCtor || !svg2pdfFn) {
            reject(new Error('PDF library missing expected globals'));
            return;
          }
          resolve({ jsPDF: jsPDFCtor, svg2pdf: svg2pdfFn });
        })
        .catch(function(err) { reject(err); });
    });
    return _pdfLibsPromise;
  }

