  // Resolve effective settings for a movement, falling back to globals.
  function getMovementMeta(group) {
    var entry = (typeof movementMeta === 'object' && movementMeta) ? movementMeta[group] : null;
    function pickNum(v, lo, hi, fallback) {
      return (typeof v === 'number' && v >= lo && v <= hi) ? v : fallback;
    }
    return {
      arrowVisible: (entry && typeof entry.arrowVisible === 'boolean') ? entry.arrowVisible : arrowDefaults.arrowVisible,
      arrowStyle: (entry && ARROW_SHAPES.indexOf(entry.arrowStyle) >= 0) ? entry.arrowStyle : arrowDefaults.arrowStyle,
      // COVERT IS A FACT ABOUT THE DERIVATION, and it is resolved here because
      // this is where a movement decides what it is. It had been written into
      // movementMeta and read nowhere: this resolver is a WHITELIST — every
      // field is picked out and checked, and one that is not listed is dropped
      // silently on the way back. That is the fault recorded four lines below
      // about the chain colour, repeated by someone who had just read it.
      covert: !!(entry && entry.covert),
      // A covert chain is dashed unless the reader has said otherwise. Deciding
      // it in the renderer with `meta.lineStyle || (covert ? dashed : null)` put
      // the dashes behind a test that can never fail: the resolver always hands
      // back a real style, so the right-hand side was dead the moment it was
      // written, and the arcs stayed solid.
      lineStyle: (entry && ARROW_LINE_STYLES.indexOf(entry.lineStyle) >= 0) ? entry.lineStyle
        : ((entry && entry.covert) ? 'dashed' : arrowDefaults.lineStyle),
      lineWidth: entry ? pickNum(entry.lineWidth, 0.5, 5, arrowDefaults.lineWidth) : arrowDefaults.lineWidth,
      arrowHead: (entry && ARROW_HEADS.indexOf(entry.arrowHead) >= 0) ? entry.arrowHead : arrowDefaults.arrowHead,
      arrowAtStart: (entry && typeof entry.arrowAtStart === 'boolean') ? entry.arrowAtStart : arrowDefaults.arrowAtStart,
      // VALIDATED, NOT COPIED. This resolver is a whitelist — every field is
      // picked out and checked — so a field that is written but not listed here
      // is silently dropped on the way back. That is what happened to the chain
      // colour: it was stored, and then this rebuilt the object without it, so
      // the line never changed and the popup reopened with nothing selected.
      color: normalizeHexColor(entry && entry.color) || null,
      label: (entry && typeof entry.label === 'string') ? entry.label : '',
      labelFontSize: entry ? pickNum(entry.labelFontSize, 6, 24, arrowDefaults.labelFontSize) : arrowDefaults.labelFontSize,
      labelOffsetT: entry ? pickNum(entry.labelOffsetT, -1, 1, 0) : 0,
      labelOffsetN: entry ? pickNum(entry.labelOffsetN, -100, 100, 0) : 0,
      // Curve depth offset (set by dragging the handle). Pixels added to ctrlY
      // beyond the auto-computed default. Positive = curve sinks deeper down,
      // negative = pulls back toward the chord. Range generous enough to let
      // the user route the arrow well below the tree.
      curveDepthOffset: entry ? pickNum(entry.curveDepthOffset, -400, 600, 0) : 0,
      // Per-link curve offsets for a movement CHAIN (successive-cyclic). Keyed
      // by the link's lower-endpoint node id, so each hop of a chain can be
      // curved independently. Falls back to curveDepthOffset when a link has
      // no own entry (covers legacy single-arrow files).
      linkCurveOffsets: (entry && entry.linkCurveOffsets && typeof entry.linkCurveOffsets === 'object')
        ? entry.linkCurveOffsets : null,
      // Sideways companion to linkCurveOffsets: pixels added to the control
      // point's X. Depth alone cannot always clear an obstacle — an arc that
      // passes through a node halfway along its span stays through it however
      // deep it is drawn, because the node sits under the apex. Moving the
      // apex sideways is what gets round it, and the two together can route an
      // arrow through a crowded tree.
      linkCurveOffsetsX: (entry && entry.linkCurveOffsetsX && typeof entry.linkCurveOffsetsX === 'object')
        ? entry.linkCurveOffsetsX : null,
      // PER-HOP APPEARANCE, keyed the same way the curve offsets are: by the
      // id of the link's lower endpoint. A successive-cyclic chain is several
      // movements, and a reader may well want the step into the intermediate
      // Spec-CP drawn differently from the step out of it. The curve handle has
      // worked per hop since it was written; the rest followed the chain, which
      // was an inconsistency rather than a decision.
      //
      // Read as an override: a hop with no entry of its own uses the chain
      // value, which is what every existing file has and what the popup writes
      // when told to apply to the whole chain.
      linkStyles: (entry && entry.linkStyles && typeof entry.linkStyles === 'object')
        ? entry.linkStyles : null
    };
  }

  // The settings for ONE HOP: its own where it has one, the chain's otherwise.
  // Everything that draws a link asks this rather than reading meta directly,
  // so a field can only be per-hop in one place.
  function getLinkMeta(group, linkKey) {
    var meta = getMovementMeta(group);
    var own = (meta.linkStyles && linkKey !== null && linkKey !== undefined)
      ? meta.linkStyles[linkKey] : null;
    if (!own) return meta;
    var out = {};
    for (var k in meta) if (meta.hasOwnProperty(k)) out[k] = meta[k];
    if (ARROW_SHAPES.indexOf(own.arrowStyle) >= 0) out.arrowStyle = own.arrowStyle;
    if (ARROW_LINE_STYLES.indexOf(own.lineStyle) >= 0) out.lineStyle = own.lineStyle;
    if (ARROW_HEADS.indexOf(own.arrowHead) >= 0) out.arrowHead = own.arrowHead;
    if (typeof own.lineWidth === 'number' && own.lineWidth >= 0.5 && own.lineWidth <= 5) {
      out.lineWidth = own.lineWidth;
    }
    if (typeof own.arrowAtStart === 'boolean') out.arrowAtStart = own.arrowAtStart;
    var c = normalizeHexColor(own.color);
    if (c) out.color = c;
    return out;
  }

  // Writes a setting onto ONE HOP, leaving the chain value and the other hops
  // alone.
  function setLinkMeta(group, linkKey, key, value) {
    if (!movementMeta[group]) movementMeta[group] = {};
    var m = movementMeta[group];
    if (!m.linkStyles) m.linkStyles = {};
    if (!m.linkStyles[linkKey]) m.linkStyles[linkKey] = {};
    m.linkStyles[linkKey][key] = value;
    if (typeof render === 'function') render();
  }

  // Applying to the whole chain writes the chain value AND clears the per-hop
  // overrides, or the hops that had one would silently ignore what was just
  // asked for — which is the sort of control that looks broken.
  function setChainMeta(group, key, value) {
    if (!movementMeta[group]) movementMeta[group] = {};
    var m = movementMeta[group];
    m[key] = value;
    if (m.linkStyles) {
      for (var lk in m.linkStyles) {
        if (m.linkStyles.hasOwnProperty(lk)) delete m.linkStyles[lk][key];
      }
    }
    if (typeof render === 'function') render();
  }
  function setMovementMeta(group, key, value) {
    if (!movementMeta[group]) movementMeta[group] = {};
    movementMeta[group][key] = value;
    if (typeof render === 'function') render();
  }



  // DECLARED BEFORE ANYTHING READS THEM. Sitting further down the file, these
  // were still undefined when applyI18nToDOM first ran — var hoists the
  // declaration and not the value — so the language button came up blank on
  // load and only filled in once the language was changed.
  var LANG_ORDER = ['en', 'zh', 'es', 'ja'];
  // Each language names ITSELF: a reader looks for the word they would use for
  // their own language, not for its name in whatever is currently on screen.
  var LANG_NAMES = { en: 'English', zh: '\u4e2d\u6587', es: 'Espa\u00f1ol', ja: '\u65e5\u672c\u8a9e' };
  var LANG_SHORT = { en: 'EN', zh: '\u4e2d', es: 'ES', ja: '\u65e5' };

