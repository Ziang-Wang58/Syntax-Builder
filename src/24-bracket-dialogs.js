  // The import dialog. Parsing is reported, never applied silently: the button
  // stays disabled while there is an error, and every warning is listed, so a
  // tree is only built once the user can see what will be built.
  function showBracketImportDialog() {
    var overlay = document.createElement('div');
    overlay.className = 'dialog-overlay';
    overlay.innerHTML =
      '<div class="dialog-box">' +
        '<div class="dialog-head">' +
          '<span class="dialog-title">' + t('brackets.import.title') + '</span>' +
          '<button type="button" class="dialog-close" data-role="close">\u00D7</button>' +
        '</div>' +
        '<div class="brackets-caution">' + t('brackets.import.caution') + '</div>' +
        '<textarea class="brackets-output brackets-input" data-role="input" spellcheck="false" ' +
          'placeholder="' + escapeXml(t('brackets.import.placeholder')) + '"></textarea>' +
        '<div class="brackets-report" data-role="report"></div>' +
        '<div class="brackets-actions" data-role="actions"></div>' +
        '<div class="dialog-foot">' +
          '<span class="brackets-wordhint">' + t('brackets.import.hint') + '</span>' +
          '<button type="button" class="dialog-btn primary" data-role="import" disabled>' +
            t('brackets.import.btn') + '</button>' +
          '<button type="button" class="dialog-btn" data-role="close2">' + t('brackets.close') + '</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);

    var input = overlay.querySelector('[data-role="input"]');
    var report = overlay.querySelector('[data-role="report"]');
    var actionRow = overlay.querySelector('[data-role="actions"]');
    var importBtn = overlay.querySelector('[data-role="import"]');
    var current = null;
    var lastFixes = [];

    function line(cls, text) {
      return '<div class="br-line ' + cls + '">' + escapeXml(text) + '</div>';
    }
    // Messages that differ only in one token are folded into a single line
    // naming them all. Three near-identical sentences are harder to read than
    // one, and they were what pushed the buttons out of sight.
    function renderMessages(list, cls) {
      var order = [], byKey = {}, out = '';
      for (var i = 0; i < list.length; i++) {
        if (!byKey[list[i].key]) { byKey[list[i].key] = []; order.push(list[i].key); }
        byKey[list[i].key].push(list[i]);
      }
      for (var k = 0; k < order.length; k++) {
        var key = order[k], group = byKey[key], manyKey = key + '.many';
        if (group.length === 1 || t(manyKey) === manyKey) {
          for (var g = 0; g < group.length; g++) out += line(cls, t(key, group[g].params));
          continue;
        }
        var items = [];
        for (var g2 = 0; g2 < group.length; g2++) {
          var pr = group[g2].params;
          items.push(pr.fixed ? (pr.word + ' \u2192 ' + pr.fixed)
                              : (pr.label || pr.word || pr.text || ''));
        }
        out += line(cls, t(manyKey, { n: group.length,
                                      list: items.join(t('brackets.import.listSep')) }));
      }
      return out;
    }
    function refresh() {
      var raw = input.value;
      if (!raw.trim()) {
        current = null; report.innerHTML = ''; actionRow.innerHTML = '';
        importBtn.disabled = true; return;
      }
      var parsed = parseLabelledBrackets(raw);
      var html = '', actions = '';
      html += renderMessages(parsed.errors, 'br-err');
      if (!parsed.errors.length && parsed.nodes) {
        var total = Object.keys(parsed.nodes).length, tri = 0;
        for (var k in parsed.nodes) if (parsed.nodes[k].triangle) tri++;
        html += line('br-ok', t('brackets.import.ok', { n: total }));
        if (tri) html += line('br-note', t('brackets.import.tri', { n: tri }));
        var ph = 0;
        for (var pk in parsed.nodes) if (parsed.nodes[pk].label === '?') ph++;
        if (ph) html += line('br-warn', t('brackets.import.warn.placeholders', { n: ph }));
        for (var r = 0; r < (parsed.readings || []).length; r++) {
          var rd = parsed.readings[r];
          html += line('br-note', t(rd.kind === 'chain' ? 'brackets.import.reading.chain'
                                                       : 'brackets.import.reading.ref', { idx: rd.idx }));
        }
      }
      var fixes = [];
      for (var w = 0; w < parsed.warnings.length; w++) {
        if (parsed.warnings[w].key === 'brackets.import.warn.lostSubscript') {
          fixes.push(parsed.warnings[w].params);
        }
      }
      html += renderMessages(parsed.warnings, 'br-warn');
      lastFixes = fixes;
      if (fixes.length) {
        actions += '<button type="button" class="dialog-btn br-fix" data-role="fix-subscripts">' +
                   escapeXml(t('brackets.import.fixSubscripts', { n: fixes.length })) + '</button>';
      }
      if (parsed.barLevels) {
        actions += '<button type="button" class="dialog-btn br-fix" data-role="fix-barlevels">' +
                   escapeXml(t('brackets.import.fixBarLevels', { n: parsed.barLevels })) + '</button>';
      }
      if (parsed.traceNodes) {
        actions += '<button type="button" class="dialog-btn br-fix" data-role="fix-tracenodes">' +
                   escapeXml(t('brackets.import.fixTraceNodes', { n: parsed.traceNodes })) + '</button>';
      }
      report.innerHTML = html;
      actionRow.innerHTML = actions;
      current = (!parsed.errors.length && parsed.nodes) ? parsed : null;
      importBtn.disabled = !current;
    }
    input.addEventListener('input', refresh);

    // Only the two buttons close this, matching the export dialog: there is no
    // Escape route either, so nothing dismisses the box except an act aimed at
    // dismissing it.
    function close() { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }
    // A click on the backdrop does NOT dismiss this dialog. It holds text the
    // user has pasted and may have spent a while correcting, and losing it to a
    // stray click outside is not a trade worth making for the convenience;
    // closing is deliberate, by the button or by Escape.
    overlay.addEventListener('click', function(ev) {
      if (ev.target.closest('[data-role="close"]') ||
          ev.target.closest('[data-role="close2"]')) { close(); return; }
      if (ev.target.closest('[data-role="fix-tracenodes"]')) {
        var cut = rewriteInWordTraces(input.value);
        if (cut) { input.value = cut; refresh(); }
        input.focus();
        return;
      }
      if (ev.target.closest('[data-role="fix-barlevels"]')) {
        var rewritten = rewriteElidedBarLevels(input.value);
        if (rewritten) { input.value = rewritten; refresh(); }
        input.focus();
        return;
      }
      if (ev.target.closest('[data-role="fix-subscripts"]')) {
        input.value = applySubscriptFixes(input.value, lastFixes);
        refresh();
        input.focus();
        return;
      }
      if (ev.target.closest('[data-role="import"]') && current) {
        var res = applyImportedTree(current);
        close();
        showNotice(t(res.toStash ? 'brackets.import.placed.stash' : 'brackets.import.placed.main',
                     { n: res.count }));
      }
    });
    setTimeout(function() { input.focus(); }, 0);
  }

  function showBracketExportDialog() {
    var mainId = findMainTreeId();
    if (mainId === null || mainId === undefined || !nodes[mainId]) {
      showNotice(t('brackets.empty'));
      return;
    }

    // State for the dialog.
    var fmt = 'ptext';      // 'ptext' | 'platex' | 'forest'
    var indent = false;     // pretty-print? (plain formats only)

    var overlay = document.createElement('div');
    overlay.className = 'dialog-overlay';
    overlay.innerHTML =
      '<div class="dialog-box">' +
        '<div class="dialog-head">' +
          '<span class="dialog-title">' + t('brackets.title') + '</span>' +
          '<button type="button" class="dialog-close" data-role="close">×</button>' +
        '</div>' +
        '<div class="brackets-controls">' +
          '<div class="brackets-seg" data-group="fmt">' +
            '<button type="button" class="seg-btn active" data-fmt="ptext">' + t('brackets.plainText') + '</button>' +
            '<button type="button" class="seg-btn" data-fmt="platex">' + t('brackets.plainLatex') + '</button>' +
            '<button type="button" class="seg-btn" data-fmt="forest">' + t('brackets.latex') + '</button>' +
          '</div>' +
          '<div class="brackets-seg" data-group="wrap">' +
            '<button type="button" class="seg-btn active" data-wrap="compact">' + t('brackets.compact') + '</button>' +
            '<button type="button" class="seg-btn" data-wrap="indent">' + t('brackets.indent') + '</button>' +
          '</div>' +
        '</div>' +
        '<textarea class="brackets-output" data-role="output" readonly spellcheck="false"></textarea>' +
        '<div class="dialog-foot">' +
          '<span class="brackets-wordhint" data-role="wordhint">' + t('brackets.wordHint') + '</span>' +
          '<button type="button" class="dialog-btn primary" data-role="copy">' + t('brackets.copy') + '</button>' +
          '<button type="button" class="dialog-btn" data-role="close2">' + t('brackets.close') + '</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);

    var output = overlay.querySelector('[data-role="output"]');
    var copyBtn = overlay.querySelector('[data-role="copy"]');
    var lastRichHtml = null;   // set when fmt === 'ptext' (Word mode)
    function refresh() {
      var text;
      lastRichHtml = null;
      if (fmt === 'forest') {
        text = treeToForest(mainId, { indent: true });
      } else if (fmt === 'platex') {
        text = treeToBrackets(mainId, { mode: 'latex', indent: indent });
      } else {
        // Word mode: preview is a Unicode approximation; copy uses rich HTML.
        var rich = treeToBracketsRich(mainId, { indent: indent });
        text = rich.preview;
        lastRichHtml = rich.html;
      }
      output.value = text;
      // Button label reflects the mode.
      copyBtn.textContent = (fmt === 'ptext') ? t('brackets.copyWord') : t('brackets.copy');
    }
    // Format segmented control.
    overlay.querySelectorAll('[data-fmt]').forEach(function(b) {
      b.addEventListener('click', function() {
        fmt = b.getAttribute('data-fmt');
        overlay.querySelectorAll('[data-fmt]').forEach(function(x) { x.classList.toggle('active', x === b); });
        // Forest is always indented; disable the wrap toggle for it only.
        var wrapSeg = overlay.querySelector('[data-group="wrap"]');
        var lockWrap = (fmt === 'forest');
        if (wrapSeg) wrapSeg.style.opacity = lockWrap ? '0.4' : '1';
        if (wrapSeg) wrapSeg.style.pointerEvents = lockWrap ? 'none' : 'auto';
        // Show/hide the Word hint line.
        var hint = overlay.querySelector('[data-role="wordhint"]');
        if (hint) hint.style.display = (fmt === 'ptext') ? 'block' : 'none';
        refresh();
      });
    });
    // Wrap segmented control.
    overlay.querySelectorAll('[data-wrap]').forEach(function(b) {
      b.addEventListener('click', function() {
        indent = (b.getAttribute('data-wrap') === 'indent');
        overlay.querySelectorAll('[data-wrap]').forEach(function(x) { x.classList.toggle('active', x === b); });
        refresh();
      });
    });
    function closeDlg() { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }
    overlay.querySelector('[data-role="close"]').addEventListener('click', closeDlg);
    overlay.querySelector('[data-role="close2"]').addEventListener('click', closeDlg);
    // Closing is deliberate here too: the box holds output the user may be
    // partway through selecting, and a stray click outside would take it away.

    copyBtn.addEventListener('click', function() {
      var done = function() {
        copyBtn.textContent = t('brackets.copied');
        setTimeout(function() {
          copyBtn.textContent = (fmt === 'ptext') ? t('brackets.copyWord') : t('brackets.copy');
        }, 1400);
      };
      // Word mode: write BOTH text/html (true subscripts) and text/plain.
      if (fmt === 'ptext' && lastRichHtml && window.ClipboardItem &&
          navigator.clipboard && navigator.clipboard.write) {
        try {
          var item = new ClipboardItem({
            'text/html': new Blob([lastRichHtml], { type: 'text/html' }),
            'text/plain': new Blob([output.value], { type: 'text/plain' })
          });
          navigator.clipboard.write([item]).then(done).catch(function() {
            // Fallback to plain-text copy.
            navigator.clipboard.writeText(output.value).then(done).catch(done);
          });
          return;
        } catch (e) { /* fall through to plain copy */ }
      }
      // Plain-text copy (LaTeX / forest, or fallback).
      output.select();
      try { document.execCommand('copy'); } catch (e) {}
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(output.value).catch(function() {});
      }
      done();
    });

    refresh();
    setTimeout(function() { output.focus(); output.select(); }, 30);
  }

  function exportPDF() {
    askIncludeAnnotations(function(includeAnn) {
      if (includeAnn === null) return;
      var built = buildExportSVG(1, includeAnn);
      if (!built) {
        showNotice(t('alert.emptyExport'));
        return;
      }
      loadPdfLibs().then(function(libs) {
        // Parse SVG string into a real <svg> element. svg2pdf needs a
        // detached DOM element (it walks it).
        var holder = document.createElement('div');
        holder.style.cssText = 'position:absolute;left:-99999px;top:0;opacity:0;pointer-events:none;';
        holder.innerHTML = built.svg.replace(/^<\?xml[^?]*\?>/, '');
        document.body.appendChild(holder);
        var svgEl = holder.querySelector('svg');
        if (!svgEl) {
          document.body.removeChild(holder);
          showNotice(t('alert.emptyExport'));
          return;
        }
        // Choose page orientation based on aspect ratio
        var orientation = (built.width > built.height) ? 'l' : 'p';
        var pdf = new libs.jsPDF({
          orientation: orientation,
          unit: 'pt',
          format: [built.width, built.height]
        });
        libs.svg2pdf(svgEl, pdf, {
          x: 0,
          y: 0,
          width: built.width,
          height: built.height
        }).then(function() {
          document.body.removeChild(holder);
          // Convert to a blob and let the user save it
          var pdfBlob = pdf.output('blob');
          saveBlob(pdfBlob, {
            suggestedName: pickExportFilename(),
            mimeType: 'application/pdf',
            extension: 'pdf',
            description: 'PDF document',
            rememberAs: 'sbImage'
          });
        }).catch(function(err) {
          console.error('svg2pdf failed:', err);
          document.body.removeChild(holder);
          showNotice(t('alert.imgFail'));
        });
      }).catch(function(err) {
        console.error('Failed to load PDF libs:', err);
        showNotice(t('alert.pdfLoadFail'));
      });
    });
  }

  // ============================================================
  // PRESENT MODE — animated step-by-step Merge derivation
  // ============================================================
  // The presentation builds the tree gradually:
  //   Phase A: leaves appear from left to right
  //   Phase B: internal nodes appear bottom-up (deeper first), within same depth
  //            from left to right — this matches how teachers walk through
  //            a Merge derivation on the board.
  //
  // Each "step" corresponds to revealing one node (and the connecting line(s)
  // from that node's children, if it's an internal node).

  var presentState = null;   // { steps, currentStep, autoPlay, autoPlayTimer, overlayEl, controlsHideTimer }

  // ---- Present mode: growing a moved phrase at its base position ----
  // When a tree contains EXACTLY ONE phrasal-movement chain that is SINGLE-HOP
  // (one trace + a mover that carries a subtree), the moved phrase is built at
  // its BASE position and then travels to its landing as one constituent,
  // which is what a derivation does and what a reader needs to see.
  //
  // The subtree is drawn inside the phantom — the layer already parked at the
  // base and already moved by a transform when the hop fires — so the phrase
  // and its children travel together for free. Its internal shape is the same
  // wherever it hangs, so the final coordinates shifted by (base - landing)
  // reproduce it exactly; no relayout is involved.
  //
  // WHAT THIS DOES NOT DO is make the rest of the tree give way. The base slot
  // was sized by a layout computed for the final state, where it holds nothing
  // but a small t, so a phrase of any size is drawn over whatever sits beside
  // it. An earlier attempt to fix that by laying the whole tree out in its base
  // state got as far as computing the coordinates and never applied them; see
  // computeBaseLayout for why finishing it is not a small change. What remains
  // of it here is the EXTENT of that base-state layout, which sizes the canvas
  // so the phrase drawn at the base has somewhere to be.
  //
  // baseLayout: {
  //   group,                    // the single phrasal chain's movement group
  //   moverId,                  // the mover copy's id
  //   traceId,                  // its single trace
  //   descIds / descOrderBottomUp,  // descendants, bottom-up reveal order
  //   baseBounds                // extent of the base-state tree (canvas sizing)
  // } | null when it doesn't apply (falls back to v148 behavior).
  var baseLayout = null;

