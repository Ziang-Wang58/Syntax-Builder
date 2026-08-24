  // ============================================================
  // Arrow popup — compact, dense layout
  // ============================================================
  // Opened by double-clicking a movement arrow (or a ghost arrow).
  // Layout strategy: keep one row per concept, drop the quickbtn row,
  // pack offsets into a single line. Header shows the group letter.
  // ONE PLACE THAT KNOWS WHAT ON LOOKS LIKE. The tokens decide the appearance;
  // this decides which element wears it, and it is a function because the
  // buttons that need it are built from script and were each doing it slightly
  // differently, or in the triangle case not at all.
  function setToggleState(el, on) {
    if (!el) return;
    el.classList.toggle('active', !!on);
    el.style.background = on ? 'var(--active-bg)' : '';
    el.style.color = on ? 'var(--active-ink)' : '';
    el.style.boxShadow = on ? 'var(--active-shadow)' : '';
  }

  function showArrowPopup(opts) {
    closeActivePopup();
    var group = opts.group;
    if (!group) return;
    if (!movementMeta[group]) movementMeta[group] = {};
    // WHICH HOP THIS WAS OPENED ON. A successive-cyclic chain is several
    // movements and its hops can be styled apart, so a change here writes to
    // the hop by default; the button below applies it to the whole chain.
    var link = (opts.link !== undefined && opts.link !== null && opts.link !== '')
      ? opts.link : null;
    var meta = link !== null ? getLinkMeta(group, link) : getMovementMeta(group);
    var prevSnap = JSON.stringify(movementMeta[group] || {});

    var popup = document.createElement('div');
    popup.className = 'popup arrow-popup';

    function btnGroup(name, currentVal, options) {
      var html = '<div class="arrow-popup-row"><div class="arrow-popup-row-label">' + name + '</div><div class="arrow-popup-buttons">';
      for (var i = 0; i < options.length; i++) {
        var key = options[i].key;
        var label = options[i].label;
        var active = (currentVal === key) ? ' active' : '';
        html += '<button type="button" class="arrow-popup-btn' + active + '" data-set="' + name + '" data-value="' + key + '">' + label + '</button>';
      }
      html += '</div></div>';
      return html;
    }

    var visibleBtnLabel = meta.arrowVisible ? t('arrow.hide') : t('arrow.show');
    var groupLabel = '<span style="font-family:var(--mono);color:var(--ink-soft);font-size:10px;">' + escapeXml(group) + '</span>';
    var atStartChecked = meta.arrowAtStart ? 'checked' : '';

    popup.innerHTML =
      '<div class="popup-banner">' + t('arrow.popup.banner') + ' (' + groupLabel + ')</div>' +
      btnGroup('shape', meta.arrowStyle, [
        { key: 'curve', label: t('view.arrowShape.curve') },
        { key: 'straight', label: t('view.arrowShape.straight') },
        { key: 'stepped', label: t('view.arrowShape.stepped') }
      ]) +
      btnGroup('line', meta.lineStyle, [
        { key: 'solid', label: t('view.lineStyle.solid') },
        { key: 'dashed', label: t('view.lineStyle.dashed') },
        { key: 'dotted', label: t('view.lineStyle.dotted') }
      ]) +
      // Width slider (compact)
      '<div class="arrow-popup-row">' +
        '<div class="arrow-popup-row-label">' + t('view.lineWidth') + '</div>' +
        '<input type="range" min="0.5" max="3" step="0.1" value="' + meta.lineWidth + '" data-slider="lineWidth" style="flex:1;" />' +
        '<span class="movement-popup-slider-value" data-readout="lineWidth">' + meta.lineWidth.toFixed(1) + '</span>' +
      '</div>' +
      // COLOUR, from the same six the labels and the annotations use. A tree
      // with three movements in it — a head raising, a rightward shift, a
      // wh-extraction — is read far more easily when the three are told apart
      // by colour than by subscript alone. It is per chain and it exports,
      // because it is part of what the tree says.
      colorSwatchRow('arrowcolor', meta.color, 'arrow.color') +
      // Arrow head shape: solid / hollow / dot / none
      btnGroup('head', meta.arrowHead, [
        { key: 'triangle', label: t('arrow.head.triangle') },
        { key: 'triangle-open', label: t('arrow.head.triangle-open') },
        { key: 'dot', label: t('arrow.head.dot') },
        { key: 'none', label: t('arrow.head.none') }
      ]) +
      // "also at start" — a checkbox-style row
      '<div class="arrow-popup-row arrow-popup-checkbox-row">' +
        '<label class="arrow-popup-checkbox-label">' +
          '<input type="checkbox" data-role="atStart" ' + atStartChecked + ' />' +
          '<span>' + t('arrow.atStart') + '</span>' +
        '</label>' +
      '</div>' +
      // Label section — separated by a thin divider
      '<div class="arrow-popup-row" style="border-top:0.5px solid var(--line);padding-top:8px;margin-top:4px;">' +
        '<div class="arrow-popup-row-label">' + t('arrow.label') + '</div>' +
        '<div class="rich-input movement-label-input" data-role="label" data-placeholder="Move / Agree / ..."></div>' +
      '</div>' +
      // Label size + offsets all on one row
      '<div class="arrow-popup-row arrow-popup-compact-row">' +
        '<div class="arrow-popup-row-label">' + t('movement.label.size') + '</div>' +
        '<input type="range" min="6" max="20" step="1" value="' + meta.labelFontSize + '" data-slider="labelFontSize" />' +
        '<span class="movement-popup-slider-value" data-readout="labelFontSize">' + meta.labelFontSize + '</span>' +
      '</div>' +
      '<div class="arrow-popup-row arrow-popup-compact-row">' +
        '<div class="arrow-popup-row-label">offset</div>' +
        '<span class="arrow-popup-mini-label">' + t('movement.label.offsetT') + '</span>' +
        '<input type="range" min="-1" max="1" step="0.05" value="' + meta.labelOffsetT + '" data-slider="labelOffsetT" />' +
        '<span class="arrow-popup-mini-label">' + t('movement.label.offsetN') + '</span>' +
        '<input type="range" min="-60" max="60" step="2" value="' + meta.labelOffsetN + '" data-slider="labelOffsetN" />' +
      '</div>' +
      // Action buttons row
      '<div class="arrow-popup-actions">' +
        '<button type="button" class="btn-secondary" data-role="toggle-visible">' + visibleBtnLabel + '</button>' +
        '<button type="button" class="btn-secondary" data-role="apply-chain" title="' + t('arrow.applyToChain') + '">' + t('arrow.applyToChain') + '</button>' +
        '<button type="button" class="btn-secondary" data-role="apply-all" title="' + t('arrow.applyToAll') + '">' + t('arrow.applyToAll') + '</button>' +
        '<button type="button" class="btn-secondary" data-role="reset">' + t('arrow.reset') + '</button>' +
      '</div>';

    canvasWrap.appendChild(popup);
    activePopup = popup;
    positionPopup(popup, opts.clientX, opts.clientY, 380);

    // Highlight the arrow being edited
    highlightMovementGroup(group);

    var labelDiv = popup.querySelector('[data-role="label"]');
    if (meta.label) labelDiv.innerHTML = meta.label;

    makeRichEditable(labelDiv, {
      onLiveChange: function() {
        var html = sanitizeRichHtml(labelDiv.innerHTML);
        setMovementMeta(group, 'label', html);
      },
      onEnter: function() { closeActivePopup(); },
      onEscape: function() { closeActivePopup(); }
    });

    // THE WHEEL REPORTS THROUGH input, NOT click. The preset swatches are spans
    // and arrive as clicks; the custom picker is a native colour input and its
    // value arrives as input, which this popup was not listening for — so
    // choosing from the wheel did nothing at all. The same omission the format
    // bar shipped with, in a second popup.
    //
    // The row is NOT rebuilt while the pointer is still inside the picker, for
    // the same reason it is not there: rebuilding destroys the input being
    // dragged. Only the selected mark moves.
    popup.addEventListener('input', function(ev) {
      var wheel = ev.target.closest('[data-role="wheel"]');
      if (!wheel) return;
      ev.stopPropagation();
      var wv = normalizeHexColor(wheel.value);
      if (link !== null) setLinkMeta(group, link, 'color', wv);
      else setMovementMeta(group, 'color', wv);
      markRowSelection(wheel.closest('[data-field]'), wv);
    });

    popup.addEventListener('click', function(ev) {
      // The same swatches the labels and the annotations use; the empty one
      // clears the chain back to the tree ink.
      var swatch = ev.target.closest('.node-color-chip');
      if (swatch) {
        ev.stopPropagation();
        var cv = swatch.getAttribute('data-color') || null;
        if (link !== null) setLinkMeta(group, link, 'color', cv);
        else setMovementMeta(group, 'color', cv);
        markRowSelection(swatch.closest('[data-field]'), cv);
        return;
      }
      var setBtn = ev.target.closest('[data-set]');
      if (setBtn) {
        ev.stopPropagation();
        var which = setBtn.getAttribute('data-set');
        var val = setBtn.getAttribute('data-value');
        var put = function(k, v) {
          if (link !== null) setLinkMeta(group, link, k, v);
          else setMovementMeta(group, k, v);
        };
        if (which === 'shape') put('arrowStyle', val);
        else if (which === 'line') put('lineStyle', val);
        else if (which === 'head') put('arrowHead', val);
        var row = setBtn.parentNode;
        var siblings = row.querySelectorAll('.arrow-popup-btn');
        for (var i = 0; i < siblings.length; i++) siblings[i].classList.remove('active');
        setBtn.classList.add('active');
        return;
      }
      var toggleBtn = ev.target.closest('[data-role="toggle-visible"]');
      if (toggleBtn) {
        ev.stopPropagation();
        var resolvedNow = getMovementMeta(group);
        setMovementMeta(group, 'arrowVisible', !resolvedNow.arrowVisible);
        var newResolved = getMovementMeta(group);
        toggleBtn.textContent = newResolved.arrowVisible ? t('arrow.hide') : t('arrow.show');
        return;
      }
      // APPLY TO THE WHOLE CHAIN: write this hop's settings as the chain values
      // and drop every hop's overrides, or the hops that had one would ignore
      // what was just asked for — a control that looks broken.
      var applyChainBtn = ev.target.closest('[data-role="apply-chain"]');
      if (applyChainBtn) {
        ev.stopPropagation();
        var cur = getLinkMeta(group, link);
        ['arrowStyle', 'lineStyle', 'lineWidth', 'arrowHead', 'arrowAtStart', 'color']
          .forEach(function(k) { setChainMeta(group, k, cur[k]); });
        return;
      }
      var applyAllBtn = ev.target.closest('[data-role="apply-all"]');
      if (applyAllBtn) {
        ev.stopPropagation();
        applyMovementMetaToAll(group);
        return;
      }
      var resetBtn = ev.target.closest('[data-role="reset"]');
      if (resetBtn) {
        ev.stopPropagation();
        movementMeta[group] = {};
        closeActivePopup();
        if (typeof render === 'function') render();
        return;
      }
    });

    // Checkbox: also at start
    var atStartCheckbox = popup.querySelector('[data-role="atStart"]');
    if (atStartCheckbox) {
      atStartCheckbox.addEventListener('change', function(ev) {
        ev.stopPropagation();
        setMovementMeta(group, 'arrowAtStart', atStartCheckbox.checked);
      });
      atStartCheckbox.addEventListener('mousedown', function(ev) { ev.stopPropagation(); });
    }

    // Slider handling
    var sliders = popup.querySelectorAll('[data-slider]');
    for (var s = 0; s < sliders.length; s++) {
      (function(slider) {
        var key = slider.getAttribute('data-slider');
        var readout = popup.querySelector('[data-readout="' + key + '"]');
        slider.addEventListener('input', function(ev) {
          ev.stopPropagation();
          var v = parseFloat(slider.value);
          if (key === 'labelFontSize' || key === 'labelOffsetN') v = Math.round(v);
          setMovementMeta(group, key, v);
          if (readout) {
            if (key === 'lineWidth') readout.textContent = v.toFixed(1);
            else if (key === 'labelOffsetT') readout.textContent = v.toFixed(2);
            else readout.textContent = v;
          }
        });
        slider.addEventListener('mousedown', function(ev) { ev.stopPropagation(); });
      })(sliders[s]);
    }

    popup._onClose = function() { clearMovementHighlight(); };
    popup._onCloseFinalize = function() {
      var newSnap = JSON.stringify(movementMeta[group] || {});
      if (prevSnap !== newSnap) snapshot();
    };

    attachPopupCloseGuards(popup);
  }

  // Apply the resolved settings of group `srcGroup` to every other movement
  // group AS PER-GROUP OVERRIDES (not as new globals — that would be too
  // aggressive). This means once you've configured one arrow nicely, you can
  // mirror it onto all others with one click.
  function applyMovementMetaToAll(srcGroup) {
    var src = getMovementMeta(srcGroup);
    var keys = Object.keys(nodes);
    var allGroups = {};
    for (var i = 0; i < keys.length; i++) {
      var n = nodes[keys[i]];
      if (n.movementGroup) allGroups[n.movementGroup] = true;
    }
    var groupList = Object.keys(allGroups);
    for (var g = 0; g < groupList.length; g++) {
      var gk = groupList[g];
      if (gk === srcGroup) continue;
      // Preserve per-arrow label (it's specific to each movement, don't overwrite).
      // Preserve label too — labels are usually distinct per movement.
      if (!movementMeta[gk]) movementMeta[gk] = {};
      var existingLabel = movementMeta[gk].label;
      movementMeta[gk].arrowVisible = src.arrowVisible;
      movementMeta[gk].arrowStyle = src.arrowStyle;
      movementMeta[gk].lineStyle = src.lineStyle;
      movementMeta[gk].lineWidth = src.lineWidth;
      movementMeta[gk].arrowHead = src.arrowHead;
      movementMeta[gk].arrowAtStart = src.arrowAtStart;
      movementMeta[gk].labelFontSize = src.labelFontSize;
      movementMeta[gk].labelOffsetT = src.labelOffsetT;
      movementMeta[gk].labelOffsetN = src.labelOffsetN;
      // keep the existing label
      if (existingLabel !== undefined) movementMeta[gk].label = existingLabel;
    }
    snapshot();
    render();
  }

  // ----- Highlight management for the currently-edited arrow -----
  var _highlightedGroup = null;
  function highlightMovementGroup(group) {
    _highlightedGroup = group;
    if (typeof render === 'function') render();
  }
  function clearMovementHighlight() {
    if (_highlightedGroup) {
      _highlightedGroup = null;
      if (typeof render === 'function') render();
    }
  }


  function selectAll(el) {
    var range = document.createRange();
    range.selectNodeContents(el);
    var sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }

