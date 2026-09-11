  // ============================================================
  // EVENTS
  // ============================================================
  document.addEventListener('mousedown', function(e) {
    if (activePopup && !activePopup.contains(e.target)) closeActivePopup();
  });

  canvasWrap.addEventListener('click', function(e) {
    if (e.target === canvas || e.target === canvasWrap) clearSelection();
  });

  document.getElementById('btnAdd').addEventListener('click', function() {
    var btn = this;
    var rect = btn.getBoundingClientRect();
    showLeafPopup({
      clientX: rect.left,
      clientY: rect.bottom + 8,
      banner: t('popup.newLeaf'),
      buttonText: t('popup.add'),
      onCommit: function(label, word, above, below, refIndex, nominalType, triangle, scopeBearing) {
        if (refusedPastSpellOut()) return;
        addLeafNode(label, word, above, below, refIndex, nominalType, triangle, scopeBearing);
      }
    });
  });

  document.getElementById('btnMerge').addEventListener('click', function() {
    if (selectedIds.length !== 2) return;
    var a = nodes[selectedIds[0]];
    var b = nodes[selectedIds[1]];
    if (!a || !b) return;

    var rootA = getRoot(a.id);
    var rootB = getRoot(b.id);
    var isInternal = rootA && rootB && rootA.id === rootB.id;

    var rect = canvasWrap.getBoundingClientRect();
    var midX = ((a.x + b.x) / 2);
    var topY = Math.min(a.y, b.y) - 60;
    if (topY < 30) topY = 30;

    if (isInternal) {
      // Detect adjunction (head-to-head movement) ahead of time so the popup
      // can show a more specific banner and default label. The actual
      // dispatch happens inside doInternalMerge().
      var aNode = a, bNode = b;
      function nodeIsHead2(n) {
        if (!n) return false;
        if (typeof n.isHead === 'boolean') return n.isHead;
        return !!n.isLeaf;
      }
      var isAdjunction = nodeIsHead2(aNode) && nodeIsHead2(bNode) && !aNode.isTrace && !bNode.isTrace;

      // For phrasal: default the new top label to the current root's label.
      // For adjunction: default to the target's label (= the head being
      // adjoined to). With auto-detect, the target is whichever leaf isn't
      // the mover. Without an ancestor relation, we treat second-selected as
      // target; since adjunction is symmetric for popup-defaulting purposes,
      // we just use whichever is more informative (non-empty word).
      var targetRootNode = rootA;
      var defaultLabel;
      var bannerText;
      var internalCands = [];
      if (isAdjunction) {
        // Pick the target as the second selection (matches doInternalMerge's
        // sibling-resolution logic) — that's what becomes T_orig in [T [T] [V]]
        var adjunctionTargetNode = bNode;
        defaultLabel = adjunctionTargetNode.label || '';
        bannerText = t('popup.newAdjunction');
      } else {
        // Internal Merge projects exactly as External Merge does: moving a
        // phrase into the specifier of T' yields TP, not another T'. The label
        // was previously taken verbatim from the target, so the popup offered
        // the bar level back and the user had to correct it by hand every time.
        //
        // Mover and target are resolved by the SAME rule doInternalMerge uses:
        // of the two selections, the ancestor is the target and the descendant
        // is the mover. Reading them off rootA/rootB does not work — in an
        // internal merge both selections are in one tree, so those two are the
        // same node and the question would be put about a node and itself.
        var imMover = isAncestor(aNode.id, bNode.id) ? bNode : aNode;
        var imTarget = (imMover === aNode) ? bNode : aNode;
        var imCands = suggestMergeLabels(imMover, imTarget);
        defaultLabel = imCands.length ? imCands[0] : (targetRootNode.label || '');
        internalCands = imCands;
        bannerText = t('popup.newInternalMerge');
      }
      showInternalPopup({
        clientX: rect.left + cx2client(midX),
        clientY: rect.top + cx2client(topY),
        placeholder: 'TP',
        initialLabel: defaultLabel,
        candidates: internalCands,
        banner: bannerText,
        buttonText: t('popup.btn.merge'),
        onCommit: function(value) {
          doInternalMerge(value);
        }
      });
    } else {
      // External Merge — popup to ask for parent label, pre-filled with the
      // label X-bar predicts so the common case is just Enter.
      var mergeCands = suggestMergeLabels(rootA, rootB);
      showInternalPopup({
        clientX: rect.left + cx2client(midX),
        clientY: rect.top + cx2client(topY),
        placeholder: 'TP',
        initialLabel: mergeCands.length ? mergeCands[0] : '',
        candidates: mergeCands,
        banner: t('popup.newMerge'),
        buttonText: t('popup.btn.merge'),
        onCommit: function(value) {
          doMerge(value);
        }
      });
    }
  });

  document.getElementById('btnProject').addEventListener('click', function() {
    if (selectedIds.length !== 1) return;
    var child = nodes[selectedIds[0]];
    if (!child) return;

    var rect = canvasWrap.getBoundingClientRect();
    var midX = child.x;
    var topY = child.y - 60;
    if (topY < 30) topY = 30;

    var suggested = suggestProjectLabel(child.label || '');

    showInternalPopup({
      clientX: rect.left + cx2client(midX),
      clientY: rect.top + cx2client(topY),
      placeholder: "X'",
      initialLabel: suggested,
      banner: t('project.popup.banner'),
      buttonText: t('popup.btn.project'),
      onCommit: function(value) {
        doProject(value);
      }
    });
  });

  document.getElementById('btnUndo').addEventListener('click', undo);
  document.getElementById('btnRedo').addEventListener('click', redo);
  document.getElementById('btnPresent').addEventListener('click', function() {
    enterPresent();
  });
  document.getElementById('headToggle').addEventListener('click', toggleFirstSide);

  // ---- Annotation toolbar button + menu ----
  (function() {
    var btn = document.getElementById('btnAnnotation');
    var menu = document.getElementById('annotationMenu');
    if (!btn || !menu) return;

    function buildMenu() {
      menu.innerHTML = '';
      var items = [
        { type: 'text', glyph: 'T', label: t('ann.text') },
        { type: 'brace', glyph: '}', label: t('ann.brace') },
        { type: 'ellipse', glyph: '◯', label: t('ann.ellipse') },
        { type: 'rectangle', glyph: '▢', label: t('ann.rectangle') },
        { type: 'arrow', glyph: '→', label: t('ann.arrow') },
        { type: 'line', glyph: '╱', label: t('ann.line') }
      ];
      for (var i = 0; i < items.length; i++) {
        (function(it) {
          var row = document.createElement('div');
          row.className = 'annotation-menu-item';
          row.innerHTML = '<span class="glyph">' + it.glyph + '</span><span>' + it.label + '</span>';
          row.addEventListener('click', function(e) {
            e.stopPropagation();
            menu.style.display = 'none';
            armAnnotationTool(it.type);
          });
          menu.appendChild(row);
        })(items[i]);
      }
    }

    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      if (menu.style.display === 'block') {
        menu.style.display = 'none';
        return;
      }
      buildMenu();
      menu.style.display = 'block';
    });
    // close on outside click
    document.addEventListener('click', function() { menu.style.display = 'none'; });
  })();

  // Initialise annotation interaction once on load
  bindAnnotationInteraction();

  // ============================================================
  // Pane splitter — drag to resize the holding-area width
  // ============================================================
  (function initPaneSplitter() {
    var splitter = document.getElementById('paneSplitter');
    var stashPane = document.getElementById('stashPane');
    if (!splitter || !stashPane) return;

    var STORAGE_KEY = 'merge.syntaxtree.stashWidth.v1';
    var DEFAULT_WIDTH = 220;
    var MIN_WIDTH = 120;
    var MAX_WIDTH = 600;

    // Restore persisted width
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        var w = parseInt(saved, 10);
        if (!isNaN(w) && w >= MIN_WIDTH && w <= MAX_WIDTH) {
          stashPane.style.flexBasis = w + 'px';
          stashPane.style.width = w + 'px';
        }
      }
    } catch (e) {}

    function applyWidth(w) {
      w = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, w));
      stashPane.style.flexBasis = w + 'px';
      stashPane.style.width = w + 'px';
      try { localStorage.setItem(STORAGE_KEY, String(w)); } catch (e) {}
      // The canvas and stash both need to recompute layout after a resize
      // (stash word-wrapping, main tree centering, scroll content size).
      if (typeof render === 'function') render();
    }

    splitter.addEventListener('mousedown', function(downEvent) {
      downEvent.preventDefault();
      var startX = downEvent.clientX;
      var startWidth = stashPane.getBoundingClientRect().width;
      splitter.classList.add('dragging');
      document.body.classList.add('pane-resizing');

      function onMove(e) {
        var dx = e.clientX - startX;
        applyWidth(startWidth + dx);
        // The canvas area's left edge moved, so the overlays pinned to it
        // must follow.
        layoutAllOverlays();
      }
      function onUp() {
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
        splitter.classList.remove('dragging');
        document.body.classList.remove('pane-resizing');
      }
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    });

    splitter.addEventListener('dblclick', function() {
      applyWidth(DEFAULT_WIDTH);
    });
  })();

  // Deselect annotation when user clicks empty canvas (or clicks a node).
  // Also kick off marquee selection (rubber-band box) when the click is on
  // truly empty canvas — drag from there to box-select multiple
  // annotations.
  document.getElementById('canvasArea').addEventListener('mousedown', function(e) {
    // Skip if click landed on annotation parts or tree nodes
    if (e.target.closest('.annotation-item') ||
        e.target.closest('.annotation-handle') ||
        e.target.closest('.annotation-rotate-handle') ||
        e.target.closest('.annotation-endpoint-handle') ||
        e.target.closest('.annotation-curve-handle') ||
        e.target.closest('.annotation-toolbar') ||
        e.target.closest('.node-hit')) return;
    if (pendingAnnotationType) return;  // arming flow handles this
    // Only the left mouse button starts a marquee
    if (e.button !== 0) return;
    startMarqueeSelect(e);
  });

  // Right-click on empty canvas: just close any open node context menu and
  // let the browser's default menu appear normally. (Node right-clicks are
  // handled per-node and call preventDefault themselves.)
  document.getElementById('canvasArea').addEventListener('contextmenu', function(e) {
    if (e.target.closest('.node-hit')) return;   // node handler deals with it
    if (typeof closeActiveMenu === 'function') closeActiveMenu();
  });

  // Marquee (rubber-band) selection. Drags an axis-aligned rectangle from
  // mousedown to current pointer position; on mouseup, every annotation
  // whose bbox intersects the rectangle joins the selection (or replaces
  // it, if Shift isn't held). If the drag never moves far enough to
  // become a real marquee, treat the click as plain deselect.
  function startMarqueeSelect(downEvent) {
    var canvas = document.getElementById('canvasArea');
    var rect = canvas.getBoundingClientRect();
    var x0 = client2cx(downEvent.clientX - rect.left + canvas.scrollLeft);
    var y0 = client2cx(downEvent.clientY - rect.top + canvas.scrollTop);
    var shiftHeld = downEvent.shiftKey;
    var box = null;          // DOM element for the visible marquee
    var dragged = false;
    var originalSelection = selectedAnnotationIds.slice();

    function onMove(e) {
      var x1 = client2cx(e.clientX - rect.left + canvas.scrollLeft);
      var y1 = client2cx(e.clientY - rect.top + canvas.scrollTop);
      var dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
      if (!dragged && Math.max(dx, dy) < 4) return;  // not yet a drag
      if (!dragged) {
        dragged = true;
        // Create marquee element
        box = document.createElement('div');
        box.className = 'annotation-marquee';
        var layer = document.getElementById('annotationLayer');
        layer.appendChild(box);
      }
      var left = Math.min(x0, x1), top = Math.min(y0, y1);
      var w = Math.abs(x1 - x0), h = Math.abs(y1 - y0);
      box.style.left = left + 'px';
      box.style.top = top + 'px';
      box.style.width = w + 'px';
      box.style.height = h + 'px';
      // Live update selection — every annotation whose bbox intersects the box
      var hits = [];
      for (var i = 0; i < annotations.length; i++) {
        var ann = annotations[i];
        var ax = ann.x, ay = ann.y, aw = ann.w, ah = ann.h;
        if (ax + aw < left || ax > left + w) continue;
        if (ay + ah < top  || ay > top  + h) continue;
        hits.push(ann.id);
      }
      var newSel;
      if (shiftHeld) {
        // Union: keep the original + add the hits
        newSel = originalSelection.slice();
        for (var j = 0; j < hits.length; j++) {
          if (newSel.indexOf(hits[j]) < 0) newSel.push(hits[j]);
        }
      } else {
        newSel = hits;
      }
      if (!arraysEqual(newSel, selectedAnnotationIds)) {
        selectedAnnotationIds = newSel;
        selectedIds = [];
        // Re-render overlays only (selections); don't rebuild whole layer
        // because the marquee box itself lives in the layer.
        // Easiest is full render; the box was just appended so we'll
        // re-append after.
        render();
        // After render, the layer was rebuilt and box was removed.
        // Re-create it.
        var layer = document.getElementById('annotationLayer');
        if (!box.parentNode) {
          layer.appendChild(box);
        }
      }
    }
    function onUp() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      if (box && box.parentNode) box.parentNode.removeChild(box);
      if (!dragged) {
        // Plain click on empty canvas → deselect
        deselectAnnotation();
      }
    }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  function arraysEqual(a, b) {
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  // ----- File menu dropdown -----
  var activeMenu = null;
  function closeActiveMenu() {
    if (activeMenu) {
      activeMenu.remove();
      activeMenu = null;
    }
  }

  // THE ONLY POINTS THE STORED DEFAULT IS READ are the two places a blank tree
  // begins: this, and startup with nothing to restore. Reading it when a FILE
  // is opened would restyle a tree belonging to someone else, which is why the
  // colours live in the document in the first place.
  function seedNewDocumentColors() {
    docLabelColor = loadStoredColor(NEW_LABEL_COLOR_KEY);
    docWordColor = loadStoredColor(NEW_WORD_COLOR_KEY);
  }

  function newDocument() {
    seedNewDocumentColors();
    // No confirmation. Starting a new tree is frequent enough that a prompt
    // costs more than the occasional mistake, and the mistake is recoverable:
    // the clear goes through snapshot(), so undo brings the tree back.
    nextId = 1;
    nodes = {};
    movementMeta = {};
    // A NEW TREE HAS NOT PASSED SPELL-OUT. This was left out when the switch was
    // added, and leaving it out is not a cosmetic slip: past Spell-Out external
    // merge is refused, so a reader who had entered LF once could open a new
    // document and find they could not add a single node, with no way back
    // because the switch is one-way by design. The two lines above are the same
    // kind of state and were reset; this one was written into five other places
    // and not into the one that matters most.
    lfMode = false;
    annotations = [];
    selectedIds = [];
    selectedAnnotationIds = [];
    setDocName('');
    snapshot();
    render();
    scrollCanvasToTreeTop();
  }

