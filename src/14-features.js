  // ============================================================
  // MODULES: which menus and which items are shown. (Not features: that is
  // a term of the Minimalist Program, and the menus hold the modules of GB.)
  // ============================================================
  // The program has grown past what one course, one talk or one workshop
  // uses. A menu or an item that is not wanted can be taken out of the menus
  // here, so readers are not shown theory they have not met; a hidden CHECK is switched off with
  // its entry, since a check that runs with no entry to switch it off would be
  // a promise the menus do not keep. A mode choice (the locality framework,
  // the domain definition) and LF are only taken out of the menu: the value in
  // force stays, and LF is a state of the document, not a setting.
  //
  // The registry below is the whole of it. Every entry the theory menus draw
  // must have a row here (a wiring rule holds that), so an item added to a
  // menu cannot escape the course setup. The setup can be exported to a file
  // and imported, so one setup can be given to a whole class.
  var FEATURES = [
    { key: 'case',            menu: 'menuCase',      label: 'menu.case' },
    { key: 'case.filter',     parent: 'case',        label: 'menu.case.check',           match: '[data-toggle="case-check"]',        off: function () { setCaseCheckEnabled(false); } },
    { key: 'case.adjacency',  parent: 'case',        label: 'menu.case.adjacency',       match: '[data-toggle="case-adjacency"]',    off: function () { setCaseAdjacencyEnabled(false); } },
    { key: 'movement',        menu: 'menuMovement',  label: 'menu.movement' },
    { key: 'movement.lf',     parent: 'movement',    label: 'feature.lf',                match: '[data-action="enter-lf"]' },
    { key: 'movement.framework', parent: 'movement', label: 'menu.movement.framework',   match: '[data-framework]' },
    { key: 'movement.islands', parent: 'movement',   label: 'menu.movement.islandCheck', match: '[data-toggle="island-check"]',      off: function () { setIslandCheckEnabled(false); } },
    { key: 'movement.subjacency', parent: 'movement', label: 'menu.movement.subjacencyCheck', match: '[data-toggle="subjacency-check"]', off: function () { setSubjacencyCheckEnabled(false); } },
    { key: 'movement.ced',    parent: 'movement',    label: 'menu.movement.cedCheck',    match: '[data-toggle="ced-check"]',         off: function () { setCedCheckEnabled(false); } },
    { key: 'movement.ecp',    parent: 'movement',    label: 'menu.movement.ecpCheck',    match: '[data-toggle="ecp-check"]',         off: function () { setEcpCheckEnabled(false); } },
    { key: 'movement.improper', parent: 'movement',  label: 'menu.movement.improperCheck', match: '[data-toggle="improper-check"]',  off: function () { setImproperCheckEnabled(false); } },
    { key: 'movement.hmc',    parent: 'movement',    label: 'menu.movement.hmcCheck',    match: '[data-toggle="hmc-check"]',         off: function () { setHmcCheckEnabled(false); } },
    { key: 'movement.beck',   parent: 'movement',    label: 'menu.movement.beckCheck',   match: '[data-toggle="beck-check"]',        off: function () { setBeckCheckEnabled(false); } },
    { key: 'movement.dfc',    parent: 'movement',    label: 'menu.movement.dfcCheck',    match: '[data-toggle="dfc-check"]',         off: function () { setDfcCheckEnabled(false); } },
    { key: 'movement.op',     parent: 'movement',    label: 'menu.movement.opCheck',     match: '[data-toggle="op-check"]',          off: function () { setOpCheckEnabled(false); } },
    { key: 'binding',         menu: 'menuBinding',   label: 'menu.binding' },
    { key: 'binding.mode',    parent: 'binding',     label: 'menu.binding.mode.section', match: '[data-mode]' },
    { key: 'binding.conditions', parent: 'binding',  label: 'menu.binding.check',        match: '[data-toggle="binding-check"]',     off: function () { setBindingCheckEnabled(false); } },
    { key: 'binding.crossover', parent: 'binding',   label: 'menu.binding.crossover',    match: '[data-toggle="crossover-check"]',   off: function () { setCrossoverCheckEnabled(false); } },
    { key: 'binding.reconstruction', parent: 'binding', label: 'menu.binding.reconstruction', match: '[data-toggle="reconstruction-check"]', off: function () { setReconstructionEnabled(false); } },
    { key: 'binding.pro',     parent: 'binding',     label: 'menu.binding.proCheck',     match: '[data-toggle="pro-check"]',         off: function () { setProTheoremCheckEnabled(false); } },
    { key: 'analysis',        menu: 'menuAnalysis',  label: 'menu.analysis' },
    { key: 'analysis.ccommand', parent: 'analysis',  label: 'menu.analysis.ccommand',    match: '[data-toggle="ccommand-show"]',     off: function () { setCcommandShowEnabled(false); } },
    { key: 'analysis.mcommand', parent: 'analysis',  label: 'menu.analysis.mcommand',    match: '[data-toggle="mcommand-show"]',     off: function () { setMcommandShowEnabled(false); } },
    { key: 'analysis.gcdomain', parent: 'analysis',  label: 'menu.analysis.gcdomain',    match: '[data-toggle="gcdomain-show"]',     off: function () { setGcDomainShowEnabled(false); } },
    { key: 'present',         menu: 'menuAnimation', label: 'menu.animation' },
    { key: 'present.framework', parent: 'present',   label: 'anim.framework',            match: '[data-toggle="present-fw-gb"], [data-toggle="present-fw-mp"]' },
    { key: 'present.anim',    parent: 'present',     label: 'view.presentAnim',          match: '[data-toggle="present-anim"]',     off: function () { setPresentMovementAnim(false); } },
    { key: 'present.captions', parent: 'present',    label: 'anim.captions',             match: '[data-toggle="present-captions"]', off: function () { setPresentCaptions(false); } },
    { key: 'present.string',  parent: 'present',     label: 'anim.string',               match: '[data-toggle="present-string"]',   off: function () { setPresentString(false); } },
    { key: 'present.verdicts', parent: 'present',    label: 'anim.verdicts',             match: '[data-toggle="present-verdicts"]', off: function () { setPresentVerdicts(false); } },
    { key: 'present.captionLayout', parent: 'present', label: 'anim.caption.section',   match: '[data-toggle="present-cap-bottom"], [data-toggle="present-cap-side"], [data-toggle="present-cap-float"]' }
  ];
  var FEATURES_KEY = 'merge.syntaxtree.features.v1';
  // The hidden set, by key. Absent or unreadable storage means nothing hidden.
  var hiddenFeatures = (function () {
    try {
      var raw = localStorage.getItem(FEATURES_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      var out = {};
      if (parsed && parsed.hidden && parsed.hidden.length) {
        for (var i = 0; i < parsed.hidden.length; i++) if (featureByKey(parsed.hidden[i])) out[parsed.hidden[i]] = true;
      }
      return out;
    } catch (e) { return {}; }
  })();
  function featureByKey(key) {
    for (var i = 0; i < FEATURES.length; i++) if (FEATURES[i].key === key) return FEATURES[i];
    return null;
  }
  // Hidden by its own row or by its menu's row.
  function featureVisible(key) {
    var f = featureByKey(key);
    if (!f) return true;
    if (hiddenFeatures[key]) return false;
    if (f.parent && hiddenFeatures[f.parent]) return false;
    return true;
  }
  function hiddenFeatureKeys() {
    var out = [];
    for (var i = 0; i < FEATURES.length; i++) if (hiddenFeatures[FEATURES[i].key]) out.push(FEATURES[i].key);
    return out;
  }
  function saveHiddenFeatures() {
    try { localStorage.setItem(FEATURES_KEY, JSON.stringify({ hidden: hiddenFeatureKeys() })); } catch (e) {}
  }
  function setFeatureHidden(key, hidden) {
    if (!featureByKey(key)) return;
    if (hidden) hiddenFeatures[key] = true; else delete hiddenFeatures[key];
    saveHiddenFeatures();
    applyFeatureVisibility();
  }
  // The setup as a file: the hidden keys, and the build that wrote them.
  function featuresSetupJSON() {
    return JSON.stringify({ syntaxBuilderModules: 1, build: (typeof BUILD_VERSION !== 'undefined' ? BUILD_VERSION : ''), hidden: hiddenFeatureKeys() }, null, 2);
  }
  // Read a setup file. Keys the registry does not know are dropped, so a file
  // from a later build cannot hide what this build cannot show; returns the
  // number of items hidden, or -1 when the file is not a setup.
  function importFeaturesSetup(text) {
    var parsed;
    try { parsed = JSON.parse(text); } catch (e) { return -1; }
    if (!parsed || parsed.syntaxBuilderModules !== 1 || !Array.isArray(parsed.hidden)) return -1;
    hiddenFeatures = {};
    for (var i = 0; i < parsed.hidden.length; i++) if (featureByKey(parsed.hidden[i])) hiddenFeatures[parsed.hidden[i]] = true;
    saveHiddenFeatures();
    applyFeatureVisibility();
    return hiddenFeatureKeys().length;
  }
  // WHAT HIDING DOES. A hidden menu leaves the menu bar; a hidden check is
  // switched off through its own setter, which persists the off state, so it
  // stays off if the item is shown again later. Called at startup and after
  // every change.
  function applyFeatureVisibility() {
    for (var i = 0; i < FEATURES.length; i++) {
      var f = FEATURES[i];
      if (f.menu) {
        var el = document.getElementById(f.menu);
        if (el) el.hidden = !!hiddenFeatures[f.key];
      }
      if (f.off && !featureVisible(f.key)) f.off();
    }
  }
  // Take the hidden entries out of a menu that has just been built. A hint that
  // followed a removed item goes with it; a section left with nothing under it
  // goes; dividers at the edges or doubled go.
  function pruneHiddenFeatures(dropdown) {
    for (var i = 0; i < FEATURES.length; i++) {
      var f = FEATURES[i];
      if (!f.match || featureVisible(f.key)) continue;
      var hits = dropdown.querySelectorAll(f.match);
      for (var h = 0; h < hits.length; h++) {
        var next = hits[h].nextElementSibling;
        if (next && next.classList.contains('menu-dropdown-hint')) next.parentNode.removeChild(next);
        hits[h].parentNode.removeChild(hits[h]);
      }
    }
    var kids = Array.prototype.slice.call(dropdown.children);
    for (var k = 0; k < kids.length; k++) {
      if (!kids[k].classList.contains('menu-dropdown-section')) continue;
      var n = kids[k].nextElementSibling;
      if (!n || n.classList.contains('menu-dropdown-section') || n.classList.contains('menu-dropdown-divider')) dropdown.removeChild(kids[k]);
    }
    kids = Array.prototype.slice.call(dropdown.children);
    for (var d = 0; d < kids.length; d++) {
      if (!kids[d].classList.contains('menu-dropdown-divider')) continue;
      var prev = kids[d].previousElementSibling, nx = kids[d].nextElementSibling;
      if (!prev || !nx || prev.classList.contains('menu-dropdown-divider')) dropdown.removeChild(kids[d]);
    }
  }
