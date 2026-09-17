  // Build version marker — open console to verify you have the latest
  console.log('[Syntax Builder] build v285 (2026-09-17) — THE CASE FILTER JUDGES A CHAIN, AND THREE FALSE REPORTS GO WITH IT. The author took the filter to trees drawn earlier and it fired on which in Spec-CP, on Who in Spec-CP, on the subject of a question whose T had raised to C, on the object of a VP shell, and on a DP drawn by itself. Each was a case of judging a position where the theory judges something else. A moved nominal has one Case for the whole chain -- a wh-phrase is assigned it where it began, a passive subject where it landed -- so every position is asked, the nominal itself first, one that gets Case is enough, a trace is asked without adjacency since it has no leaf to be adjacent to, and a chain with none reports on the nominal with the base position as its reason, since that is where it is an argument. Nominative is Spec-head agreement, the reading of the course the program had already taken, so it is now asked of the position and never of the governor: a T that raised to C leaves a trace that governs nothing, and its subject still has its Nominative, finiteness read through the chain. A complex head built by head movement carries the words of the heads inside it: an empty little v with the verb raised into it is not an empty head and governs the object in Spec-VP, and the government engine reads it so now, for binding as for Case. A nominal that is a whole tree is a fragment with no clause above it and is not judged. AND ONE CONSEQUENCE CAUGHT BY THE BASELINE: with the complex C now governing the subject of a question, that subject has a governing category and Condition B was asked of Who does he like t, and it found the operator in Spec-CP as the binder. Binding is A-binding; an operator in an A-bar position binds nothing for Conditions A, B or C, and the binder search now skips one, read off the position the way the improper-movement check reads it. The same tree with himself in place of he now reports Condition A, where before the operator satisfied it. Ninety-two baseline trees unchanged after that. Fourteen regression checks, four corpus trees of the author, six wiring assertions, ten fault injections, ten reds; checked in a real browser on the five trees.');
  // The rest of the change log — 232 builds, back to the first — lives in
  // CHANGELOG.md in the repository. It was moved out at v264: 294 KB of it, a
  // fifth of this file, and it is prose about the past rather than anything the
  // program runs.
  //
  // IT IS NOT OPTIONAL READING. This project is built across many sessions with
  // an assistant that starts each one knowing nothing, and that log is how the
  // reasoning survives between them: which alternative was rejected and why,
  // which bug survived four builds and what finally caught it, which gate was
  // written against the arithmetic instead of the property. Anyone picking this
  // up — human or otherwise — should read it before changing anything.

  // ============================================================
  // STATE
  // ============================================================
  var nextId = 1;
  var nodes = {};
  // ============================================================
  // VIEW TRANSFORM — zoom + pan.
  //
  // Node coordinates stay in unscaled "canvas space" everywhere; only the
  // presentation is scaled. Both SVG layers carry an unscaled viewBox and a
  // scaled width/height, so the browser does the scaling natively; the HTML
  // annotation layer gets a CSS transform instead. #canvasContent is sized to
  // the scaled extent so the existing scrollbars keep working as pan.
  //
  // Anything converting between canvas space and screen space MUST go through
  // the two helpers below — that is exactly the assumption (1:1) that made
  // zoom a refactor rather than a patch.
  // ============================================================
  var VIEW_ZOOM_KEY = 'merge.syntaxtree.viewZoom.v1';
  var ZOOM_MIN = 0.25, ZOOM_MAX = 3;
  var viewZoom = (function() {
    try {
      var v = parseFloat(localStorage.getItem(VIEW_ZOOM_KEY));
      if (v >= ZOOM_MIN && v <= ZOOM_MAX) return v;
    } catch (e) {}
    return 1;
  })();

  // Zoom about a fixed point (default: viewport centre) so the thing you are
  // looking at stays put instead of drifting off-screen.
  function setZoom(z, anchorClientX, anchorClientY) {
    z = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z));
    if (Math.abs(z - viewZoom) < 0.0001) return;
    var area = document.getElementById('canvasArea');
    var oldZoom = viewZoom;
    var ax, ay;
    if (area) {
      var r = area.getBoundingClientRect();
      ax = (typeof anchorClientX === 'number' ? anchorClientX : r.left + r.width / 2) - r.left;
      ay = (typeof anchorClientY === 'number' ? anchorClientY : r.top + r.height / 2) - r.top;
      // Canvas-space point currently under the anchor.
      var cxAt = (area.scrollLeft + ax) / oldZoom;
      var cyAt = (area.scrollTop + ay) / oldZoom;
      viewZoom = z;
      try { localStorage.setItem(VIEW_ZOOM_KEY, String(z)); } catch (e) {}
      if (typeof render === 'function') render();
      // Restore that same canvas point under the anchor.
      area.scrollLeft = cxAt * z - ax;
      area.scrollTop  = cyAt * z - ay;
    } else {
      viewZoom = z;
      try { localStorage.setItem(VIEW_ZOOM_KEY, String(z)); } catch (e) {}
      if (typeof render === 'function') render();
    }
    updateZoomReadout();
  }
  function zoomStep(dir, ax, ay) { setZoom(viewZoom * (dir > 0 ? 1.15 : 1 / 1.15), ax, ay); }
  function updateZoomReadout() {
    var el = document.getElementById('zoomReadout');
    if (el) el.textContent = Math.round(viewZoom * 100) + '%';
  }
  // Scale the view so the whole tree fits the visible area.
  function zoomToFit() {
    var area = document.getElementById('canvasArea');
    var content = document.getElementById('canvasContent');
    if (!area || !content) return;
    var w = parseFloat(content.style.width) / viewZoom;
    var h = parseFloat(content.style.height) / viewZoom;
    if (!(w > 0) || !(h > 0)) return;
    var pad = 24;
    var z = Math.min((area.clientWidth - pad) / w, (area.clientHeight - pad) / h);
    setZoom(z);
    area.scrollLeft = 0; area.scrollTop = 0;
  }

  // canvas space -> client px offset, relative to a canvasWrap bounding rect.
  function cx2client(x) { return x * viewZoom; }
  // client px (already relative to the scroller + scroll offset) -> canvas space.
  function client2cx(px) { return px / viewZoom; }

  var selectedIds = [];
  var editHistory = [];
  var historyIndex = -1;
  var activePopup = null;
  var firstSide = 'left';  // where the first-selected node goes after Merge: 'left' or 'right'
  var movementMeta = {};   // per-movement-group settings (saved/loaded as part of doc)
  // SPELL-OUT IS A POINT IN A DERIVATION, NOT A VIEW SETTING. Once a tree has
  // passed it, everything built afterwards is covert: the movement happens, and
  // nothing of it is pronounced. The switch is therefore one-way — a derivation
  // does not run backwards — and it belongs to the DOCUMENT rather than to the
  // application, so it is saved with the tree, restored with it, and carried in
  // undo snapshots. Undo crossing back out of it is right and is not a way to
  // flip the switch: the derivation cannot go back, an editor can.
  var lfMode = false;      // past Spell-Out (saved/loaded as part of doc)

  // In-app clipboard for copying subtrees (separate from system clipboard,
  // which is used for rich text inside popups). Holds:
  //   { rootId, nodes: { ... }, movementMeta: { ... } }
  // where rootId is the root node's id within the cloned `nodes` dict.
  // Cleared explicitly only by the user; persists across renders.
  // In-app clipboard: subtree and annotation share priority — only the
  // most recent copy is paste-able (last-write-wins). Each kind still has
  // its own packet variable so we can serialise/restore independently if
  // we ever need to.
  var subtreeClipboard = null;
  var annotationClipboard = null;
  var lastClipboardKind = null;  // 'subtree' | 'annotation' | null

  // Where the main tree's visual top-left sits in canvas coords after the
  // last render(). Used by export to align annotations with the tree.
  var lastMainTreeViewBounds = null;  // { minX, minY, maxX, maxY } in canvas coords
  // Horizontal extent reached by movement arrows in the last render (canvas
  // coords). Arrows can bow out past the tree, so the canvas must grow to
  // include them or they'd be clipped. Set by renderMovementArrows().
  var lastArrowBounds = null;         // { minX, maxX } | null
  // The horizontal segments of the stepped arrows already drawn in this
  // render, as { id, lo, hi, y }, so a later one can step below the ones it
  // would otherwise lie on top of. Keyed by chain AND hop, so drawing the
  // same hop again replaces its own record instead of colliding with it and
  // walking downwards. Reset wherever _arrowExtent is.
  var _steppedRuns = [];
  // Whether the reader closed the "no checks are switched on" notice. Per
  // session: the next launch says it again, which is the right frequency for
  // a reminder about a default.
  var idleNoticeDismissed = false;
  // Which rows of the violation panel the reader has opened or closed, by
  // what the row says. Kept across renders, since every render rebuilds the
  // panel, and across trees, since a key names its island, principle and
  // nodes and so cannot collide with a different report.
  var noticeOpenRows = {};
  var _arrowExtent = null;            // accumulator used during a render pass

  // ============================================================
  // ANNOTATIONS (free-floating labels, braces, circles drawn over the
  // canvas; not part of the syntactic tree). Each is independent of the
  // tree — they don't follow nodes when nodes move. Saved/exported.
  // ============================================================
  var annotations = [];               // [{ id, type, x, y, w, h, rotation, ... }]
  var selectedAnnotationIds = [];     // ids of currently-selected annotations (multi-select)
  var nextAnnotationId = 1;
  var pendingAnnotationType = null;   // when set, next click on canvas drops a new annotation
  var editingAnnotationId = null;     // when set, annotation is in text-edit mode

  // Snapping (drag-to-align) state.
  var SNAP_ENABLED_KEY = 'merge.syntaxtree.snapEnabled.v1';
  var snapEnabled = (function() {
    var v = null;
    try { v = localStorage.getItem(SNAP_ENABLED_KEY); } catch (e) {}
    return v === '1';   // default OFF — opt-in via Annotation menu
  })();
  var SNAP_THRESHOLD = 6;             // px — distance under which snap engages
  var activeSnapGuides = [];          // transient lines drawn during a drag

  // Tree spacing — vertical (level gap) and horizontal (sibling gap)
  // distances between nodes. These tune the overall aspect ratio of the
  // tree without changing its structure. Persisted in localStorage so
  // user preference survives across reloads.
  var TREE_SPACING_KEY = 'merge.syntaxtree.treeSpacing.v1';
  (function loadTreeSpacing() {
    try {
      var raw = localStorage.getItem(TREE_SPACING_KEY);
      if (!raw) return;
      var s = JSON.parse(raw);
      if (s && typeof s.siblingGap === 'number') {
        SIBLING_GAP = Math.max(SIBLING_GAP_MIN,
                       Math.min(SIBLING_GAP_MAX, s.siblingGap));
      }
      if (s && typeof s.levelGap === 'number') {
        LEVEL_GAP = Math.max(LEVEL_GAP_MIN,
                     Math.min(LEVEL_GAP_MAX, s.levelGap));
      }
      if (s && typeof s.branchDx === 'number') {
        BRANCH_DX = Math.max(BRANCH_DX_MIN,
                     Math.min(BRANCH_DX_MAX, s.branchDx));
      }
      if (s && typeof s.subtreeBreathing === 'number') {
        SUBTREE_BREATHING = Math.max(SUBTREE_BREATHING_MIN,
                             Math.min(SUBTREE_BREATHING_MAX, s.subtreeBreathing));
      }
    } catch (e) {}
  })();
  function saveTreeSpacing() {
    try {
      localStorage.setItem(TREE_SPACING_KEY, JSON.stringify({
        siblingGap: SIBLING_GAP,
        levelGap: LEVEL_GAP,
        branchDx: BRANCH_DX,
        subtreeBreathing: SUBTREE_BREATHING
      }));
    } catch (e) {}
  }
  function setSiblingGap(v) {
    v = Math.max(SIBLING_GAP_MIN, Math.min(SIBLING_GAP_MAX, +v));
    if (v === SIBLING_GAP) return;
    SIBLING_GAP = v;
    saveTreeSpacing();
    render();
  }
  function setLevelGap(v) {
    v = Math.max(LEVEL_GAP_MIN, Math.min(LEVEL_GAP_MAX, +v));
    if (v === LEVEL_GAP) return;
    LEVEL_GAP = v;
    saveTreeSpacing();
    render();
  }
  function setBranchDx(v) {
    v = Math.max(BRANCH_DX_MIN, Math.min(BRANCH_DX_MAX, +v));
    if (v === BRANCH_DX) return;
    BRANCH_DX = v;
    saveTreeSpacing();
    render();
  }
  function setSubtreeBreathing(v) {
    v = Math.max(SUBTREE_BREATHING_MIN, Math.min(SUBTREE_BREATHING_MAX, +v));
    if (v === SUBTREE_BREATHING) return;
    SUBTREE_BREATHING = v;
    saveTreeSpacing();
    render();
  }
  function applyTreeSpacingPreset(preset) {
    // Each preset now sets all four spacing parameters so they form a
    // coherent look: sibling gap & level gap (overall density), branch
    // angle (BRANCH_DX = target half-spread of a fork), and subtree
    // breathing (gap inserted between two adjacent non-leaf subtrees).
    if (preset === 'compact') {
      SIBLING_GAP = 18; LEVEL_GAP = 44; BRANCH_DX = 24; SUBTREE_BREATHING = 24;
    } else if (preset === 'default') {
      SIBLING_GAP = SIBLING_GAP_DEFAULT; LEVEL_GAP = LEVEL_GAP_DEFAULT;
      BRANCH_DX = BRANCH_DX_DEFAULT; SUBTREE_BREATHING = SUBTREE_BREATHING_DEFAULT;
    } else if (preset === 'wide') {
      SIBLING_GAP = 56; LEVEL_GAP = 50; BRANCH_DX = 56; SUBTREE_BREATHING = 64;
    } else if (preset === 'tall') {
      SIBLING_GAP = 22; LEVEL_GAP = 90; BRANCH_DX = 32; SUBTREE_BREATHING = 40;
    }
    saveTreeSpacing();
    render();
    // Re-sync the open dropdown's sliders/value labels if the menu is up,
    // so the controls reflect the preset that was just applied.
    syncTreeSpacingControls();
  }
  // Update the spacing sliders + value labels in the currently-open View
  // dropdown (if any) to match the live spacing variables.
  function syncTreeSpacingControls() {
    var dd = document.querySelector('.menu-dropdown');
    if (!dd) return;
    var map = [
      ['sibling-gap', SIBLING_GAP, 'px'],
      ['level-gap', LEVEL_GAP, 'px'],
      ['branch-dx', BRANCH_DX, 'px'],
      ['subtree-breathing', SUBTREE_BREATHING, 'px']
    ];
    for (var i = 0; i < map.length; i++) {
      var sl = dd.querySelector('[data-slider="' + map[i][0] + '"]');
      var vl = dd.querySelector('[data-spacing-value="' + map[i][0] + '"]');
      if (sl) sl.value = map[i][1];
      if (vl) vl.textContent = map[i][1] + map[i][2];
    }
  }

  // Default child order for adjunction (head-to-head movement):
  //   'mover-left'  → [Wrapper [Mover] [Target_orig]]   (Kayne-style; spec-like position for the adjoiner)
  //   'target-left' → [Wrapper [Target_orig] [Mover]]   (alternative convention)
  // Persisted in localStorage; user can flip via View menu.
  var ADJUNCTION_ORDER_KEY = 'merge.syntaxtree.adjunctionOrder.v1';
  var adjunctionOrder = 'mover-left';
  function loadAdjunctionOrder() {
    try {
      var v = localStorage.getItem(ADJUNCTION_ORDER_KEY);
      if (v === 'mover-left' || v === 'target-left') adjunctionOrder = v;
    } catch (e) {}
  }
  function saveAdjunctionOrder() {
    try { localStorage.setItem(ADJUNCTION_ORDER_KEY, adjunctionOrder); } catch (e) {}
  }
  function setAdjunctionOrder(v) {
    if (v !== 'mover-left' && v !== 'target-left') return;
    adjunctionOrder = v;
    saveAdjunctionOrder();
    if (typeof render === 'function') render();
  }
  loadAdjunctionOrder();

  var canvas = document.getElementById('canvasSvg');
  var canvasWrap = document.getElementById('canvasWrap');
  var canvasArea = document.getElementById('canvasArea');
  var hint = document.getElementById('canvasHint');
  var stashLabel = document.getElementById('stashLabel');
  var stashPane = document.getElementById('stashPane');
  var stashScroll = document.getElementById('stashScroll');
  var stashSvg = document.getElementById('stashSvg');
  var headValueEl = document.getElementById('headValue');
  var mergeHintEl = document.getElementById('mergeHint');

