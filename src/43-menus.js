  document.getElementById('menuFile').addEventListener('click', function(e) {
    e.stopPropagation();
    if (activeMenu) {
      closeActiveMenu();
      return;
    }
    var menuItem = e.currentTarget;
    var rect = menuItem.getBoundingClientRect();
    var dropdown = document.createElement('div');
    dropdown.className = 'menu-dropdown';
    dropdown.style.left = rect.left + 'px';
    var noTree = hasDrawableTree() ? '' : ' disabled';
    dropdown.innerHTML =
      '<div class="menu-dropdown-item" data-action="new">' + t('file.new') + ' <span class="shortcut">' + fmtShortcut('Mod+Alt+N') + '</span></div>' +
      '<div class="menu-dropdown-divider"></div>' +
      '<div class="menu-dropdown-item" data-action="open">' + t('file.open') + ' <span class="shortcut">' + fmtShortcut('Mod+O') + '</span></div>' +
      '<div class="menu-dropdown-item" data-action="save">' + t('file.save') + ' <span class="shortcut">' + fmtShortcut('Mod+S') + '</span></div>' +
      '<div class="menu-dropdown-divider"></div>' +
      // Stepping through the folder, a section of its own under Open and Save.
      // The arrows are spelled as glyphs, which the shortcut renderer does not
      // know; the keys are caught in the keyboard handler under the same names.
      '<div class="menu-dropdown-item" data-action="prev-file">' + t('file.prevFile') + ' <span class="shortcut">' + (isMacPlatform() ? '\u2318\u2190' : 'Ctrl+\u2190') + '</span></div>' +
      '<div class="menu-dropdown-item" data-action="next-file">' + t('file.nextFile') + ' <span class="shortcut">' + (isMacPlatform() ? '\u2318\u2192' : 'Ctrl+\u2192') + '</span></div>' +
      '<div class="menu-dropdown-divider"></div>' +
      // AN EXPORT OF AN EMPTY CANVAS CANNOT WORK, and until now each of these
      // found that out after being clicked and then apologised in a notice.
      // Telling the reader beforehand costs one class.
      '<div class="menu-dropdown-item' + noTree + '" data-action="export-png">' + t('file.exportPNG') + '</div>' +
      '<div class="menu-dropdown-item' + noTree + '" data-action="export-jpeg">' + t('file.exportJPEG') + '</div>' +
      '<div class="menu-dropdown-item' + noTree + '" data-action="export-svg">' + t('file.exportSVG') + '</div>' +
      '<div class="menu-dropdown-item' + noTree + '" data-action="export-pdf">' + t('file.exportPDF') + '</div>' +
      '<div class="menu-dropdown-divider"></div>' +
      '<div class="menu-dropdown-item' + noTree + '" data-action="export-brackets">' + t('file.exportBrackets') + '</div>' +
      '<div class="menu-dropdown-item" data-action="import-brackets">' + t('file.importBrackets') + '</div>' +
      '<div class="menu-dropdown-divider"></div>' +
      '<div class="menu-dropdown-item" data-action="preferences">' + t('menu.preferences') + '</div>' +
      '<div class="menu-dropdown-item" data-action="theory-settings">' + t('menu.theorySettings') + '</div>';
    document.body.appendChild(dropdown);
    pruneHiddenFeatures(dropdown);
    activeMenu = dropdown;

    dropdown.addEventListener('click', function(ev) {
      if (ev.target.closest('[data-action="preferences"]')) {
        closeActiveMenu();
        showPreferencesDialog();
        return;
      }
      if (ev.target.closest('[data-action="theory-settings"]')) {
        closeActiveMenu();
        showSpecialLexiconDialog();
        return;
      }
      var target = ev.target.closest('[data-action]');
      if (!target) return;
      var action = target.getAttribute('data-action');
      closeActiveMenu();
      if (action === 'new') newDocument();
      else if (action === 'save') saveToFile();
      else if (action === 'open') document.getElementById('fileOpenInput').click();
      else if (action === 'prev-file') stepFileInFolder(-1);
      else if (action === 'next-file') stepFileInFolder(1);
      else if (action === 'export-png') exportPNG();
      else if (action === 'export-jpeg') exportJPEG();
      else if (action === 'export-svg') exportSVG();
      else if (action === 'export-pdf') exportPDF();
      else if (action === 'export-brackets') showBracketExportDialog();
      else if (action === 'import-brackets') showBracketImportDialog();
    });
    dropdown.addEventListener('mousedown', function(ev) { ev.stopPropagation(); });
  });

  document.getElementById('menuView').addEventListener('click', function(e) {
    e.stopPropagation();
    if (activeMenu) {
      closeActiveMenu();
      return;
    }
    var menuItem = e.currentTarget;
    var rect = menuItem.getBoundingClientRect();
    var dropdown = document.createElement('div');
    dropdown.className = 'menu-dropdown';
    dropdown.style.left = rect.left + 'px';
    dropdown.style.minWidth = '220px';

    function traceRow(styleKey) {
      var checked = (currentTraceStyle === styleKey);
      var checkmark = checked ? '✓' : '';
      return '<div class="menu-dropdown-item" data-trace-style="' + styleKey + '">' +
               '<span class="label-with-check">' +
                 '<span class="check">' + checkmark + '</span>' +
                 t('view.traceStyle.' + styleKey) +
               '</span>' +
             '</div>';
    }
    function shapeRow(key) {
      var checked = (arrowDefaults.arrowStyle === key);
      var checkmark = checked ? '✓' : '';
      return '<div class="menu-dropdown-item" data-arrow-shape="' + key + '">' +
               '<span class="label-with-check">' +
                 '<span class="check">' + checkmark + '</span>' +
                 t('view.arrowShape.' + key) +
               '</span>' +
             '</div>';
    }
    function lineRow(key) {
      var checked = (arrowDefaults.lineStyle === key);
      var checkmark = checked ? '✓' : '';
      return '<div class="menu-dropdown-item" data-line-style="' + key + '">' +
               '<span class="label-with-check">' +
                 '<span class="check">' + checkmark + '</span>' +
                 t('view.lineStyle.' + key) +
               '</span>' +
             '</div>';
    }

    var showArrowsCheck = arrowDefaults.arrowVisible ? '✓' : '';
    var showArrowsRow =
      '<div class="menu-dropdown-item" data-toggle="arrows-visible">' +
        '<span class="label-with-check">' +
          '<span class="check">' + showArrowsCheck + '</span>' +
          t('view.arrows.show') +
        '</span>' +
      '</div>';
    var showHiddenCheck = showHiddenArrows ? '✓' : '';
    var showHiddenRow =
      '<div class="menu-dropdown-item" data-toggle="show-hidden-arrows">' +
        '<span class="label-with-check">' +
          '<span class="check">' + showHiddenCheck + '</span>' +
          t('view.arrows.showHidden') +
        '</span>' +
      '</div>';

    function headRow(key) {
      var checked = (arrowDefaults.arrowHead === key);
      var checkmark = checked ? '✓' : '';
      return '<div class="menu-dropdown-item" data-arrow-head="' + key + '">' +
               '<span class="label-with-check">' +
                 '<span class="check">' + checkmark + '</span>' +
                 t('arrow.head.' + key) +
               '</span>' +
             '</div>';
    }

    function adjOrderRow(key) {
      var checked = (adjunctionOrder === key);
      var checkmark = checked ? '✓' : '';
      return '<div class="menu-dropdown-item" data-adj-order="' + key + '">' +
               '<span class="label-with-check">' +
                 '<span class="check">' + checkmark + '</span>' +
                 t('view.adjunctionOrder.' + key) +
               '</span>' +
             '</div>';
    }

    dropdown.innerHTML =
      '<div class="menu-dropdown-section">' + t('view.zoom') + '</div>' +
      '<div class="menu-dropdown-item" data-zoom="in">' + t('view.zoom.in') +
        ' <span class="shortcut">' + fmtShortcut('Mod+Plus') + '</span></div>' +
      '<div class="menu-dropdown-item" data-zoom="out">' + t('view.zoom.out') +
        ' <span class="shortcut">' + fmtShortcut('Mod+Minus') + '</span></div>' +
      '<div class="menu-dropdown-item" data-zoom="fit">' + t('view.zoom.fit') +
        ' <span class="shortcut">' + fmtShortcut('Mod+1') + '</span></div>' +
      '<div class="menu-dropdown-item" data-zoom="reset">' + t('view.zoom.reset') +
        ' <span class="shortcut">' + fmtShortcut('Mod+0') + '</span></div>' +
      '<div class="menu-dropdown-section">' + t('view.traceStyle') + '</div>' +
      traceRow('strikethrough') +
      traceRow('angle') +
      traceRow('t') +
      traceRow('grey') +
      traceRow('plain') +
      '<div class="menu-dropdown-divider"></div>' +
      '<div class="menu-dropdown-section">' + t('view.arrows') + '</div>' +
      showArrowsRow +
      showHiddenRow +
      '<div class="menu-dropdown-divider"></div>' +
      '<div class="menu-dropdown-section">' + t('view.arrowShape') + '</div>' +
      shapeRow('curve') +
      shapeRow('straight') +
      shapeRow('stepped') +
      '<div class="menu-dropdown-divider"></div>' +
      '<div class="menu-dropdown-section">' + t('view.lineStyle') + '</div>' +
      lineRow('solid') +
      lineRow('dashed') +
      lineRow('dotted') +
      '<div class="menu-dropdown-divider"></div>' +
      '<div class="menu-dropdown-section">' + t('arrow.head') + '</div>' +
      headRow('triangle') +
      headRow('triangle-open') +
      headRow('dot') +
      headRow('none') +
      '<div class="menu-dropdown-divider"></div>' +
      '<div class="menu-dropdown-section" data-section="line-width">' + t('view.lineWidth') + ' (' + arrowDefaults.lineWidth.toFixed(1) + 'px)</div>' +
      '<div class="menu-dropdown-slider-row">' +
        '<input type="range" class="menu-dropdown-slider" min="0.5" max="3" step="0.1" ' +
          'value="' + arrowDefaults.lineWidth + '" data-slider="line-width" />' +
      '</div>' +
      '<div class="menu-dropdown-divider"></div>' +
      '<div class="menu-dropdown-section">' + t('view.noticeSize') + '</div>' +
      '<div class="menu-dropdown-spacing-row">' +
        '<span class="menu-dropdown-spacing-label">' + t('view.noticeSize.label') + '</span>' +
        '<input type="range" class="menu-dropdown-slider" min="' + NOTICE_SIZE_MIN + '" max="' + NOTICE_SIZE_MAX + '" step="0.5" ' +
          'value="' + noticeSize + '" data-slider="notice-size" />' +
        '<span class="menu-dropdown-spacing-value" data-spacing-value="notice-size">' + noticeSize + 'px</span>' +
      '</div>' +
      '<div class="menu-dropdown-divider"></div>' +
      '<div class="menu-dropdown-section">' + t('view.spacing') + '</div>' +
      '<div class="menu-dropdown-spacing-row">' +
        '<span class="menu-dropdown-spacing-label">' + t('view.spacing.vertical') + '</span>' +
        '<input type="range" class="menu-dropdown-slider" min="' + LEVEL_GAP_MIN + '" max="' + LEVEL_GAP_MAX + '" step="1" ' +
          'value="' + LEVEL_GAP + '" data-slider="level-gap" />' +
        '<span class="menu-dropdown-spacing-value" data-spacing-value="level-gap">' + LEVEL_GAP + 'px</span>' +
      '</div>' +
      '<div class="menu-dropdown-spacing-row">' +
        '<span class="menu-dropdown-spacing-label">' + t('view.spacing.horizontal') + '</span>' +
        '<input type="range" class="menu-dropdown-slider" min="' + SIBLING_GAP_MIN + '" max="' + SIBLING_GAP_MAX + '" step="1" ' +
          'value="' + SIBLING_GAP + '" data-slider="sibling-gap" />' +
        '<span class="menu-dropdown-spacing-value" data-spacing-value="sibling-gap">' + SIBLING_GAP + 'px</span>' +
      '</div>' +
      '<div class="menu-dropdown-spacing-row">' +
        '<span class="menu-dropdown-spacing-label">' + t('view.spacing.compact') + '</span>' +
        '<input type="range" class="menu-dropdown-slider" min="' + BRANCH_DX_MIN + '" max="' + BRANCH_DX_MAX + '" step="2" ' +
          'value="' + BRANCH_DX + '" data-slider="branch-dx" />' +
        '<span class="menu-dropdown-spacing-value" data-spacing-value="branch-dx">' + BRANCH_DX + 'px</span>' +
      '</div>' +
      '<div class="menu-dropdown-spacing-row">' +
        '<span class="menu-dropdown-spacing-label">' + t('view.spacing.breathing') + '</span>' +
        '<input type="range" class="menu-dropdown-slider" min="' + SUBTREE_BREATHING_MIN + '" max="' + SUBTREE_BREATHING_MAX + '" step="5" ' +
          'value="' + SUBTREE_BREATHING + '" data-slider="subtree-breathing" />' +
        '<span class="menu-dropdown-spacing-value" data-spacing-value="subtree-breathing">' + SUBTREE_BREATHING + 'px</span>' +
      '</div>' +
      '<div class="menu-dropdown-presets-row">' +
        '<button type="button" class="menu-dropdown-preset-btn" data-spacing-preset="compact">' + t('view.spacing.preset.compact') + '</button>' +
        '<button type="button" class="menu-dropdown-preset-btn" data-spacing-preset="default">' + t('view.spacing.preset.default') + '</button>' +
        '<button type="button" class="menu-dropdown-preset-btn" data-spacing-preset="wide">' + t('view.spacing.preset.wide') + '</button>' +
        '<button type="button" class="menu-dropdown-preset-btn" data-spacing-preset="tall">' + t('view.spacing.preset.tall') + '</button>' +
      '</div>';

    document.body.appendChild(dropdown);
    pruneHiddenFeatures(dropdown);
    activeMenu = dropdown;

    // Live update slider — keep menu open while user drags
    var slider = dropdown.querySelector('[data-slider="line-width"]');
    if (slider) {
      var sliderLabel = dropdown.querySelector('[data-section="line-width"]');
      slider.addEventListener('input', function(ev) {
        ev.stopPropagation();
        var v = parseFloat(slider.value);
        arrowDefaults.lineWidth = v;
        if (sliderLabel) sliderLabel.textContent = t('view.lineWidth') + ' (' + v.toFixed(1) + 'px)';
        if (typeof render === 'function') render();
      });
      slider.addEventListener('change', function(ev) {
        ev.stopPropagation();
        saveArrowDefaults();
      });
      slider.addEventListener('mousedown', function(ev) { ev.stopPropagation(); });
      slider.addEventListener('click', function(ev) { ev.stopPropagation(); });
    }

    var noticeSlider = dropdown.querySelector('[data-slider="notice-size"]');
    var noticeValueEl = dropdown.querySelector('[data-spacing-value="notice-size"]');
    if (noticeSlider) {
      noticeSlider.addEventListener('input', function(ev) {
        ev.stopPropagation();
        var v = parseFloat(noticeSlider.value);
        if (noticeValueEl) noticeValueEl.textContent = v + 'px';
        setNoticeSize(v);
      });
      noticeSlider.addEventListener('mousedown', function(ev) { ev.stopPropagation(); });
      noticeSlider.addEventListener('click', function(ev) { ev.stopPropagation(); });
    }

    // Tree spacing sliders (level-gap = vertical, sibling-gap = horizontal)
    var levelSlider = dropdown.querySelector('[data-slider="level-gap"]');
    var siblingSlider = dropdown.querySelector('[data-slider="sibling-gap"]');
    var levelValueEl = dropdown.querySelector('[data-spacing-value="level-gap"]');
    var siblingValueEl = dropdown.querySelector('[data-spacing-value="sibling-gap"]');
    if (levelSlider) {
      levelSlider.addEventListener('input', function(ev) {
        ev.stopPropagation();
        var v = parseInt(levelSlider.value, 10);
        if (levelValueEl) levelValueEl.textContent = v + 'px';
        setLevelGap(v);
      });
      levelSlider.addEventListener('mousedown', function(ev) { ev.stopPropagation(); });
      levelSlider.addEventListener('click', function(ev) { ev.stopPropagation(); });
    }
    if (siblingSlider) {
      siblingSlider.addEventListener('input', function(ev) {
        ev.stopPropagation();
        var v = parseInt(siblingSlider.value, 10);
        if (siblingValueEl) siblingValueEl.textContent = v + 'px';
        setSiblingGap(v);
      });
      siblingSlider.addEventListener('mousedown', function(ev) { ev.stopPropagation(); });
      siblingSlider.addEventListener('click', function(ev) { ev.stopPropagation(); });
    }
    var compactSlider = dropdown.querySelector('[data-slider="branch-dx"]');
    var compactValueEl = dropdown.querySelector('[data-spacing-value="branch-dx"]');
    if (compactSlider) {
      compactSlider.addEventListener('input', function(ev) {
        ev.stopPropagation();
        var v = parseInt(compactSlider.value, 10);
        if (compactValueEl) compactValueEl.textContent = v + 'px';
        setBranchDx(v);
      });
      compactSlider.addEventListener('mousedown', function(ev) { ev.stopPropagation(); });
      compactSlider.addEventListener('click', function(ev) { ev.stopPropagation(); });
    }
    var breathSlider = dropdown.querySelector('[data-slider="subtree-breathing"]');
    var breathValueEl = dropdown.querySelector('[data-spacing-value="subtree-breathing"]');
    if (breathSlider) {
      breathSlider.addEventListener('input', function(ev) {
        ev.stopPropagation();
        var v = parseInt(breathSlider.value, 10);
        if (breathValueEl) breathValueEl.textContent = v + 'px';
        setSubtreeBreathing(v);
      });
      breathSlider.addEventListener('mousedown', function(ev) { ev.stopPropagation(); });
      breathSlider.addEventListener('click', function(ev) { ev.stopPropagation(); });
    }
    // Preset buttons
    var presetBtns = dropdown.querySelectorAll('[data-spacing-preset]');
    for (var pi = 0; pi < presetBtns.length; pi++) {
      (function(btn) {
        btn.addEventListener('mousedown', function(ev) { ev.stopPropagation(); });
        btn.addEventListener('click', function(ev) {
          ev.stopPropagation();
          var preset = btn.getAttribute('data-spacing-preset');
          applyTreeSpacingPreset(preset);
          // Sync slider values to reflect new SIBLING_GAP/LEVEL_GAP
          if (levelSlider) levelSlider.value = LEVEL_GAP;
          if (siblingSlider) siblingSlider.value = SIBLING_GAP;
          if (levelValueEl) levelValueEl.textContent = LEVEL_GAP + 'px';
          if (siblingValueEl) siblingValueEl.textContent = SIBLING_GAP + 'px';
        });
      })(presetBtns[pi]);
    }

    dropdown.addEventListener('click', function(ev) {
      var zt = ev.target.closest('[data-zoom]');
      if (zt) {
        closeActiveMenu();
        var k = zt.getAttribute('data-zoom');
        if (k === 'in') zoomStep(1);
        else if (k === 'out') zoomStep(-1);
        else if (k === 'fit') zoomToFit();
        else setZoom(1);
        return;
      }
      var traceTarget = ev.target.closest('[data-trace-style]');
      if (traceTarget) {
        var ts = traceTarget.getAttribute('data-trace-style');
        closeActiveMenu();
        setTraceStyle(ts);
        return;
      }
      var shapeTarget = ev.target.closest('[data-arrow-shape]');
      if (shapeTarget) {
        var sh = shapeTarget.getAttribute('data-arrow-shape');
        closeActiveMenu();
        setArrowDefault('arrowStyle', sh);
        return;
      }
      var lineTarget = ev.target.closest('[data-line-style]');
      if (lineTarget) {
        var ls = lineTarget.getAttribute('data-line-style');
        closeActiveMenu();
        setArrowDefault('lineStyle', ls);
        return;
      }
      var headTarget = ev.target.closest('[data-arrow-head]');
      if (headTarget) {
        var hd = headTarget.getAttribute('data-arrow-head');
        closeActiveMenu();
        setArrowDefault('arrowHead', hd);
        return;
      }
      var adjTarget = ev.target.closest('[data-adj-order]');
      if (adjTarget) {
        var ao = adjTarget.getAttribute('data-adj-order');
        closeActiveMenu();
        setAdjunctionOrder(ao);
        return;
      }
      var toggleTarget = ev.target.closest('[data-toggle]');
      if (toggleTarget) {
        var which = toggleTarget.getAttribute('data-toggle');
        if (which === 'arrows-visible') {
          closeActiveMenu();
          setArrowDefault('arrowVisible', !arrowDefaults.arrowVisible);
          return;
        }
        if (which === 'show-hidden-arrows') {
          closeActiveMenu();
          setShowHiddenArrows(!showHiddenArrows);
          return;
        }
        if (which === 'present-anim') {
          closeActiveMenu();
          setPresentMovementAnim(!presentMovementAnimEnabled());
          return;
        }
      }
    });
    dropdown.addEventListener('mousedown', function(ev) { ev.stopPropagation(); });
  });

  // ============================================================
  // Tree menu — settings about tree structure (Adjunction order, etc.)
  // ============================================================
  // ============================================================
  // Edit menu — subtree copy/paste, etc.
  // ============================================================
  document.getElementById('menuEdit').addEventListener('click', function(e) {
    e.stopPropagation();
    if (activeMenu) { closeActiveMenu(); return; }
    var menuItem = e.currentTarget;
    var rect = menuItem.getBoundingClientRect();
    var dropdown = document.createElement('div');
    dropdown.className = 'menu-dropdown menu-has-submenus';
    dropdown.style.left = rect.left + 'px';
    dropdown.style.minWidth = '260px';

    // WHAT CAN BE DONE RIGHT NOW is decided here, once, and drawn greyed
    // otherwise: an item that does nothing when clicked is worse than one
    // that says why it cannot.
    var sel = (selectedIds.length === 1) ? nodes[selectedIds[0]] : null;
    var canUndo = historyIndex > 0;
    var canRedo = historyIndex < editHistory.length - 1;
    var canCopy = (selectedAnnotationIds.length > 0) || (selectedIds.length === 1);
    var canPaste = (annotationClipboard !== null) || (subtreeClipboard !== null);
    var canDelete = !!sel;
    var selParent = sel && sel.parentId !== null && sel.parentId !== undefined ? nodes[sel.parentId] : null;
    var canSwap = !!sel && ((sel.children && sel.children.length === 2) || (selParent && selParent.children.length === 2));
    var canCollapse = !!sel && !!sel.children && sel.children.length > 0;
    // Greyed says it cannot act; the label need not say why.
    var copyLabel = t('edit.copy');
    var pasteLabel = t('edit.paste');
    var modKey = (navigator.platform.indexOf('Mac') >= 0) ? '\u2318' : 'Ctrl';

    function item(action, label, enabled, shortcut) {
      return '<div class="menu-dropdown-item' + (enabled ? '' : ' disabled') + '" data-edit-action="' + action + '">' +
        '<span style="display:flex;justify-content:space-between;width:100%;">' +
          '<span>' + label + '</span>' +
          (shortcut ? '<span class="shortcut">' + shortcut + '</span>' : '') +
        '</span>' +
      '</div>';
    }
    function section(key) { return '<div class="menu-dropdown-section">' + t(key) + '</div>'; }
    // A group of related rewrites folds into a submenu: the item names the
    // group, the submenu holds the choices, and the choices carry the
    // actions. Items in a submenu are drawn by item(), so every one of them
    // is caught by the same handler as the rest of the menu.
    function sub(labelKey, inner) {
      return '<div class="menu-dropdown-item has-submenu">' +
        '<span>' + t(labelKey) + '</span><span class="menu-submenu-caret">\u25B8</span>' +
        '<div class="menu-submenu">' + inner + '</div>' +
      '</div>';
    }

    dropdown.innerHTML =
      item('undo', t('edit.undo'), canUndo, modKey + '+Z') +
      item('redo', t('edit.redo'), canRedo, modKey + '+Y') +
      '<div class="menu-dropdown-divider"></div>' +
      item('copy', copyLabel, canCopy, modKey + '+C') +
      item('paste', pasteLabel, canPaste, modKey + '+V') +
      item('delete', t('edit.deleteSubtree'), canDelete, 'Del') +
      item('swap', t('edit.swap'), canSwap) +
      item('collapse', t('edit.collapse'), canCollapse) +
      // WHOLE-TREE REWRITES. Notation first: the same course reads I in one
      // handout and T in the next, and a student pastes whichever the
      // handout had. Then the cleanup a teacher does to make an exercise.
      section('edit.section.notation') +
      sub('edit.cat',
        item('cat-i-to-t', t('edit.cat.iToT'), true) +
        item('cat-t-to-i', t('edit.cat.tToI'), true)) +
      sub('edit.bar',
        item('bar-prime', t('edit.bar.prime'), true) +
        item('bar-ascii', t('edit.bar.ascii'), true)) +
      sub('edit.zero',
        item('zero-none', t('edit.zero.none'), true) +
        item('zero-sup', t('edit.zero.sup'), true) +
        item('zero-degree', t('edit.zero.degree'), true) +
        item('zero-digit', t('edit.zero.digit'), true)) +
      section('edit.section.cleanup') +
      item('clear', t('edit.clear'), true) +
      item('renumber', t('edit.renumber'), true);

    document.body.appendChild(dropdown);
    pruneHiddenFeatures(dropdown);
    activeMenu = dropdown;
    var top_e = rect.bottom + 4;
    var maxBottom_e = window.innerHeight - 24;
    if (top_e + dropdown.offsetHeight > maxBottom_e) top_e = Math.max(8, maxBottom_e - dropdown.offsetHeight);
    dropdown.style.top = top_e + 'px';

    dropdown.addEventListener('click', function(ev) {
      // A click on the group item opens its submenu, for a pointer that
      // cannot hover; the menu stays up.
      var group = ev.target.closest('.has-submenu');
      if (group && !ev.target.closest('.menu-submenu')) { ev.stopPropagation(); group.classList.toggle('is-open'); return; }
      var actTarget = ev.target.closest('[data-edit-action]');
      if (!actTarget || actTarget.classList.contains('disabled')) return;
      var act = actTarget.getAttribute('data-edit-action');
      closeActiveMenu();
      var changed = null;
      if (act === 'undo') undo();
      else if (act === 'redo') redo();
      else if (act === 'copy') {
        if (selectedAnnotationIds.length > 0) copySelectedAnnotationsToClipboard();
        else if (selectedIds.length === 1) copySubtreeToClipboard(selectedIds[0]);
      } else if (act === 'paste') {
        if (lastClipboardKind === 'annotation' && annotationClipboard) pasteAnnotationFromClipboard();
        else if (lastClipboardKind === 'subtree' && subtreeClipboard) pasteSubtreeFromClipboard();
      } else if (act === 'delete') {
        if (sel) { if (sel.isStashRoot) deleteStashSubtree(sel.id); else deleteSubtreeFromTree(sel.id); }
      } else if (act === 'swap') {
        // The selected node with its sister; or, when it is the parent of
        // two, its own two daughters.
        if (sel && sel.children && sel.children.length === 2) swapChildren(sel.id);
        else if (selParent) swapChildren(selParent.id);
      } else if (act === 'collapse') {
        if (sel) toggleCollapse(sel.id);
      } else if (act === 'cat-i-to-t') changed = renameCategoryAcrossTree('I', 'T');
      else if (act === 'cat-t-to-i') changed = renameCategoryAcrossTree('T', 'I');
      else if (act === 'bar-prime') changed = setBarMarkStyleAcrossTree('prime');
      else if (act === 'bar-ascii') changed = setBarMarkStyleAcrossTree('ascii');
      else if (act === 'zero-none') changed = setZeroMarkStyleAcrossTree('none');
      else if (act === 'zero-sup') changed = setZeroMarkStyleAcrossTree('sup');
      else if (act === 'zero-degree') changed = setZeroMarkStyleAcrossTree('degree');
      else if (act === 'zero-digit') changed = setZeroMarkStyleAcrossTree('digit');
      else if (act === 'clear') showClearAnnotationsDialog();
      else if (act === 'renumber') changed = renumberIndicesAcrossTree();
      if (changed !== null) showNotice(t('edit.batch.done', { n: changed }));
    });
    dropdown.addEventListener('mousedown', function(ev) { ev.stopPropagation(); });
  });

  document.getElementById('menuTree').addEventListener('click', function(e) {
    e.stopPropagation();
    if (activeMenu) { closeActiveMenu(); return; }
    var menuItem = e.currentTarget;
    var rect = menuItem.getBoundingClientRect();
    var dropdown = document.createElement('div');
    dropdown.className = 'menu-dropdown';
    dropdown.style.left = rect.left + 'px';
    dropdown.style.minWidth = '180px';

    function adjOrderRow(key) {
      var checked = (adjunctionOrder === key);
      var checkmark = checked ? '✓' : '';
      return '<div class="menu-dropdown-item" data-adj-order="' + key + '">' +
               '<span class="label-with-check">' +
                 '<span class="check">' + checkmark + '</span>' +
                 t('view.adjunctionOrder.' + key) +
               '</span>' +
             '</div>';
    }

    dropdown.innerHTML =
      '<div class="menu-dropdown-section">' + t('view.adjunctionOrder') + '</div>' +
      adjOrderRow('mover-left') +
      adjOrderRow('target-left') +
      '<div class="menu-dropdown-divider"></div>' +
      '<div class="menu-dropdown-section">' + t('tree.projection') + '</div>' +
      '<div class="menu-dropdown-item" data-projection-mode="x-bar">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (projectionMode === 'x-bar' ? '✓' : '') + '</span>' +
          t('tree.projection.xbar') +
        '</span>' +
      '</div>' +
      '<div class="menu-dropdown-item" data-projection-mode="x-bar-nvp">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (projectionMode === 'x-bar-nvp' ? '✓' : '') + '</span>' +
          t('tree.projection.xbarNvp') +
        '</span>' +
      '</div>' +
      '<div class="menu-dropdown-item" data-projection-mode="bare">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (projectionMode === 'bare' ? '✓' : '') + '</span>' +
          t('tree.projection.bare') +
        '</span>' +
      '</div>' +

      '<div class="menu-dropdown-divider"></div>' +
      '<div class="menu-dropdown-section">' + t('tree.collapse') + '</div>' +
      '<div class="menu-dropdown-item" data-toggle="collapse-hide-silent">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (collapseHideSilent ? '✓' : '') + '</span>' +
          t('tree.collapse.hideSilent') +
        '</span>' +
      '</div>';

    document.body.appendChild(dropdown);
    pruneHiddenFeatures(dropdown);
    activeMenu = dropdown;
    var top = rect.bottom + 4;
    var maxBottom = window.innerHeight - 24;
    if (top + dropdown.offsetHeight > maxBottom) top = Math.max(8, maxBottom - dropdown.offsetHeight);
    dropdown.style.top = top + 'px';

    dropdown.addEventListener('click', function(ev) {
      var adjTarget = ev.target.closest('[data-adj-order]');
      if (adjTarget) {
        var ao = adjTarget.getAttribute('data-adj-order');
        closeActiveMenu();
        setAdjunctionOrder(ao);
        return;
      }
      var projTarget = ev.target.closest('[data-projection-mode]');
      if (projTarget) {
        var mode = projTarget.getAttribute('data-projection-mode');
        closeActiveMenu();
        setProjectionMode(mode);
        return;
      }
      var hideSilentTarget = ev.target.closest('[data-toggle="collapse-hide-silent"]');
      if (hideSilentTarget) {
        closeActiveMenu();
        setCollapseHideSilent(!collapseHideSilent);
        return;
      }
    });
    dropdown.addEventListener('mousedown', function(ev) { ev.stopPropagation(); });
  });

  // ============================================================
  // Annotation menu — add/manage annotations on the canvas
  // ============================================================
  document.getElementById('menuAnnotation').addEventListener('click', function(e) {
    e.stopPropagation();
    if (activeMenu) { closeActiveMenu(); return; }
    var menuItem = e.currentTarget;
    var rect = menuItem.getBoundingClientRect();
    var dropdown = document.createElement('div');
    dropdown.className = 'menu-dropdown';
    dropdown.style.left = rect.left + 'px';
    dropdown.style.minWidth = '220px';

    var canDelete = (selectedAnnotationIds.length > 0);
    var deleteLabel = canDelete ? t('menu.annotation.delete') : t('menu.annotation.delete.disabled');
    var modKey = (navigator.platform.indexOf('Mac') >= 0) ? '⌘' : 'Ctrl';

    // Arrange row state — enabled when an annotation is selected AND
    // there's a neighbour in that direction.
    var canArrFront = canArrangeAnnotation(selectedAnnotationIds[0], 'front');
    var canArrFwd   = canArrangeAnnotation(selectedAnnotationIds[0], 'forward');
    var canArrBwd   = canArrangeAnnotation(selectedAnnotationIds[0], 'backward');
    var canArrBack  = canArrangeAnnotation(selectedAnnotationIds[0], 'back');

    function arrItem(label, action, enabled, shortcut) {
      return '<div class="menu-dropdown-item' + (enabled ? '' : ' disabled') +
             '" data-ann-action="' + action + '">' +
               '<span style="display:flex;justify-content:space-between;width:100%;">' +
                 '<span>' + label + '</span>' +
                 (shortcut ? '<span class="shortcut">' + shortcut + '</span>' : '') +
               '</span>' +
             '</div>';
    }

    dropdown.innerHTML =
      '<div class="menu-dropdown-item" data-ann-action="add-text">' +
        '<span style="display:inline-block;width:18px;text-align:center;font-family:var(--tree-serif);opacity:0.6;">T</span>' +
        '<span style="margin-left:6px;">' + t('menu.annotation.add.text') + '</span>' +
      '</div>' +
      '<div class="menu-dropdown-item" data-ann-action="add-brace">' +
        '<span style="display:inline-block;width:18px;text-align:center;font-family:var(--tree-serif);opacity:0.6;">}</span>' +
        '<span style="margin-left:6px;">' + t('menu.annotation.add.brace') + '</span>' +
      '</div>' +
      '<div class="menu-dropdown-item" data-ann-action="add-ellipse">' +
        '<span style="display:inline-block;width:18px;text-align:center;font-family:var(--tree-serif);opacity:0.6;">◯</span>' +
        '<span style="margin-left:6px;">' + t('menu.annotation.add.ellipse') + '</span>' +
      '</div>' +
      '<div class="menu-dropdown-item" data-ann-action="add-rectangle">' +
        '<span style="display:inline-block;width:18px;text-align:center;font-family:var(--tree-serif);opacity:0.6;">▢</span>' +
        '<span style="margin-left:6px;">' + t('menu.annotation.add.rectangle') + '</span>' +
      '</div>' +
      '<div class="menu-dropdown-item" data-ann-action="add-arrow">' +
        '<span style="display:inline-block;width:18px;text-align:center;font-family:var(--tree-serif);opacity:0.6;">→</span>' +
        '<span style="margin-left:6px;">' + t('menu.annotation.add.arrow') + '</span>' +
      '</div>' +
      '<div class="menu-dropdown-item" data-ann-action="add-line">' +
        '<span style="display:inline-block;width:18px;text-align:center;font-family:var(--tree-serif);opacity:0.6;">╱</span>' +
        '<span style="margin-left:6px;">' + t('menu.annotation.add.line') + '</span>' +
      '</div>' +
      '<div class="menu-dropdown-divider"></div>' +
      arrItem(t('menu.annotation.arrange.front'),    'arrange-front',    canArrFront, modKey + '+⇧+]') +
      arrItem(t('menu.annotation.arrange.forward'),  'arrange-forward',  canArrFwd,   modKey + '+]') +
      arrItem(t('menu.annotation.arrange.backward'), 'arrange-backward', canArrBwd,   modKey + '+[') +
      arrItem(t('menu.annotation.arrange.back'),     'arrange-back',     canArrBack,  modKey + '+⇧+[') +
      '<div class="menu-dropdown-divider"></div>' +
      '<div class="menu-dropdown-item" data-ann-action="toggle-snap">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (snapEnabled ? '✓' : '') + '</span>' +
          t('annotation.snap') +
        '</span>' +
      '</div>' +
      '<div class="menu-dropdown-divider"></div>' +
      '<div class="menu-dropdown-item' + (canDelete ? ' danger' : ' disabled') + '" data-ann-action="delete">' +
        '<span>' + deleteLabel + '</span>' +
      '</div>';

    document.body.appendChild(dropdown);
    pruneHiddenFeatures(dropdown);
    activeMenu = dropdown;
    var topA = rect.bottom + 4;
    var maxBottomA = window.innerHeight - 24;
    if (topA + dropdown.offsetHeight > maxBottomA) topA = Math.max(8, maxBottomA - dropdown.offsetHeight);
    dropdown.style.top = topA + 'px';

    dropdown.addEventListener('click', function(ev) {
      var actTarget = ev.target.closest('[data-ann-action]');
      if (actTarget && !actTarget.classList.contains('disabled')) {
        var act = actTarget.getAttribute('data-ann-action');
        closeActiveMenu();
        if (act === 'add-text') armAnnotationTool('text');
        else if (act === 'add-brace') armAnnotationTool('brace');
        else if (act === 'add-ellipse') armAnnotationTool('ellipse');
        else if (act === 'add-rectangle') armAnnotationTool('rectangle');
        else if (act === 'add-arrow') armAnnotationTool('arrow');
        else if (act === 'add-line') armAnnotationTool('line');
        else if (act === 'delete' && selectedAnnotationIds.length > 0) {
          deleteSelectedAnnotations();
        }
        else if (act === 'arrange-front')    arrangeAnnotation(selectedAnnotationIds[0], 'front');
        else if (act === 'arrange-forward')  arrangeAnnotation(selectedAnnotationIds[0], 'forward');
        else if (act === 'arrange-backward') arrangeAnnotation(selectedAnnotationIds[0], 'backward');
        else if (act === 'arrange-back')     arrangeAnnotation(selectedAnnotationIds[0], 'back');
        else if (act === 'toggle-snap') {
          snapEnabled = !snapEnabled;
          try { localStorage.setItem(SNAP_ENABLED_KEY, snapEnabled ? '1' : '0'); } catch (err) {}
        }
      }
    });
    dropdown.addEventListener('mousedown', function(ev) { ev.stopPropagation(); });
  });

  // ============================================================
  // Animation menu — settings related to motion / playback
  // ============================================================
  document.getElementById('menuAnimation').addEventListener('click', function(e) {
    e.stopPropagation();
    if (activeMenu) { closeActiveMenu(); return; }
    var menuItem = e.currentTarget;
    var rect = menuItem.getBoundingClientRect();
    var dropdown = document.createElement('div');
    dropdown.className = 'menu-dropdown';
    dropdown.style.left = rect.left + 'px';
    dropdown.style.minWidth = '260px';

    function animItem(key, on, label) {
      return '<div class="menu-dropdown-item" data-toggle="' + key + '">' +
               '<span class="label-with-check">' +
                 '<span class="check">' + (on ? '✓' : '') + '</span>' + label +
               '</span>' +
             '</div>';
    }
    var fw = presentFramework();
    dropdown.innerHTML =
      '<div class="menu-dropdown-section">' + t('anim.framework') + '</div>' +
      animItem('present-fw-gb', fw === 'gb', t('anim.framework.gb')) +
      animItem('present-fw-mp', fw === 'mp', t('anim.framework.mp')) +
      '<div class="menu-dropdown-divider"></div>' +
      '<div class="menu-dropdown-section">' + t('anim.mode') + '</div>' +
      animItem('present-anim', presentMovementAnimEnabled(), t('view.presentAnim')) +
      animItem('present-captions', presentCaptionsEnabled(), t('anim.captions')) +
      animItem('present-string', presentStringEnabled(), t('anim.string')) +
      animItem('present-verdicts', presentVerdictsEnabled(), t('anim.verdicts')) +
      '<div class="menu-dropdown-divider"></div>' +
      '<div class="menu-dropdown-section">' + t('anim.caption.section') + '</div>' +
      animItem('present-cap-bottom', presentCaptionLayout() === 'bottom', t('anim.caption.bottom')) +
      animItem('present-cap-side', presentCaptionLayout() === 'side', t('anim.caption.side')) +
      animItem('present-cap-float', presentCaptionLayout() === 'float', t('anim.caption.float'));

    document.body.appendChild(dropdown);
    pruneHiddenFeatures(dropdown);
    activeMenu = dropdown;
    var top2 = rect.bottom + 4;
    var maxBottom2 = window.innerHeight - 24;
    if (top2 + dropdown.offsetHeight > maxBottom2) top2 = Math.max(8, maxBottom2 - dropdown.offsetHeight);
    dropdown.style.top = top2 + 'px';

    dropdown.addEventListener('click', function(ev) {
      var toggleTarget = ev.target.closest('[data-toggle]');
      if (!toggleTarget) return;
      var which = toggleTarget.getAttribute('data-toggle');
      closeActiveMenu();
      var fwBefore = presentFramework();
      if (which === 'present-anim') setPresentMovementAnim(!presentMovementAnimEnabled());
      else if (which === 'present-fw-gb') setPresentFramework('gb');
      else if (which === 'present-fw-mp') setPresentFramework('mp');
      else if (which === 'present-captions') setPresentCaptions(!presentCaptionsEnabled());
      else if (which === 'present-string') setPresentString(!presentStringEnabled());
      else if (which === 'present-verdicts') setPresentVerdicts(!presentVerdictsEnabled());
      else if (which === 'present-cap-bottom') setPresentCaptionLayout('bottom');
      else if (which === 'present-cap-side') setPresentCaptionLayout('side');
      else if (which === 'present-cap-float') setPresentCaptionLayout('float');
      // The steps were computed under the framework in force when the
      // presentation began; a new framework means a new presentation.
      if (presentState && presentFramework() !== fwBefore) { exitPresent(); enterPresent(); return; }
      // A switch changed while presenting takes effect at once: the layout
      // is re-applied (and re-measured), then the caption redrawn.
      if (presentState) applyPresentCaptionLayout();
      if (presentState) updatePresentCaption();
    });
    dropdown.addEventListener('mousedown', function(ev) { ev.stopPropagation(); });
  });

  // ============================================================
  // Binding menu — Binding Theory (Conditions A/B/C) settings
  // ============================================================
  // Help menu — a plain dialog, no dropdown.
  document.getElementById('menuHelp').addEventListener('click', function(e) {
    e.stopPropagation();
    if (activeMenu) closeActiveMenu();
    showHelpDialog();
  });

  // MOVEMENT menu. Constraints on the SHAPE OF A CHAIN live here, not under
  // Binding: whether a chain may pass from an A-bar position back into an
  // A-position has nothing to do with where a nominal may be bound. It is also
  // where the locality constraints belong when they arrive — Subjacency, the
  // islands, the ECP — none of which would sit comfortably under Binding
  // either. Animation stays separate: that governs how a derivation is SHOWN,
  // this governs whether it is well formed.
  document.getElementById('menuMovement').addEventListener('click', function(e) {
    e.stopPropagation();
    if (activeMenu) { closeActiveMenu(); return; }
    var menuItem = e.currentTarget;
    var rect = menuItem.getBoundingClientRect();
    var dropdown = document.createElement('div');
    dropdown.className = 'menu-dropdown';
    dropdown.style.left = rect.left + 'px';
    dropdown.style.minWidth = '240px';
    dropdown.innerHTML =
      '<div class="menu-dropdown-section">' + t('menu.movement.lf.section') + '</div>' +
      '<div class="menu-dropdown-item' + (lfMode ? ' is-inactive' : '') + '" data-action="enter-lf">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (lfMode ? '\u2713' : '') + '</span>' +
          t(lfMode ? 'menu.movement.lf.on' : 'menu.movement.lf.enter') +
        '</span>' +
      '</div>' +
      '<div class="menu-dropdown-divider"></div>' +
      '<div class="menu-dropdown-section">' + t('menu.movement.framework') + '</div>' +
      '<div class="menu-dropdown-item" data-framework="bounding">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (localityFramework === 'bounding' ? '\u2713' : '') + '</span>' +
          t('menu.movement.framework.bounding') +
        '</span>' +
      '</div>' +
      '<div class="menu-dropdown-item" data-framework="barriers">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (localityFramework === 'barriers' ? '\u2713' : '') + '</span>' +
          t('menu.movement.framework.barriers') +
        '</span>' +
      '</div>' +
      '<div class="menu-dropdown-divider"></div>' +
      '<div class="menu-dropdown-section">' + t('menu.movement.locality.section') + '</div>' +
      '<div class="menu-dropdown-item" data-toggle="island-check">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (islandCheckEnabled ? '✓' : '') + '</span>' +
          t('menu.movement.islandCheck') +
        '</span>' +
      '</div>' +
      '<div class="menu-dropdown-item menu-dropdown-sub' + (islandCheckEnabled ? '' : ' is-inactive') + '" data-toggle="subjacency-check">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (subjacencyCheckEnabled ? '\u2713' : '') + '</span>' +
          t('menu.movement.subjacencyCheck') +
        '</span>' +
      '</div>' +
      // THE SAME SWITCH AS THE ONE UNDER PRINCIPLES BELOW, shown twice on
      // purpose. The ECP is one of the three accounts of an island and belongs
      // in this list; it also rules out super-raising, where there is no island
      // at all, and belongs outside it. Two entries, one flag, one setter —
      // the arrangement the language control already uses. Two entries that
      // each kept their own state would be far worse than one awkward place.
      //
      // Greyed with its siblings when islands are off, which is accurate: what
      // is inactive then is its part in explaining islands, not the principle,
      // and the entry below stays live to say so.
      '<div class="menu-dropdown-item menu-dropdown-sub' + (islandCheckEnabled ? '' : ' is-inactive') + '" data-toggle="ecp-check">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (ecpCheckEnabled ? '\u2713' : '') + '</span>' +
          t('menu.movement.ecpCheck') +
        '</span>' +
      '</div>' +
      // GREYED UNDER BARRIERS, WHERE IT DOES NOT RUN. The Blocking Category
      // recaptures the CED, so checkCED returns nothing in that framework — and
      // a switch still showing a tick would say the check is on when it cannot
      // report. Greyed rather than hidden, and the label says why: the rule
      // being enforced is the rule being taught, the same reason external merge
      // past Spell-Out refuses out loud instead of vanishing.
      '<div class="menu-dropdown-item menu-dropdown-sub' +
        ((islandCheckEnabled && localityFramework !== 'barriers') ? '' : ' is-inactive') +
        '" data-toggle="ced-check">' +
        '<span class="label-with-check">' +
          '<span class="check">' +
            ((cedCheckEnabled && localityFramework !== 'barriers') ? '\u2713' : '') + '</span>' +
          t(localityFramework === 'barriers' ? 'menu.movement.cedCheck.subsumed'
                                             : 'menu.movement.cedCheck') +
        '</span>' +
      '</div>' +

      // A SECTION OF ITS OWN, level with the island switch rather than under
      // it. Section 6 of the handout divides locality into impenetrable
      // domains and intervening categories; putting this beneath the island
      // master switch would file an intervention effect as a domain effect,
      // and would grey out with it while still reporting.
      // THE TWO SECTIONS ARE THE HANDOUT DIVISION, not headings invented here.
      // Section 6 opens: locality conditions come in two kinds, stated in terms
      // of IMPENETRABLE DOMAINS, which gives island effects and names Subjacency
      // and the CED, or in terms of INTERVENING CATEGORIES, which gives
      // intervention effects and names the ECP and Relativized Minimality.
      //
      // So the ECP belongs here rather than in a section of its own. An earlier
      // build put it under a heading called Principles, which appears nowhere in
      // the handout and was invented to give it somewhere to sit — and it filed
      // the ECP away from the class the handout puts it in.
      '<div class="menu-dropdown-divider"></div>' +
      '<div class="menu-dropdown-section">' + t('menu.movement.section') + '</div>' +
      '<div class="menu-dropdown-item" data-toggle="improper-check">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (improperCheckEnabled ? '\u2713' : '') + '</span>' +
          t('menu.movement.improperCheck') +
        '</span>' +
      '</div>' +
      '<div class="menu-dropdown-section">' + t('menu.movement.intervention.section') + '</div>' +
      '<div class="menu-dropdown-item" data-toggle="ecp-check">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (ecpCheckEnabled ? '\u2713' : '') + '</span>' +
          t('menu.movement.ecpCheck') +
        '</span>' +
      '</div>' +
      '<div class="menu-dropdown-item" data-toggle="hmc-check">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (hmcCheckEnabled ? '\u2713' : '') + '</span>' +
          t('menu.movement.hmcCheck') +
        '</span>' +
      '</div>' +
      '<div class="menu-dropdown-item" data-toggle="beck-check">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (beckCheckEnabled ? '\u2713' : '') + '</span>' +
          t('menu.movement.beckCheck') +
        '</span>' +
      '</div>' +
      '<div class="menu-dropdown-section">' + t('menu.movement.comp.section') + '</div>' +
      '<div class="menu-dropdown-item" data-toggle="dfc-check">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (dfcCheckEnabled ? '\u2713' : '') + '</span>' +
          t('menu.movement.dfcCheck') +
        '</span>' +
      '</div>' +
      '<div class="menu-dropdown-item" data-toggle="op-check">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (opCheckEnabled ? '\u2713' : '') + '</span>' +
          t('menu.movement.opCheck') +
        '</span>' +
      '</div>';
    document.body.appendChild(dropdown);
    pruneHiddenFeatures(dropdown);
    activeMenu = dropdown;
    var topM = rect.bottom + 4;
    var maxBottomM = window.innerHeight - 24;
    if (topM + dropdown.offsetHeight > maxBottomM) topM = Math.max(8, maxBottomM - dropdown.offsetHeight);
    dropdown.style.top = topM + 'px';

    dropdown.addEventListener('click', function(ev) {
      if (ev.target.closest('[data-action="enter-lf"]')) {
        closeActiveMenu();
        enterLFMode();
        return;
      }
      var fw = ev.target.closest('[data-framework]');
      if (fw) {
        closeActiveMenu();
        setLocalityFramework(fw.getAttribute('data-framework'));
        return;
      }
      if (ev.target.closest('[data-toggle="improper-check"]')) {
        closeActiveMenu();
        setImproperCheckEnabled(!improperCheckEnabled);
        return;
      }
      if (ev.target.closest('[data-toggle="dfc-check"]')) {
        closeActiveMenu();
        setDfcCheckEnabled(!dfcCheckEnabled);
        return;
      }
      if (ev.target.closest('[data-toggle="op-check"]')) {
        closeActiveMenu();
        setOpCheckEnabled(!opCheckEnabled);
        return;
      }
      if (ev.target.closest('[data-toggle="subjacency-check"]')) {
        closeActiveMenu();
        setSubjacencyCheckEnabled(!subjacencyCheckEnabled);
        return;
      }
      if (ev.target.closest('[data-toggle="island-check"]')) {
        closeActiveMenu();
        setIslandCheckEnabled(!islandCheckEnabled);
        return;
      }
      if (ev.target.closest('[data-toggle="ecp-check"]')) {
        closeActiveMenu();
        setEcpCheckEnabled(!ecpCheckEnabled);
        return;
      }
      if (ev.target.closest('[data-toggle="hmc-check"]')) {
        closeActiveMenu();
        setHmcCheckEnabled(!hmcCheckEnabled);
        return;
      }
      if (ev.target.closest('[data-toggle="beck-check"]')) {
        closeActiveMenu();
        setBeckCheckEnabled(!beckCheckEnabled);
        return;
      }
      if (ev.target.closest('[data-toggle="ced-check"]')) {
        closeActiveMenu();
        setCedCheckEnabled(!cedCheckEnabled);
      }
    });
  });

  document.getElementById('menuBinding').addEventListener('click', function(e) {
    e.stopPropagation();
    if (activeMenu) { closeActiveMenu(); return; }
    var menuItem = e.currentTarget;
    var rect = menuItem.getBoundingClientRect();
    var dropdown = document.createElement('div');
    dropdown.className = 'menu-dropdown';
    dropdown.style.left = rect.left + 'px';
    dropdown.style.minWidth = '240px';

    dropdown.innerHTML =
      '<div class="menu-dropdown-section">' + t('menu.binding.mode.section') + '</div>' +
      '<div class="menu-dropdown-item" data-mode="simple">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (bindingDomainMode === 'simple' ? '✓' : '') + '</span>' +
          t('menu.binding.mode.simple') +
        '</span>' +
      '</div>' +
      '<div class="menu-dropdown-item" data-mode="gc">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (bindingDomainMode === 'gc' ? '✓' : '') + '</span>' +
          t('menu.binding.mode.gc') +
        '</span>' +
      '</div>' +
      '<div class="menu-dropdown-section">' + t('menu.binding.section') + '</div>' +
      '<div class="menu-dropdown-item" data-toggle="binding-check">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (bindingCheckEnabled ? '✓' : '') + '</span>' +
          t('menu.binding.check') +
        '</span>' +
      '</div>' +
      '<div class="menu-dropdown-item" data-toggle="crossover-check">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (crossoverCheckEnabled ? '\u2713' : '') + '</span>' +
          t('menu.binding.crossover') +
        '</span>' +
      '</div>' +
      '<div class="menu-dropdown-item" data-toggle="reconstruction-check">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (reconstructionEnabled ? '\u2713' : '') + '</span>' +
          t('menu.binding.reconstruction') +
        '</span>' +
      '</div>' +
      '<div class="menu-dropdown-item" data-toggle="pro-check">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (proTheoremCheckEnabled ? '\u2713' : '') + '</span>' +
          t('menu.binding.proCheck') +
        '</span>' +
      '</div>' +
      // The theorem is stated over government, which the minimal-clause
      // definition does not have, so say why the switch has no effect there
      // rather than let it look broken.
      (bindingDomainMode === 'simple'
        ? '<div class="menu-dropdown-hint">' + t('menu.binding.proCheck.simpleHint') + '</div>'
        : '');

    document.body.appendChild(dropdown);
    pruneHiddenFeatures(dropdown);
    activeMenu = dropdown;
    var topB = rect.bottom + 4;
    var maxBottomB = window.innerHeight - 24;
    if (topB + dropdown.offsetHeight > maxBottomB) topB = Math.max(8, maxBottomB - dropdown.offsetHeight);
    dropdown.style.top = topB + 'px';

    dropdown.addEventListener('click', function(ev) {
      var modeTarget = ev.target.closest('[data-mode]');
      if (modeTarget) {
        closeActiveMenu();
        setBindingDomainMode(modeTarget.getAttribute('data-mode'));
        return;
      }
      var toggleTarget = ev.target.closest('[data-toggle="binding-check"]');
      if (toggleTarget) {
        closeActiveMenu();
        setBindingCheckEnabled(!bindingCheckEnabled);
        return;
      }
      var crossToggle = ev.target.closest('[data-toggle="crossover-check"]');
      if (crossToggle) {
        closeActiveMenu();
        setCrossoverCheckEnabled(!crossoverCheckEnabled);
        return;
      }
      var reconToggle = ev.target.closest('[data-toggle="reconstruction-check"]');
      if (reconToggle) {
        closeActiveMenu();
        setReconstructionEnabled(!reconstructionEnabled);
        return;
      }
      var proToggle = ev.target.closest('[data-toggle="pro-check"]');
      if (proToggle) {
        closeActiveMenu();
        setProTheoremCheckEnabled(!proTheoremCheckEnabled);
        return;
      }
    });
    dropdown.addEventListener('mousedown', function(ev) { ev.stopPropagation(); });
  });

  // CASE THEORY has a menu of its own, coordinate with Binding as the two
  // modules are in the theory: the Case Filter is a consumer of the
  // government engine, not a part of binding theory, and a student reading
  // it under Binding would take it for one.
  document.getElementById('menuCase').addEventListener('click', function(e) {
    e.stopPropagation();
    if (activeMenu) { closeActiveMenu(); return; }
    var menuItem = e.currentTarget;
    var rect = menuItem.getBoundingClientRect();
    var dropdown = document.createElement('div');
    dropdown.className = 'menu-dropdown';
    dropdown.style.left = rect.left + 'px';
    dropdown.style.minWidth = '240px';

    dropdown.innerHTML =
      '<div class="menu-dropdown-section">' + t('menu.case.section') + '</div>' +
      '<div class="menu-dropdown-item" data-toggle="case-check">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (caseCheckEnabled ? '\u2713' : '') + '</span>' +
          t('menu.case.check') +
        '</span>' +
      '</div>' +
      // A parameter under the check, greyed with it as the island principles
      // are greyed under theirs; it decides HOW the Case Filter judges, never
      // whether it runs.
      '<div class="menu-dropdown-item menu-dropdown-sub' + (caseCheckEnabled ? '' : ' is-inactive') + '" data-toggle="case-adjacency">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (caseAdjacencyEnabled ? '\u2713' : '') + '</span>' +
          t('menu.case.adjacency') +
        '</span>' +
      '</div>';

    document.body.appendChild(dropdown);
    pruneHiddenFeatures(dropdown);
    activeMenu = dropdown;
    var topC = rect.bottom + 4;
    var maxBottomC = window.innerHeight - 24;
    if (topC + dropdown.offsetHeight > maxBottomC) topC = Math.max(8, maxBottomC - dropdown.offsetHeight);
    dropdown.style.top = topC + 'px';

    dropdown.addEventListener('click', function(ev) {
      if (ev.target.closest('[data-toggle="case-check"]')) {
        closeActiveMenu();
        setCaseCheckEnabled(!caseCheckEnabled);
        return;
      }
      if (ev.target.closest('[data-toggle="case-adjacency"]')) {
        closeActiveMenu();
        setCaseAdjacencyEnabled(!caseAdjacencyEnabled);
      }
    });
  });

