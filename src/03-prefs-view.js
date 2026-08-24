  function loadStoredTraceStyle() {
    try {
      var v = localStorage.getItem(TRACE_STYLE_KEY);
      if (TRACE_STYLES.indexOf(v) >= 0) return v;
    } catch (e) {}
    return 'strikethrough';
  }
  function setTraceStyle(style) {
    if (TRACE_STYLES.indexOf(style) < 0) return;
    currentTraceStyle = style;
    try { localStorage.setItem(TRACE_STYLE_KEY, style); } catch (e) {}
    if (typeof render === 'function') render();
  }

  // ============================================================
  // Movement arrow defaults (global, persisted)
  // ============================================================
  // Per-movement overrides are stored in the document state under
  // movementMeta[group] = {
  //   arrowVisible, arrowStyle, lineStyle, lineWidth, color,
  //   label, labelFontSize, labelOffsetT, labelOffsetN
  // }
  //
  // COLOUR IS PER CHAIN, and it is document data: a tree with three movements
  // in it — a head raising, a rightward shift, a wh-extraction — is far easier
  // to read when the three are told apart by colour than by subscript alone,
  // and that distinction has to survive into the figure. It therefore EXPORTS,
  // unlike anything a skin decides.
  // Anything missing falls back to these globals.
  var ARROW_DEFAULTS_KEY = 'merge.syntaxtree.arrowDefaults.v1';
  var ARROW_SHAPES = ['curve', 'straight', 'stepped'];
  var ARROW_LINE_STYLES = ['solid', 'dashed', 'dotted'];
  var ARROW_HEADS = ['triangle', 'triangle-open', 'dot', 'none'];
  var arrowDefaults = {
    arrowStyle: 'curve',     // shape: curve | straight | stepped
    lineStyle: 'solid',      // line style: solid | dashed | dotted
    lineWidth: 1.2,          // stroke-width in pixels
    arrowVisible: true,      // global toggle: show/hide all arrows
    arrowHead: 'triangle',   // triangle | triangle-open | dot | none
    arrowAtStart: false,     // also draw arrow head at the trace end
    labelFontSize: 10        // default font size for arrow labels
  };

  function loadArrowDefaults() {
    try {
      var raw = localStorage.getItem(ARROW_DEFAULTS_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (ARROW_SHAPES.indexOf(parsed.arrowStyle) >= 0) arrowDefaults.arrowStyle = parsed.arrowStyle;
      if (ARROW_LINE_STYLES.indexOf(parsed.lineStyle) >= 0) arrowDefaults.lineStyle = parsed.lineStyle;
      if (typeof parsed.lineWidth === 'number' && parsed.lineWidth >= 0.5 && parsed.lineWidth <= 5) arrowDefaults.lineWidth = parsed.lineWidth;
      if (typeof parsed.arrowVisible === 'boolean') arrowDefaults.arrowVisible = parsed.arrowVisible;
      if (ARROW_HEADS.indexOf(parsed.arrowHead) >= 0) arrowDefaults.arrowHead = parsed.arrowHead;
      if (typeof parsed.arrowAtStart === 'boolean') arrowDefaults.arrowAtStart = parsed.arrowAtStart;
      if (typeof parsed.labelFontSize === 'number' && parsed.labelFontSize >= 6 && parsed.labelFontSize <= 24) arrowDefaults.labelFontSize = parsed.labelFontSize;
    } catch (e) {}
  }
  function saveArrowDefaults() {
    try { localStorage.setItem(ARROW_DEFAULTS_KEY, JSON.stringify(arrowDefaults)); } catch (e) {}
  }
  function setArrowDefault(key, value) {
    arrowDefaults[key] = value;
    saveArrowDefaults();
    if (typeof render === 'function') render();
  }

  // Session-only: when true, arrows that are individually hidden render as
  // pale "ghost" outlines, so the user can find and double-click them to
  // restore. Doesn't change the actual hidden state. Not persisted —
  // this is a "find" mode you flip on temporarily.
  var showHiddenArrows = false;
  function setShowHiddenArrows(v) {
    showHiddenArrows = !!v;
    if (typeof render === 'function') render();
  }

  // Binding Theory checking (Conditions A/B/C). Default ON; user can turn it
  // off via the Binding menu. Persisted in localStorage. When off, no `*`
  // markers are drawn and no binding notice is shown.
  var BINDING_CHECK_KEY = 'merge.syntaxtree.bindingCheck.v1';
  var bindingCheckEnabled = (function() {
    var v = null;
    try { v = localStorage.getItem(BINDING_CHECK_KEY); } catch (e) {}
    return v === '1' ? true : false;   // default OFF
  })();
