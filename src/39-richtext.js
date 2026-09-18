  // ============================================================
  // RICH TEXT HELPERS
  // ============================================================
  // We store labels and words as HTML strings (sanitized to allow only b, i, u, s, sub, sup tags + text).
  // A plain string like "TP" is also valid HTML — no harm in mixing.
  // For rendering to SVG we parse the HTML and convert to <tspan> elements.

  // Reads a colour off an element in any of the shapes it can arrive in, and
  // returns it as hex or not at all. Browsers normalise style.color to
  // rgb(r, g, b) the moment it is assigned, so what comes back is never the
  // hex that was written; FONT with a colour attribute turns up in pastes and
  // in documents written by other tools.
  //
  // Anything it does not recognise returns null and is dropped, which is what
  // keeps the sanitiser a sanitiser: only a colour, never arbitrary CSS.
  function richColorOf(el) {
    var v = '';
    if (el.style && el.style.color) v = el.style.color;
    else if (el.tagName === 'FONT' && el.getAttribute('color')) v = el.getAttribute('color');
    v = String(v).trim();
    if (/^#[0-9A-Fa-f]{3}$/.test(v)) {
      return '#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3];
    }
    if (/^#[0-9A-Fa-f]{6}$/.test(v)) return v.toLowerCase();
    var m = v.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/);
    if (m) {
      var hex = '#';
      for (var i = 1; i <= 3; i++) {
        var n = Math.max(0, Math.min(255, parseInt(m[i], 10)));
        hex += (n < 16 ? '0' : '') + n.toString(16);
      }
      return hex;
    }
    return null;
  }

  function sanitizeRichHtml(html) {
    // Allow only specific tags. Use a temp DOM to parse.
    if (!html) return '';
    var tmp = document.createElement('div');
    tmp.innerHTML = html;
    var ALLOWED = { B: 1, STRONG: 1, I: 1, EM: 1, U: 1, S: 1, STRIKE: 1, SUB: 1, SUP: 1 };
    // SPAN is not in the list above and must not be: it would let anything
    // through. It is admitted below ONLY when it carries a colour this
    // function recognises, and it keeps nothing but that colour.
    //
    // Without this, colouring text did nothing at all — the colour was applied
    // to the editable and then stripped on the way back into the node, so the
    // canvas never saw it. That was the v238 to v240b fault.

    // When the browser copies content out of contentEditable, formatting is
    // often expressed as inline CSS on <span> elements rather than as
    // semantic tags like <sup>/<sub>/<b>/<i>. If we just unwrap those spans
    // we lose the formatting. Before unwrapping any element, we inspect its
    // style and wrap its children in equivalent semantic tags to preserve
    // the formatting that allowlisted output supports.
    function wrapChildrenIn(el, tagName) {
      var wrap = document.createElement(tagName);
      while (el.firstChild) wrap.appendChild(el.firstChild);
      el.appendChild(wrap);
    }
    function applyStyleToSemanticTags(el) {
      if (!el.style) return;
      var va = el.style.verticalAlign;
      var fw = el.style.fontWeight;
      var fs = el.style.fontStyle;
      var td = el.style.textDecoration || el.style.textDecorationLine;
      // We wrap from innermost to outermost so each layer applies in order.
      // Order doesn't really matter for the rendered look, just keep them
      // separate nested tags.
      if (va === 'super' || va === 'sup') wrapChildrenIn(el, 'sup');
      else if (va === 'sub') wrapChildrenIn(el, 'sub');
      if (fw === 'bold' || fw === 'bolder' || (fw && parseInt(fw, 10) >= 600)) {
        wrapChildrenIn(el, 'b');
      }
      if (fs === 'italic' || fs === 'oblique') wrapChildrenIn(el, 'i');
      if (td && /line-through/.test(td)) wrapChildrenIn(el, 's');
      if (td && /underline/.test(td)) wrapChildrenIn(el, 'u');
    }

    function walk(node) {
      var children = Array.prototype.slice.call(node.childNodes);
      for (var i = 0; i < children.length; i++) {
        var c = children[i];
        if (c.nodeType === 3) continue; // text — keep
        if (c.nodeType === 1) {
          var keepColor = richColorOf(c);
          if (ALLOWED[c.tagName] || keepColor) {
            // Strip everything, then put back the one attribute that carries
            // meaning here. An allowed tag carries its own semantics in its
            // name; a colour has nowhere else to live.
            while (c.attributes.length) c.removeAttribute(c.attributes[0].name);
            if (keepColor) {
              if (!ALLOWED[c.tagName] && c.tagName !== 'SPAN') {
                // A FONT, or anything else that arrived carrying a colour:
                // rewrite it as the one shape this program writes.
                var span = document.createElement('span');
                span.style.color = keepColor;
                while (c.firstChild) span.appendChild(c.firstChild);
                c.parentNode.insertBefore(span, c);
                c.parentNode.removeChild(c);
                walk(span);
                continue;
              }
              c.style.color = keepColor;
            }
            walk(c);
          } else {
            // Before unwrapping, see if inline style implied semantic
            // formatting. If so, wrap children so we keep that formatting
            // after the element itself is removed.
            applyStyleToSemanticTags(c);
            // Now unwrap: replace the element with its (possibly newly
            // wrapped) children. Recurse on the now-promoted children
            // since they may themselves contain allowed/unwrappable tags.
            walk(c);
            while (c.firstChild) c.parentNode.insertBefore(c.firstChild, c);
            c.parentNode.removeChild(c);
          }
        } else {
          c.parentNode.removeChild(c);
        }
      }
    }
    walk(tmp);
    // Final cleanup: this editor is inline (single line). Strip ALL <br>
    // elements that may have leaked in via clipboard data — they're the
    // main cause of "blank lines appear around the pasted content".
    var brs = tmp.querySelectorAll('br');
    for (var bi = 0; bi < brs.length; bi++) brs[bi].parentNode.removeChild(brs[bi]);
    // Convert any newlines / runs of whitespace in text nodes into single
    // spaces (so multi-line clipboard paste collapses cleanly).
    function collapseWhitespace(node) {
      if (node.nodeType === 3) {
        node.nodeValue = node.nodeValue.replace(/[\r\n\t]+/g, ' ').replace(/  +/g, ' ');
      } else if (node.nodeType === 1) {
        for (var k = 0; k < node.childNodes.length; k++) collapseWhitespace(node.childNodes[k]);
      }
    }
    collapseWhitespace(tmp);
    return tmp.innerHTML;
  }

  function richIsEmpty(html) {
    if (!html) return true;
    var tmp = document.createElement('div');
    tmp.innerHTML = html;
    return tmp.textContent.trim() === '';
  }

  // Rich text for an interface chip: the same sanitized markup the canvas
  // draws (bold, italic, superscript, subscript, underline, strike), with
  // the color left out, since the chip has a color of its own. A WORD chip
  // drops the italic as well: every word on the canvas is italic by
  // convention and the markup carries it only so it can be switched off,
  // while a yield computed from the leaves never has it -- kept, it would
  // set one word apart from the next for no reason a reader could see.
  function richToChipHtml(html, dropItalic) {
    var out = sanitizeRichHtml(stripRichColor(html || ''));
    if (dropItalic) out = out.replace(/<\/?(i|em)\b[^>]*>/gi, '');
    return out;
  }
  function richToPlain(html) {
    var tmp = document.createElement('div');
    tmp.innerHTML = html || '';
    return tmp.textContent;
  }

  // ============================================================
  // Multi-line word support
  // ============================================================
  // A leaf node can have:
  //   - node.aboveWords : string[]  (lines above the main word — default upright)
  //   - node.word       : string    (the main word — default italic)
  //   - node.belowWords : string[]  (lines below the main word — default upright)
  // Each entry is sanitized rich-text HTML.
  //
  // Rendering / geometry walk all three sequences as a unified ordered list of
  // {html, italic} entries via getWordEntries() below.

  function getWordEntries(node) {
    if (!node) return [];
    if (isCollapsed(node)) {
      var y = computeYieldHtml(node.id);
      return richIsEmpty(y) ? [] : [{ html: y, italic: false }];
    }
    var entries = [];
    var above = Array.isArray(node.aboveWords) ? node.aboveWords : [];
    var below = Array.isArray(node.belowWords) ? node.belowWords : [];
    for (var i = 0; i < above.length; i++) entries.push({ html: above[i], italic: false });
    if (node.word !== undefined && node.word !== null && node.word !== '') {
      entries.push({ html: node.word, italic: true });
    }
    for (var j = 0; j < below.length; j++) entries.push({ html: below[j], italic: false });
    return entries;
  }

  // Returns true iff the node has any non-empty word content
  function hasWordContent(node) {
    var entries = getWordEntries(node);
    for (var i = 0; i < entries.length; i++) {
      if (!richIsEmpty(entries[i].html)) return true;
    }
    return false;
  }

  // Set the main word + above/below arrays. Trims empty lines from the edges.
  function setWordContent(node, mainWord, aboveLines, belowLines) {
    if (!node) return;
    aboveLines = (aboveLines || []).slice();
    belowLines = (belowLines || []).slice();
    while (aboveLines.length > 0 && richIsEmpty(aboveLines[0])) aboveLines.shift();
    while (aboveLines.length > 0 && richIsEmpty(aboveLines[aboveLines.length - 1])) aboveLines.pop();
    while (belowLines.length > 0 && richIsEmpty(belowLines[belowLines.length - 1])) belowLines.pop();
    node.aboveWords = aboveLines;
    node.word = mainWord || '';
    node.belowWords = belowLines;
    delete node.words;
  }

  // Legacy helper — returns flat list of HTML strings (used in a few places)
  function getWordLines(node) {
    var entries = getWordEntries(node);
    var out = [];
    for (var i = 0; i < entries.length; i++) out.push(entries[i].html);
    return out;
  }

  // Convert rich HTML to an array of tspan-style runs for SVG rendering.
  // Each run: { text, bold, italic, underline, strike, baseline: 'normal'|'sup'|'sub' }
  function richToRuns(html) {
    var runs = [];
    var tmp = document.createElement('div');
    tmp.innerHTML = html || '';
    function walk(node, ctx) {
      for (var i = 0; i < node.childNodes.length; i++) {
        var c = node.childNodes[i];
        if (c.nodeType === 3) {
          if (c.nodeValue) runs.push({
            text: c.nodeValue,
            bold: ctx.bold,
            italic: ctx.italic,
            underline: ctx.underline,
            strike: ctx.strike,
            baseline: ctx.baseline,
            color: ctx.color
          });
        } else if (c.nodeType === 1) {
          var newCtx = {
            bold: ctx.bold,
            italic: ctx.italic,
            underline: ctx.underline,
            strike: ctx.strike,
            baseline: ctx.baseline,
            color: ctx.color
          };
          // Colour on a run comes from the markup the format bar wrote. Both
          // shapes are read: the inline style this program writes, and the
          // FONT element some browsers still produce from a paste or an
          // execCommand elsewhere.
          if (c.style && c.style.color) newCtx.color = c.style.color;
          else if (c.tagName === 'FONT' && c.getAttribute('color')) {
            newCtx.color = c.getAttribute('color');
          }
          var t = c.tagName;
          if (t === 'B' || t === 'STRONG') newCtx.bold = true;
          else if (t === 'I' || t === 'EM') newCtx.italic = true;
          else if (t === 'U') newCtx.underline = true;
          else if (t === 'S' || t === 'STRIKE') newCtx.strike = true;
          else if (t === 'SUP') newCtx.baseline = 'sup';
          else if (t === 'SUB') newCtx.baseline = 'sub';
          walk(c, newCtx);
        }
      }
    }
    walk(tmp, { bold: false, italic: false, underline: false, strike: false, baseline: 'normal' });
    return runs;
  }

  // Estimate visual width of rich text (sum of run widths)
  function estimateRichWidth(html, baseFontSize, baseItalic) {
    var runs = richToRuns(html);
    var w = 0;
    for (var i = 0; i < runs.length; i++) {
      var r = runs[i];
      var fs = baseFontSize;
      if (r.baseline !== 'normal') fs = baseFontSize * 0.7;
      var italic = baseItalic || r.italic;
      w += estimateTextWidth(r.text, fs, italic);
      if (r.bold) w *= 1.0; // boldness barely changes width — leave as-is
    }
    return w;
  }

  // Render runs to SVG <tspan> elements relative to a center anchor.
  // Returns an SVG string for the <text> element's innerHTML.
  // suppressColor is set when a diagnostic colour applies to the node. The run
  // colours are the reader talking about the text; a diagnostic is the engine
  // talking about the node, and the engine wins — otherwise a coloured letter
  // inside a label would survive a verdict and the legend would be lying about
  // that node. It is a parameter rather than a global because the same runs are
  // drawn by Present and by the export, which have no diagnostics at all.
  function runsToSvgTspans(runs, baseFontSize, baseItalic, suppressColor) {
    var out = '';
    var pendingDyCompensation = 0;  // dy to apply to the NEXT tspan to
                                    // bring the baseline back after a
                                    // sup/sub shift
    for (var i = 0; i < runs.length; i++) {
      var r = runs[i];
      var fs = baseFontSize;
      var dy = 0;
      if (r.baseline === 'sup') { fs = baseFontSize * 0.7; dy = -baseFontSize * 0.32; }
      else if (r.baseline === 'sub') { fs = baseFontSize * 0.7; dy = baseFontSize * 0.18; }
      var italic = baseItalic || r.italic;
      var attrs = 'font-size="' + fs + '"';
      if (italic) attrs += ' font-style="italic"';
      if (r.bold) attrs += ' font-weight="700"';
      var deco = '';
      if (r.underline && r.strike) deco = 'underline line-through';
      else if (r.underline) deco = 'underline';
      else if (r.strike) deco = 'line-through';
      if (deco) attrs += ' text-decoration="' + deco + '"';
      if (r.color && !suppressColor) attrs += ' fill="' + escapeXml(r.color) + '"';
      // Total dy = compensation from previous sup/sub (if any) + this
      // run's own shift. We bake them together rather than emitting a
      // separate compensator tspan, since empty tspans don't always
      // reset the rendering cursor reliably across browsers — which
      // shows up as bracket / character mis-alignment within the same
      // line when one of the characters was inside a sup/sub tspan.
      var totalDy = pendingDyCompensation + dy;
      if (totalDy !== 0) attrs += ' dy="' + totalDy + '"';
      out += '<tspan ' + attrs + '>' + escapeXml(r.text) + '</tspan>';
      // The next tspan needs to compensate THIS run's shift to return
      // to the original baseline.
      pendingDyCompensation = -dy;
    }
    return out;
  }

  // Render the main word with movement decoration (subscript) applied if the
  // node is a copy. Traces don't have a main word in the new design (their
  // word/aboveWords/belowWords are cleared), so this only adds the subscript
  // for copies.
  function wordTspansForNode(node, baseFontSize, baseItalic, suppressColor) {
    var runs = richToRuns(effectiveWordHtml(node));
    var coreTspans = runsToSvgTspans(runs, baseFontSize, baseItalic, suppressColor);

    // Subscript AFTER the word. Two independent index systems can both apply:
    //   - movementGroup : chain index (XPᵢ … tᵢ), for moved constituents
    //   - refIndex      : referential (binding) index (Johnᵢ, himselfᵢ)
    // A single node may carry BOTH (e.g. a moved R-expression that is also
    // coindexed with a pronoun — the reconstruction case). When both are
    // present we show them together as "i,k" (chain first, then referential),
    // which keeps the two contributions legible without conflating them.
    var idxParts = [];
    if (node.movementGroup) idxParts.push(String(node.movementGroup));
    if (node.refIndex) idxParts.push(String(node.refIndex));
    var subscript = '';
    if (idxParts.length) {
      var subFs = baseFontSize * 0.7;
      var dy = baseFontSize * 0.18;
      subscript = '<tspan font-size="' + subFs + '" dy="' + dy + '">' +
                    escapeXml(idxParts.join(',')) +
                  '</tspan>' +
                  '<tspan dy="' + (-dy) + '"></tspan>';
    }

    return coreTspans + subscript;
  }

  // For a trace node: render the LABEL with the current trace style
  // (strikethrough / angle brackets / t letter / grey / plain) + subscript.
  // Returns the inner <tspan>...</tspan> markup for placing inside <text>.
  function labelTspansForTraceNode(node, baseFontSize, forExport) {
    var style = currentTraceStyle || 'strikethrough';
    var subFs = baseFontSize * 0.7;
    var dy = baseFontSize * 0.18;
    // BOTH INDEX SYSTEMS, as everywhere else. A trace took only the chain
    // subscript, which is what a trace was for as long as it could not enter
    // into binding — and once it could, the index reached it in the data and
    // stopped here, at the last step before the screen. The propagation was
    // written, the value was there, and the reader was shown a t with one
    // subscript and told the feature did not work. It was the drawing.
    //
    // Traces render through their own branch: the label path a few hundred
    // lines up composes chain and referential indices together and this never
    // saw it. Two renderers again, and the rule reached one of them.
    var idxParts = [];
    if (node.movementGroup) idxParts.push(String(node.movementGroup));
    if (node.refIndex) idxParts.push(String(node.refIndex));
    var subscript = '';
    if (idxParts.length) {
      subscript = '<tspan font-size="' + subFs + '" dy="' + dy + '">' +
                    escapeXml(idxParts.join(',')) +
                  '</tspan>' +
                  '<tspan dy="' + (-dy) + '"></tspan>';
    }

    // 't' style uses a literal "t" instead of the original label
    if (style === 't') {
      return '<tspan font-style="italic">t</tspan>' + subscript;
    }

    var runs = richToRuns(node.label);
    var coreTspans = runsToSvgTspans(runs, baseFontSize, false);

    if (style === 'strikethrough') {
      return '<tspan text-decoration="line-through">' + coreTspans + '</tspan>' + subscript;
    }
    if (style === 'angle') {
      return '<tspan>⟨</tspan>' + coreTspans + '<tspan>⟩</tspan>' + subscript;
    }
    if (style === 'grey') {
      return '<tspan fill="' + (forExport ? PAPER_TRACE_GREY : screenTraceGrey) + '">' + coreTspans + '</tspan>' + subscript;
    }
    // 'plain' (or any unknown fallback)
    return coreTspans + subscript;
  }

  // ============================================================
  // CARET HELPERS — for jumping between fields with arrow keys
  // ============================================================
  function isCaretAtEnd(el) {
    var sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return false;
    var range = sel.getRangeAt(0);
    if (!range.collapsed) return false;
    // Build a range from cursor to end of element; if empty, we're at end
    var testRange = document.createRange();
    testRange.selectNodeContents(el);
    testRange.setStart(range.endContainer, range.endOffset);
    return testRange.toString().length === 0;
  }
  function isCaretAtStart(el) {
    var sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return false;
    var range = sel.getRangeAt(0);
    if (!range.collapsed) return false;
    var testRange = document.createRange();
    testRange.selectNodeContents(el);
    testRange.setEnd(range.startContainer, range.startOffset);
    return testRange.toString().length === 0;
  }
  function placeCaretAtStart(el) {
    el.focus();
    var range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(true);
    var sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }
  function placeCaretAtEnd(el) {
    el.focus();
    var range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    var sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }

  // ============================================================
  // FORMAT BAR
  // ============================================================
  var richEditFocusedEl = null;
  // WHICH FIELD THE COLOUR MENU BELONGS TO, held for as long as it is open.
  // Asking document.activeElement instead was a race: opening a native colour
  // picker moves focus, and where it lands differs by browser and by timing —
  // sometimes the input, sometimes the body once the operating system dialog
  // takes over. That is why the wheel worked intermittently. Ownership is
  // recorded when the menu opens and does not depend on focus at all.
  var colorMenuOwnerEl = null;

  // saved selection range, kept across button clicks
  var savedRange = null;

  function saveSelection() {
    var sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedRange = sel.getRangeAt(0).cloneRange();
    }
  }
  function restoreSelection() {
    if (!savedRange) return false;
    var sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(savedRange);
    return true;
  }

  function setFormatBarEnabled(enabled) {
    var bar = document.getElementById('formatBar');
    if (enabled) bar.classList.remove('disabled');
    else bar.classList.add('disabled');
  }

  function updateFormatBarStates() {
    if (!richEditFocusedEl) return;
    var btns = document.querySelectorAll('#formatBar .fmt-btn');
    for (var i = 0; i < btns.length; i++) {
      var fmt = btns[i].getAttribute('data-fmt');
      try {
        if (document.queryCommandState(fmt)) btns[i].classList.add('active');
        else btns[i].classList.remove('active');
      } catch (e) {}
    }
  }

  function bindFormatBar() {
    var bar = document.getElementById('formatBar');
    // Stop mousedown/click from bubbling to document, which would close the active popup
    bar.addEventListener('mousedown', function(e) { e.stopPropagation(); });
    bar.addEventListener('click', function(e) { e.stopPropagation(); });

    // SCOPED TO BUTTONS THAT CARRY A COMMAND. Excluding the colour button by
    // taking its class away cost it every bit of styling the bar gives; the
    // real distinction is that this loop is for buttons with a data-fmt to
    // execute, and the colour button has none.
    var btns = bar.querySelectorAll('.fmt-btn[data-fmt]');
    for (var i = 0; i < btns.length; i++) {
      (function(btn) {
        // mousedown: prevent focus shift AND save selection
        btn.addEventListener('mousedown', function(e) {
          e.preventDefault();
          saveSelection();
        });
        // click: restore selection and apply formatting
        btn.addEventListener('click', function(e) {
          e.preventDefault();
          if (!richEditFocusedEl) return;
          // make sure the editable still has the selection
          richEditFocusedEl.focus();
          if (savedRange) {
            var sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(savedRange);
          }
          var fmt = btn.getAttribute('data-fmt');
          // sup/sub are mutually exclusive
          if (fmt === 'superscript' && document.queryCommandState('subscript')) {
            document.execCommand('subscript', false, null);
          } else if (fmt === 'subscript' && document.queryCommandState('superscript')) {
            document.execCommand('superscript', false, null);
          }
          document.execCommand(fmt, false, null);
          // update saved range to the new collapsed/expanded selection
          saveSelection();
          updateFormatBarStates();
          // trigger live change if the editable has a handler attached
          if (richEditFocusedEl && richEditFocusedEl._onLiveChange) {
            richEditFocusedEl._onLiveChange();
          }
        });
      })(btns[i]);
    }

    // COLOUR IS NOT DONE THROUGH execCommand. foreColor writes a different
    // shape in every browser — FONT here, an inline style there — and it
    // cannot REMOVE a colour at all, so there would be no way back to the
    // default. The range is wrapped and unwrapped by hand instead, which also
    // means exactly one shape is ever written into a document.
    // ONE BUTTON opening a popup, rather than seven chips living in the bar.
    // The popup holds the measured presets and a colour wheel, because a
    // teacher matching a department template or a slide deck needs a colour
    // this program cannot have guessed.
    // NOT A .fmt-btn. It carries no data-fmt, and the generic loop above would
    // have run execCommand(null) on it and then fired the live-change handler,
    // which re-renders and replaces the editable — leaving the saved range
    // pointing at detached nodes, so every later colour did nothing at all.
    // That was the v240 fault. It gets its own class and its own handlers.
    var colorBtn = document.getElementById('fmtColorBtn');
    var colorBar = document.getElementById('fmtColorBar');
    var colorMenu = null;

    function closeColorMenu() {
      if (colorMenu && colorMenu.parentNode) colorMenu.parentNode.removeChild(colorMenu);
      colorMenu = null;
      colorMenuOwnerEl = null;
    }

    // MOUNTED ON THE BODY, not inside the bar. The format bar is absolutely
    // positioned with a z-index of its own, which makes it a stacking context;
    // a panel hanging out of it is at the mercy of whatever else the toolbar
    // does. Positioned from the button rectangle instead, so nothing above it
    // in the tree can clip it or cover it.
    function openColorMenu() {
      closeColorMenu();
      // Recorded BEFORE anything can move focus.
      colorMenuOwnerEl = richEditFocusedEl;
      if (!colorMenuOwnerEl) return;
      var m = document.createElement('div');
      m.className = 'fmt-color-menu';
      var html = '<div class="fmt-color-grid">' +
        '<span class="fmt-color is-default" data-color="" title="' +
          t('nodemenu.color.default') + '"></span>';
      for (var ci = 0; ci < NODE_COLORS.length; ci++) {
        html += '<span class="fmt-color" data-color="' + NODE_COLORS[ci] +
                '" style="background:' + NODE_COLORS[ci] + ';"></span>';
      }
      html += '</div>' +
        '<label class="fmt-custom-row">' +
          '<span class="node-color-wheel" style="margin-left:0;width:18px;height:18px;">' +
            '<input type="color" data-role="wheel">' +
          '</span>' +
          '<span>' + t('fmt.color.custom') + '</span>' +
        '</label>';
      m.innerHTML = html;
      document.body.appendChild(m);
      var r = colorBtn.getBoundingClientRect();
      var left = Math.min(r.left, window.innerWidth - m.offsetWidth - 8);
      m.style.left = Math.max(8, left) + 'px';
      m.style.top = (r.bottom + 4) + 'px';
      colorMenu = m;
      bindColorMenu(m);
    }

    function commitColor(value) {
      var el = richEditFocusedEl || colorMenuOwnerEl;
      if (!el) return;
      richEditFocusedEl = el;
      setFormatBarEnabled(true);
      el.focus();
      if (savedRange) {
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(savedRange);
      }
      applyRunColor(value);
      saveSelection();
      colorBar.style.background = value || 'var(--ink)';
      updateFormatBarStates();
      if (el._onLiveChange) el._onLiveChange();
    }

    function bindColorMenu(m) {
      m.addEventListener('mousedown', function(e) {
        // STOPPING PROPAGATION IS WHAT KEEPS THE NODE POPUP ALIVE. There is a
        // document-level mousedown that closes the active popup whenever the
        // press lands outside it, and this menu is mounted on the body, so it
        // IS outside it. The format bar survives that rule by stopping
        // propagation at its own edge; a panel that leaves the bar has to do
        // the same for itself. Without this, pressing anywhere in here tore
        // down the editable before there was anything left to colour — which
        // is why no colour applied AND why opening the wheel dismissed the
        // popup. One cause, both faults.
        e.stopPropagation();
        // The wheel keeps its default or the native picker never opens.
        // Everything else must not take focus off the editable.
        if (!e.target.closest('[data-role="wheel"]')) e.preventDefault();
      });
      m.addEventListener('click', function(e) {
        e.stopPropagation();
        var sw = e.target.closest('.fmt-color');
        if (!sw) return;
        commitColor(sw.getAttribute('data-color') || null);
        closeColorMenu();
      });
      // The markup is NOT rebuilt here. Rebuilding it destroys the input the
      // reader is still dragging inside, which is why the wheel could not be
      // used once opened.
      m.addEventListener('input', function(e) {
        var wheel = e.target.closest('[data-role="wheel"]');
        if (wheel) commitColor(wheel.value);
      });
    }

    // Ownership blocks the field from being torn down, so the menu must have a
    // way to close other than choosing a colour; otherwise a reader who opens
    // it and clicks away leaves the bar enabled over a field nobody is in.
    document.addEventListener('mousedown', function(e) {
      if (!colorMenu) return;
      if (colorMenu.contains(e.target) || colorBtn.contains(e.target)) return;
      closeColorMenu();
    });

    colorBtn.addEventListener('mousedown', function(e) {
      e.preventDefault();
      saveSelection();
    });
    colorBtn.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      if (colorMenu) { closeColorMenu(); return; }
      openColorMenu();
    });
  }

  // Wraps the current selection in one span, or strips colour from it when the
  // value is null. extractContents is used rather than surroundContents, which
  // throws whenever a selection starts inside one element and ends inside
  // another — the ordinary case when part of a word is already bold.
  function applyRunColor(color) {
    var sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;
    var range = sel.getRangeAt(0);
    var frag = range.extractContents();

    // Whatever was inside loses its own colour first; otherwise a nested span
    // written earlier would keep winning over the new one.
    var holder = document.createElement('div');
    holder.appendChild(frag);
    var inner = holder.querySelectorAll('[style], font');
    for (var i = 0; i < inner.length; i++) {
      var e = inner[i];
      if (e.style) e.style.color = '';
      if (e.tagName === 'FONT') e.removeAttribute('color');
      // A SPAN that carried nothing but a colour has no reason to exist once
      // the colour is off it, and leaving it behind means the wheel nests one
      // empty span inside another on every movement of the pointer.
      if (e.tagName === 'SPAN' && !e.getAttribute('style') && e.attributes.length === 0) {
        while (e.firstChild) e.parentNode.insertBefore(e.firstChild, e);
        e.parentNode.removeChild(e);
      } else if (e.tagName === 'SPAN' && e.getAttribute('style') === '') {
        e.removeAttribute('style');
        while (e.firstChild) e.parentNode.insertBefore(e.firstChild, e);
        e.parentNode.removeChild(e);
      }
    }

    var out, firstNode, lastNode;
    if (color) {
      out = document.createElement('span');
      out.style.color = color;
      while (holder.firstChild) out.appendChild(holder.firstChild);
      firstNode = lastNode = out;
    } else {
      out = document.createDocumentFragment();
      while (holder.firstChild) out.appendChild(holder.firstChild);
      firstNode = out.firstChild;
      lastNode = out.lastChild;
    }
    range.insertNode(out);

    // THE SELECTION STAYS ON WHAT WAS JUST COLOURED. It used to be reset to
    // the whole field, which no one noticed while a colour was applied once
    // per click — but the wheel fires on every movement, so the second event
    // coloured everything and the third confirmed it.
    var after = document.createRange();
    if (firstNode && lastNode) {
      after.setStartBefore(firstNode);
      after.setEndAfter(lastNode);
    } else {
      after = range;
    }
    sel.removeAllRanges();
    sel.addRange(after);
  }

  function makeRichEditable(div, opts) {
    div.contentEditable = 'true';
    div.spellcheck = false;
    div._onLiveChange = opts && opts.onLiveChange;
    div.addEventListener('focus', function() {
      richEditFocusedEl = div;
      setFormatBarEnabled(true);
      updateFormatBarStates();
    });
    div.addEventListener('blur', function() {
      // delay so click on format bar doesn't lose focus first
      setTimeout(function() {
        // THE GUARD IS ABOUT INTENT: reaching for the formatting controls must
        // not count as leaving the field. While the colour menu is open the
        // answer is simply yes, with no question about focus — a native colour
        // picker moves focus somewhere that differs by browser and by timing,
        // and testing for it made the wheel work only sometimes.
        if (colorMenuOwnerEl) return;
        var ae = document.activeElement;
        if (ae && ae.closest && ae.closest('#formatBar')) return;
        if (richEditFocusedEl === div) {
          // keep enabled if popup still shows another rich field
          var stillFocused = activePopup && activePopup.querySelector('.rich-input:focus');
          if (!stillFocused) {
            richEditFocusedEl = null;
            setFormatBarEnabled(false);
          }
        }
      }, 50);
    });
    div.addEventListener('keyup', function() { saveSelection(); updateFormatBarStates(); });
    div.addEventListener('mouseup', function() { saveSelection(); updateFormatBarStates(); });
    div.addEventListener('input', function() {
      saveSelection();
      updateFormatBarStates();
      if (opts && opts.onLiveChange) opts.onLiveChange();
    });
    // Intercept paste: take HTML from clipboard if available (preserves
    // sup/sub/bold/italic etc), sanitize it, and insert. Otherwise insert
    // plain text. Without this, browsers can either strip formatting (when
    // pasting from styled sources outside our editor) or smuggle in junk
    // (when pasting from Word). Sanitize is the same allowlist we use on
    // save, so only our supported tags survive.
    // Intercept copy/cut. The browser's default copy produces HTML that
    // serializes only the nodes within the selection range — and when the
    // selection is text *inside* a <sup>/<sub>/<b>/<i> element (which is
    // typical: user double-clicks "0" inside <sup>0</sup>), Chrome emits
    // just a styled <span> with the computed style. Crucially the computed
    // style does NOT include vertical-align: super (Chrome doesn't expose
    // user-agent <sup> styling there), so superscript silently disappears
    // on paste. Same for the other semantic tags.
    //
    // To fix this we serialize the selection ourselves, wrapping the
    // copied text in whatever ancestor inline tags (sup/sub/b/i/u/s) are
    // active over the entire selection.
    function copyHandler(e) {
      var sel = window.getSelection();
      if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;
      var range = sel.getRangeAt(0);
      // Only intercept if the selection is entirely within our editable
      if (!div.contains(range.commonAncestorContainer)) return;

      // Get the fragment of DOM the selection covers
      var frag = range.cloneContents();
      // Wrap it in a host element so we can extract serialized HTML
      var host = document.createElement('div');
      host.appendChild(frag);
      var rawInner = host.innerHTML;
      // Now compute which inline semantic tags are common ancestors of the
      // start AND end of the selection (between commonAncestorContainer
      // and our editable root) — those should wrap the copied content so
      // formatting is preserved.
      var SEMANTIC = { B: 'b', STRONG: 'b', I: 'i', EM: 'i', U: 'u',
                       S: 's', STRIKE: 's', SUB: 'sub', SUP: 'sup' };
      var wrapTags = [];
      var node = range.commonAncestorContainer;
      // If commonAncestorContainer is a text node, start from its parent
      if (node && node.nodeType === 3) node = node.parentNode;
      while (node && node !== div) {
        if (node.nodeType === 1 && SEMANTIC[node.tagName]) {
          wrapTags.unshift(SEMANTIC[node.tagName]);  // outermost first
        }
        node = node.parentNode;
      }
      var wrappedHtml = rawInner;
      // Apply from innermost out, so outermost is the last wrap (becomes
      // outermost in HTML)
      for (var wi = wrapTags.length - 1; wi >= 0; wi--) {
        wrappedHtml = '<' + wrapTags[wi] + '>' + wrappedHtml + '</' + wrapTags[wi] + '>';
      }

      // Plain-text fallback
      var plainText = sel.toString();

      e.preventDefault();
      try {
        e.clipboardData.setData('text/html', wrappedHtml);
        e.clipboardData.setData('text/plain', plainText);
      } catch (err) {
        // Some browsers may reject the call; in that case the default
        // copy proceeds.
        return;
      }
      if (e.type === 'cut') {
        range.deleteContents();
        if (opts && opts.onLiveChange) opts.onLiveChange();
      }
    }
    div.addEventListener('copy', copyHandler);
    div.addEventListener('cut', copyHandler);

    div.addEventListener('paste', function(e) {
      e.preventDefault();
      var cd = e.clipboardData || window.clipboardData;
      if (!cd) return;
      var html = cd.getData('text/html');
      var insertHtml;
      if (html) {
        if (window._mergeDebugPaste) console.log('[paste] raw HTML:', html);
        insertHtml = sanitizeRichHtml(html);
        if (window._mergeDebugPaste) console.log('[paste] sanitized:', insertHtml);
      } else {
        var text = cd.getData('text/plain') || '';
        if (window._mergeDebugPaste) console.log('[paste] plain text only:', text);
        // Escape text so it inserts as plain text via innerHTML path
        insertHtml = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      }
      if (!insertHtml) return;
      // Trim leading/trailing whitespace, <br>, and block-level wrappers
      // that browsers leave in clipboard HTML. We're an inline-only editor
      // so any structural newlines just produce confusing empty lines.
      insertHtml = insertHtml
        .replace(/^(\s|<br\s*\/?>|&nbsp;)+/i, '')
        .replace(/(\s|<br\s*\/?>|&nbsp;)+$/i, '');

      // Insert at the caret via raw DOM manipulation. execCommand('insertHTML')
      // works but Chrome can append a stray <br> at the end of the insertion
      // ("for caret placement") which shows up as a blank line. Doing it
      // ourselves keeps the inserted fragment exactly to what we passed in.
      var sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        var range = sel.getRangeAt(0);
        range.deleteContents();
        var frag = range.createContextualFragment(insertHtml);
        var lastNode = frag.lastChild;
        range.insertNode(frag);
        // Move caret to after the inserted content
        if (lastNode) {
          var newRange = document.createRange();
          newRange.setStartAfter(lastNode);
          newRange.collapse(true);
          sel.removeAllRanges();
          sel.addRange(newRange);
        }
      } else {
        // No selection (shouldn't normally happen since we focused) —
        // append to the end of the editable
        div.insertAdjacentHTML('beforeend', insertHtml);
      }
      saveSelection();
      updateFormatBarStates();
      if (opts && opts.onLiveChange) opts.onLiveChange();
    });
    // intercept Enter
    div.addEventListener('keydown', function(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (opts && opts.onEnter) opts.onEnter();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        if (opts && opts.onEscape) opts.onEscape();
      } else if (e.key === 'Tab' && !e.shiftKey) {
        if (opts && opts.onTab) {
          e.preventDefault();
          opts.onTab();
        }
      } else if (e.key === 'ArrowRight') {
        // jump to next field if cursor is at the end
        if (opts && opts.onArrowRightAtEnd && isCaretAtEnd(div)) {
          e.preventDefault();
          opts.onArrowRightAtEnd();
        }
      } else if (e.key === 'ArrowLeft') {
        // jump to previous field if cursor is at the start
        if (opts && opts.onArrowLeftAtStart && isCaretAtStart(div)) {
          e.preventDefault();
          opts.onArrowLeftAtStart();
        }
      }
      // keyboard shortcuts for B/I/U
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey) {
        if (e.key === 'b' || e.key === 'B') { e.preventDefault(); document.execCommand('bold', false, null); updateFormatBarStates(); if (opts && opts.onLiveChange) opts.onLiveChange(); }
        else if (e.key === 'i' || e.key === 'I') { e.preventDefault(); document.execCommand('italic', false, null); updateFormatBarStates(); if (opts && opts.onLiveChange) opts.onLiveChange(); }
        else if (e.key === 'u' || e.key === 'U') { e.preventDefault(); document.execCommand('underline', false, null); updateFormatBarStates(); if (opts && opts.onLiveChange) opts.onLiveChange(); }
      }
    });
  }

