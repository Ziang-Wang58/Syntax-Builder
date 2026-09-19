  // Accepts any hex, not only the six presets, because a colour off the wheel
  // is a legitimate choice and was previously thrown away on reload — the
  // preference would have appeared to forget it. Still a validator: anything
  // that is not a plain hex colour is refused, so nothing arbitrary reaches
  // the stylesheet or the SVG.
  function normalizeHexColor(v) {
    v = String(v || '').trim();
    if (/^#[0-9A-Fa-f]{3}$/.test(v)) {
      return ('#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3]).toLowerCase();
    }
    if (/^#[0-9A-Fa-f]{6}$/.test(v)) return v.toLowerCase();
    return null;
  }

  function loadStoredColor(key) {
    try {
      return normalizeHexColor(localStorage.getItem(key));
    } catch (e) {}
    return null;
  }
  function setNewDocColor(key, value) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch (e) {}
  }

  function themeByKey(key) {
    for (var ti = 0; ti < THEMES.length; ti++) {
      if (THEMES[ti].key === key) return THEMES[ti];
    }
    return null;
  }

  function loadStoredTheme() {
    try {
      var v = localStorage.getItem(THEME_KEY);
      if (v && themeByKey(v)) return v;
    } catch (e) {}
    return 'paper';
  }

  // Writes the skin onto the document element. Called at startup and on every
  // change; it does not render, so startup can use it before render exists.
  // Every property any skin has ever written, so switching can clear what the
  // previous one set. Kept as the union rather than a fixed list: a skin that
  // defines a token no other skin does — which is the whole point of a skin
  // that changes shape as well as colour — would otherwise leave that token
  // behind when the reader switched away from it, and the next skin would
  // silently inherit it.
  var _appliedThemeProps = {};

  // Relative luminance, the same measure the contrast gate uses. Below the
  // midpoint the ground is dark enough that dark ink on it fails.
  function isDarkColor(hex) {
    var m = /#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(String(hex || ''));
    if (!m) return false;
    var c = [1, 2, 3].map(function (i) {
      var v = parseInt(m[i], 16) / 255;
      return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) < 0.25;
  }

  function applyTheme(key) {
    var th = themeByKey(key) || themeByKey('paper');
    currentTheme = th.key;
    var root = document.documentElement;
    for (var old in _appliedThemeProps) {
      if (Object.prototype.hasOwnProperty.call(_appliedThemeProps, old) &&
          !Object.prototype.hasOwnProperty.call(th.vars, old)) {
        root.style.removeProperty(old);
      }
    }
    _appliedThemeProps = {};
    for (var name in th.vars) {
      if (Object.prototype.hasOwnProperty.call(th.vars, name)) {
        root.style.setProperty(name, th.vars[name]);
        _appliedThemeProps[name] = true;
      }
    }
    screenInk = th.vars['--tree-line'];
    screenInkStrong = th.vars['--tree-ink-strong'];
    screenSurface = th.vars['--bg-canvas'];
    screenAccent = th.vars['--accent'];
    screenGhost = th.vars['--line-strong'];
    screenGlass = th.vars['--glass-strong'];
    screenFaint = th.vars['--ink-faint'];
    screenTraceGrey = th.vars['--trace-grey'];
    screenDomainTint = th.vars['--domain-tint'] || '#2540A8';
    // Chosen by the canvas, not by the skin name: any skin dark enough that a
    // near-black node would disappear gets the light set, including one added
    // later that nobody thought to list.
    NODE_COLORS = isDarkColor(th.vars['--bg-canvas']) ? NODE_COLORS_DARK : NODE_COLORS_LIGHT;
  }

  function setTheme(key) {
    if (!themeByKey(key)) return;
    applyTheme(key);
    try { localStorage.setItem(THEME_KEY, key); } catch (e) {}
    if (typeof render === 'function') render();
  }

  // THE TWO ACCESSORS THE RENDER PATH USES. forExport is the same flag that
  // already suppresses every analytic colour, so an export is paper ink by the
  // same mechanism rather than by a second one.
  function treeInk(forExport) { return forExport ? PAPER_INK : screenInk; }
  function treeInkStrong(forExport) { return forExport ? PAPER_INK_STRONG : screenInkStrong; }

  applyTheme(loadStoredTheme());

  // ============================================================
  // STORED PREFERENCES
  // ------------------------------------------------------------
  // EVERY localStorage key the program writes, classified. There was no such
  // table for a long time and the count in the documentation was wrong for
  // twenty builds because nobody could check it. The classification is what
  // Preferences acts on, and the four kinds are not decoration:
  //
  //   document — the tree itself. Never touched by a reset.
  //   theory   — a claim about the grammar. Belongs to Theory settings, and a
  //              reset in Preferences must not reach it.
  //   verdict  — decides whether a check RUNS, so it can change what a tree is
  //              reported to violate. Preferences may not touch these either:
  //              the whole point of the split is that Preferences cannot alter
  //              a judgement. A gate asserts none of them is in the reset set.
  //   display  — appearance and interaction. This is the reset set.
  //
  // Adding a key without classifying it here fails the gate.
  var STORAGE_KEY_REGISTRY = [
    { key: 'merge.syntaxtree.autosave.v1',            kind: 'document', reset: null },
    { key: 'merge.specialLexicon.v1',                 kind: 'theory',   reset: null },
    { key: 'merge.syntaxtree.features.v1',            kind: 'theory',   reset: null },
    // Set from a top menu, so a menu reset restores it; the Theory settings
    // dialog is not a menu and its lexicon is never reset from here.
    { key: 'merge.syntaxtree.projectionMode.v1',      kind: 'theory',   reset: 'menu' },
    { key: 'merge.bindingDomainMode.v1',              kind: 'verdict',  reset: 'menu' },
    { key: 'merge.syntaxtree.localityFramework.v1',   kind: 'verdict',  reset: 'menu' },
    { key: 'merge.syntaxtree.bindingCheck.v1',        kind: 'verdict',  reset: 'menu' },
    { key: 'merge.syntaxtree.proTheoremCheck.v1',     kind: 'verdict',  reset: 'menu' },
    { key: 'merge.syntaxtree.improperCheck.v1',       kind: 'verdict',  reset: 'menu' },
    { key: 'merge.syntaxtree.dfcCheck.v1',            kind: 'verdict',  reset: 'menu' },
    { key: 'merge.syntaxtree.opCheck.v1',             kind: 'verdict',  reset: 'menu' },
    { key: 'merge.syntaxtree.islandCheck.v1',         kind: 'verdict',  reset: 'menu' },
    { key: 'merge.syntaxtree.subjacencyCheck.v1',     kind: 'verdict',  reset: 'menu' },
    { key: 'merge.syntaxtree.cedCheck.v1',            kind: 'verdict',  reset: 'menu' },
    { key: 'merge.syntaxtree.ecpCheck.v1',            kind: 'verdict',  reset: 'menu' },
    { key: 'merge.syntaxtree.hmcCheck.v1',            kind: 'verdict',  reset: 'menu' },
    { key: 'merge.syntaxtree.caseCheck.v1',           kind: 'verdict',  reset: 'menu' },
    { key: 'merge.syntaxtree.caseAdjacency.v1',       kind: 'verdict',  reset: 'menu' },
    // Appearance: what Preferences itself sets.
    { key: 'merge.syntaxtree.theme.v1',               kind: 'display',  reset: 'appearance' },
    { key: 'merge.syntaxtree.lang.v1',                kind: 'display',  reset: 'appearance' },
    { key: 'merge.syntaxtree.newLabelColor.v1',       kind: 'display',  reset: 'appearance' },
    { key: 'merge.syntaxtree.newWordColor.v1',        kind: 'display',  reset: 'appearance' },
    // The rest are set from the top menus.
    { key: 'merge.syntaxtree.traceStyle.v1',          kind: 'display',  reset: 'menu' },
    { key: 'merge.syntaxtree.arrowDefaults.v1',       kind: 'display',  reset: 'menu' },
    { key: 'merge.syntaxtree.treeSpacing.v1',         kind: 'display',  reset: 'menu' },
    { key: 'merge.syntaxtree.adjunctionOrder.v1',     kind: 'display',  reset: 'menu' },
    { key: 'merge.syntaxtree.collapseHideSilent.v1',  kind: 'display',  reset: 'menu' },
    { key: 'merge.syntaxtree.snapEnabled.v1',         kind: 'display',  reset: 'menu' },
    { key: 'merge.syntaxtree.viewZoom.v1',            kind: 'display',  reset: 'menu' },
    { key: 'merge.syntaxtree.stashWidth.v1',          kind: 'display',  reset: 'menu' },
    { key: 'merge.syntaxtree.presentMovementAnim.v1', kind: 'display',  reset: 'menu' },
    { key: 'merge.syntaxtree.presentFramework.v1', kind: 'display',  reset: 'menu' },
    { key: 'merge.syntaxtree.presentCaptions.v1',  kind: 'display',  reset: 'menu' },
    { key: 'merge.syntaxtree.presentString.v1',    kind: 'display',  reset: 'menu' },
    { key: 'merge.syntaxtree.presentVerdicts.v1',  kind: 'display',  reset: 'menu' },
    { key: 'merge.syntaxtree.presentCaptionLayout.v1', kind: 'display', reset: 'menu' },
    { key: 'merge.syntaxtree.autoSpeed.v1',           kind: 'display',  reset: 'menu' },
    { key: 'merge.syntaxtree.ccommandShow.v1',        kind: 'display',  reset: 'menu' },
    { key: 'merge.syntaxtree.mcommandShow.v1',        kind: 'display',  reset: 'menu' },
    { key: 'merge.syntaxtree.gcDomainShow.v1',        kind: 'display',  reset: 'menu' },
    { key: 'merge.syntaxtree.noticePos.v1',           kind: 'display',  reset: 'appearance' },
    { key: 'merge.syntaxtree.noticeSize.v1',          kind: 'display',  reset: 'appearance' },
    { key: 'merge.syntaxtree.crossoverCheck.v1',      kind: 'theory',   reset: 'menu' },
    { key: 'merge.syntaxtree.reconstructionCheck.v1', kind: 'theory',   reset: 'menu' },
    { key: 'merge.syntaxtree.beckCheck.v1',           kind: 'theory',   reset: 'menu' }
  ];

