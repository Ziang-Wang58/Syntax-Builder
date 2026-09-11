  function showLeafPopup(opts) {
    closeActivePopup();
    var popup = document.createElement('div');
    popup.className = 'popup';
    var isEdit = opts.mode === 'edit';
    var commitBtnHtml = isEdit ? '' : '<button type="button" data-role="commit">' + (opts.buttonText || t('popup.add')) + '</button>';
    // Triangle button: shown when editing a node that has word content, OR
    // when creating a new node (so a triangle can be set up front). In create
    // mode it's a local pre-set toggle applied at commit time.
    var triangleState = isEdit ? !!opts.isTriangle : false;
    var triangleBtnHtml = ((isEdit && opts.showTriangle) || !isEdit)
      ? '<button type="button" class="btn-secondary' + (triangleState ? ' active' : '') +
          '" data-role="triangle" title="' +
          t('popup.triangle.title') + ' (' + fmtShortcut('Alt+T') + ')">' +
          (triangleState ? t('popup.triangle.on') : t('popup.triangle.off')) +
        '</button>'
      : '';
    var deleteBtnHtml = (isEdit && opts.showDelete)
      ? '<button type="button" class="btn-secondary danger" data-role="delete-subtree" title="' + t('popup.deleteSubtree.title') + '">' + t('popup.deleteSubtree') + '</button>'
      : '';
    popup.innerHTML =
      '<div class="popup-banner">' + opts.banner + '</div>' +
      '<div class="popup-main-row">' +
        '<div class="field">' +
          '<div class="field-label">' + t('popup.field.label') + '</div>' +
          '<div class="rich-input label-input" data-role="label" data-placeholder="D"></div>' +
        '</div>' +
        '<div class="field">' +
          '<div class="field-label">' + t('popup.field.word') + '</div>' +
          '<button type="button" class="word-line-add" data-role="add-above">' + t('popup.addAbove') + '</button>' +
          '<div class="word-lines" data-role="above-lines"></div>' +
          '<div class="main-word-row">' +
            '<div class="rich-input word-input main-word" data-role="main-word" data-placeholder="John"></div>' +
            '<button type="button" class="null-insert-btn" data-role="insert-null" title="' + t('popup.insertNull') + '">∅</button>' +
          '</div>' +
          '<div class="word-lines" data-role="below-lines"></div>' +
          '<button type="button" class="word-line-add" data-role="add-below">' + t('popup.addBelow') + '</button>' +
        '</div>' +
        // Right-hand action column: a BINDING toggle sits ON TOP, the
        // triangle / delete / commit actions sit beneath it. Room above the
        // action row is reserved for more such toggles later.
        '<div class="popup-action-col">' +
          '<button type="button" class="binding-toggle" data-role="binding-toggle">' +
            '<span class="binding-toggle-caret">▸</span>' +
            '<span>' + t('popup.binding.section') + '</span>' +
          '</button>' +
          '<button type="button" class="binding-toggle" data-role="other-toggle">' +
            '<span class="binding-toggle-caret">▸</span>' +
            '<span>' + t('popup.other.section') + '</span>' +
          '</button>' +
          '<div class="popup-action-row">' +
            triangleBtnHtml +
            deleteBtnHtml +
            commitBtnHtml +
          '</div>' +
        '</div>' +
      '</div>' +
      // Connected second tier: the binding drawer, flush under the main row,
      // same width. Hidden until the BINDING toggle is clicked.
      '<div class="popup-binding-drawer" data-role="binding-fields" style="display:none;">' +
        '<div class="field">' +
          '<div class="field-label">' + t('popup.field.refIndex') + '</div>' +
          '<div class="ref-index-row" style="display:flex;gap:6px;align-items:center;">' +
            '<input type="text" class="ref-index-input" data-role="ref-index" maxlength="3" ' +
              'placeholder="i" style="width:56px;font-family:Georgia,serif;font-style:italic;' +
              'padding:4px 8px;border:1px solid var(--line-strong);border-radius:5px;background:var(--bg-canvas);">' +
            '<button type="button" class="btn-secondary ref-index-next" data-role="ref-index-next" ' +
              'title="' + t('popup.refIndex.next.title') + '">' + t('popup.refIndex.next') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="field">' +
          '<div class="field-label">' + t('popup.field.nominalType') + '</div>' +
          '<div class="nominal-type-row" data-role="nominal-type-row" style="display:flex;gap:4px;flex-wrap:wrap;">' +
            '<button type="button" class="btn-secondary ntype-btn" data-ntype="" title="' + t('popup.nominalType.none.title') + '">' + t('popup.nominalType.none') + '</button>' +
            '<button type="button" class="btn-secondary ntype-btn" data-ntype="anaphor" title="' + t('popup.nominalType.anaphor.title') + '">' + t('popup.nominalType.anaphor') + '</button>' +
            '<button type="button" class="btn-secondary ntype-btn" data-ntype="pronoun" title="' + t('popup.nominalType.pronoun.title') + '">' + t('popup.nominalType.pronoun') + '</button>' +
            '<button type="button" class="btn-secondary ntype-btn" data-ntype="r-expression" title="' + t('popup.nominalType.rexpr.title') + '">' + t('popup.nominalType.rexpr') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      // The OTHER drawer, its own tier under the binding one. Same shell, a
      // different question: what this expression IS, for the checks that ask.
      // Named for the container rather than for what is in it today — the
      // scope-bearing mark is the first such mark, not the only one there
      // could be, and a heading that names one goes stale when a second lands.
      '<div class="popup-binding-drawer" data-role="other-fields" style="display:none;">' +
        '<div class="field">' +
          '<div class="field-label">' + t('popup.field.scopeBearing') + '</div>' +
          '<div class="nominal-type-row" data-role="scope-row" style="display:flex;gap:4px;flex-wrap:wrap;">' +
            '<button type="button" class="btn-secondary scope-btn" data-scope="" title="' + t('popup.scopeBearing.no.title') + '">' + t('popup.scopeBearing.no') + '</button>' +
            '<button type="button" class="btn-secondary scope-btn" data-scope="1" title="' + t('popup.scopeBearing.yes.title') + '">' + t('popup.scopeBearing.yes') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    popup.classList.add('leaf-popup-v2');

    canvasWrap.appendChild(popup);
    activePopup = popup;
    popup._onClose = opts.onClose;
    var leafW = isEdit ? 320 : 380;
    if (opts.showTriangle || !isEdit) leafW += 70;
    positionPopup(popup, opts.clientX, opts.clientY, leafW);

    var labelDiv = popup.querySelector('[data-role="label"]');
    var aboveLinesContainer = popup.querySelector('[data-role="above-lines"]');
    var mainWordDiv = popup.querySelector('[data-role="main-word"]');
    var belowLinesContainer = popup.querySelector('[data-role="below-lines"]');
    var addAboveBtn = popup.querySelector('[data-role="add-above"]');
    var addBelowBtn = popup.querySelector('[data-role="add-below"]');
    var commitBtn = popup.querySelector('[data-role="commit"]');
    var triangleBtn = popup.querySelector('[data-role="triangle"]');
    var refIndexInput = popup.querySelector('[data-role="ref-index"]');
    var refIndexNextBtn = popup.querySelector('[data-role="ref-index-next"]');

    // Binding accordion: the two binding fields start collapsed to keep the
    // popup compact. They auto-expand when editing a node that already carries
    // a binding annotation (so existing data is visible), and toggle on click.
    var bindingToggle = popup.querySelector('[data-role="binding-toggle"]');
    var bindingFields = popup.querySelector('[data-role="binding-fields"]');
    var bindingCaret = popup.querySelector('.binding-toggle-caret');
    var bindingExpanded = !!(opts.initialRefIndex || opts.initialNominalType);
    function syncBindingAccordion() {
      if (bindingFields) bindingFields.style.display = bindingExpanded ? 'flex' : 'none';
      if (bindingCaret) bindingCaret.style.transform = bindingExpanded ? 'rotate(90deg)' : 'rotate(0deg)';
    }
    if (bindingToggle) {
      bindingToggle.addEventListener('click', function(e) {
        e.preventDefault();
        bindingExpanded = !bindingExpanded;
        syncBindingAccordion();
        // Height changed — re-anchor so the drawer can't spill past the
        // viewport bottom.
        if (typeof positionPopup === 'function') {
          positionPopup(popup, opts.clientX, opts.clientY, leafW);
        }
      });
    }
    syncBindingAccordion();

    if (opts.initialLabel) labelDiv.innerHTML = opts.initialLabel;
    syncBindingAvailability();
    // Referential (binding) index — plain string like "i". Independent of the
    // movement chain index.
    if (refIndexInput && opts.initialRefIndex) refIndexInput.value = opts.initialRefIndex;
    if (refIndexInput) {
      // Write the index back live as the user types (edit mode) — same as the
      // rich-text fields. Without this the value never reaches the node.
      refIndexInput.addEventListener('input', function() { liveSync(); });
      // Enter commits (new-node mode) / closes (edit mode), matching other fields.
      refIndexInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') { e.preventDefault(); if (isEdit) closeActivePopup(); else commit(); }
        else if (e.key === 'Escape') { e.preventDefault(); closeActivePopup(); }
      });
    }
    if (refIndexNextBtn && refIndexInput) {
      refIndexNextBtn.addEventListener('click', function() {
        refIndexInput.value = nextRefIndex();
        refIndexInput.focus();
        liveSync();   // write the freshly-assigned index back immediately
      });
    }

    // Nominal type selector (anaphor / pronoun / R-expression / none) — drives
    // which binding condition (A/B/C) applies to this node.
    var currentNominalType = opts.initialNominalType || '';
    var ntypeBtns = popup.querySelectorAll('.ntype-btn');
    function syncNtypeButtons() {
      for (var qi = 0; qi < ntypeBtns.length; qi++) {
        var b = ntypeBtns[qi];
        var on = (b.getAttribute('data-ntype') || '') === currentNominalType;
        b.classList.toggle('active', on);
        // Through the tokens, not the raw ink: a skin decides what ON looks
        // like, and the neumorphic one presses the control in rather than
        // inverting it. Written inline here because these buttons are styled
        // from script, which is exactly why they were missed when the CSS
        // rules were routed through the same tokens.
        b.style.background = on ? 'var(--active-bg)' : '';
        b.style.color = on ? 'var(--active-ink)' : '';
        b.style.boxShadow = on ? 'var(--active-shadow)' : '';
      }
    }
    for (var qb = 0; qb < ntypeBtns.length; qb++) {
      ntypeBtns[qb].addEventListener('click', (function(btn) {
        return function(e) {
          e.preventDefault();
          currentNominalType = btn.getAttribute('data-ntype') || '';
          syncNtypeButtons();
          liveSync();
        };
      })(ntypeBtns[qb]));
    }
    syncNtypeButtons();

    // A SCOPE-BEARING OPERATOR is the same KIND of thing as the nominal type:
    // a property of the expression that the tree cannot show, which the reader
    // declares and a check reads. So it is declared where the nominal type is.
    // It is NOT binding, though, so it gets its own drawer rather than a line
    // under a heading that says Binding — a shared heading naming one category
    // goes stale the moment it carries a second.
    var currentScopeBearing = !!opts.initialScopeBearing;
    var otherToggleEl = popup.querySelector('[data-role="other-toggle"]');
    var otherFieldsEl = popup.querySelector('[data-role="other-fields"]');
    var otherExpanded = currentScopeBearing;
    function syncOtherAccordion() {
      if (otherFieldsEl) otherFieldsEl.style.display = otherExpanded ? 'flex' : 'none';
      var sCaret = otherToggleEl ? otherToggleEl.querySelector('.binding-toggle-caret') : null;
      if (sCaret) sCaret.style.transform = otherExpanded ? 'rotate(90deg)' : 'rotate(0deg)';
    }
    if (otherToggleEl) {
      otherToggleEl.addEventListener('click', function(e) {
        e.preventDefault(); e.stopPropagation();
        otherExpanded = !otherExpanded;
        syncOtherAccordion();
        // Height changed — re-anchor so the drawer cannot spill past the
        // viewport bottom, the same courtesy the binding drawer gets.
        if (typeof positionPopup === 'function') {
          positionPopup(popup, opts.clientX, opts.clientY, leafW);
        }
      });
    }
    syncOtherAccordion();
    var scopeBtns = popup.querySelectorAll('.scope-btn');
    function syncScopeButtons() {
      for (var si = 0; si < scopeBtns.length; si++) {
        var sb2 = scopeBtns[si];
        var sOn = !!sb2.getAttribute('data-scope') === currentScopeBearing;
        sb2.classList.toggle('active', sOn);
        // Through the tokens, as the nominal-type buttons are: a skin decides
        // what ON looks like.
        sb2.style.background = sOn ? 'var(--active-bg)' : '';
        sb2.style.color = sOn ? 'var(--active-ink)' : '';
        sb2.style.boxShadow = sOn ? 'var(--active-shadow)' : '';
      }
    }
    for (var sbi = 0; sbi < scopeBtns.length; sbi++) {
      scopeBtns[sbi].addEventListener('click', (function(btn) {
        return function(e) {
          e.preventDefault(); e.stopPropagation();
          currentScopeBearing = !!btn.getAttribute('data-scope');
          syncScopeButtons();
          liveSync();
        };
      })(scopeBtns[sbi]));
    }
    syncScopeButtons();

    // Initial values
    var initAbove = Array.isArray(opts.initialAbove) ? opts.initialAbove.slice() : [];
    var initMain = (opts.initialWord !== undefined && opts.initialWord !== null) ? opts.initialWord : '';
    var initBelow = Array.isArray(opts.initialBelow) ? opts.initialBelow.slice() : [];
    if (initMain) mainWordDiv.innerHTML = initMain;

    function getRowsHtml(container) {
      var rows = container.querySelectorAll('.word-line-row');
      var out = [];
      for (var i = 0; i < rows.length; i++) {
        var inp = rows[i].querySelector('.word-input');
        out.push(sanitizeRichHtml(inp.innerHTML));
      }
      return out;
    }

    // If the user typed plain text into the main word field with no italic
    // marks at all, treat the whole thing as italic by default — but ONLY
    // when creating a brand new node. In edit mode we respect what's
    // currently in the input (otherwise toggling italic OFF via Cmd+I would
    // be undone on every save).
    function autoItalicizeWord(html) {
      if (!html) return html;
      if (isEdit) return html;
      if (/<\s*(i|em)\b/i.test(html)) return html;
      // Null/empty-element symbols (∅, Ø, Op, t, …) are conventionally set
      // UPRIGHT, not italic — matching how they render for edited nodes. Detect
      // via the shared isNullWordText on the plain-text content.
      var plain = html.replace(/<[^>]*>/g, '');
      if (typeof isNullWordText === 'function' && isNullWordText(plain)) return html;
      return '<i>' + html + '</i>';
    }

    function getCurrentValues() {
      return {
        label: sanitizeRichHtml(labelDiv.innerHTML),
        word: autoItalicizeWord(sanitizeRichHtml(mainWordDiv.innerHTML)),
        above: getRowsHtml(aboveLinesContainer),
        below: getRowsHtml(belowLinesContainer),
        refIndex: refIndexInput ? refIndexInput.value.trim() : '',
        nominalType: currentNominalType || '',
        scopeBearing: currentScopeBearing,
        triangle: triangleState
      };
    }

    // Build a row in the given container. Position 'above' or 'below' affects
    // navigation. The word input is upright (no italic) since these are
    // features / glosses by default.
    function addLineRow(container, position, initialHtml, focusAfter) {
      var row = document.createElement('div');
      row.className = 'word-line-row';
      var input = document.createElement('div');
      input.className = 'rich-input word-input upright';
      input.setAttribute('data-role', 'word-extra');
      input.setAttribute('data-placeholder', position === 'above' ? '[Acc]' : 'gloss');
      if (initialHtml) input.innerHTML = initialHtml;
      row.appendChild(input);

      var rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.className = 'word-line-remove';
      rmBtn.title = t('popup.removeLine');
      rmBtn.textContent = '×';
      rmBtn.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        row.remove();
        liveSync();
      });
      row.appendChild(rmBtn);

      container.appendChild(row);
      bindLineNav(input, row, container, position);

      if (focusAfter) {
        input.focus();
      }
      return input;
    }

    // Up/down navigation across all rows + label + main word
    function bindLineNav(input, row, container, position) {
      makeRichEditable(input, {
        onEnter: function() { if (isEdit) closeActivePopup(); else commit(); },
        onEscape: escapeKey,
        onArrowLeftAtStart: function() {
          // Move to the previous editable element in vertical order
          var prev = findPreviousField(row, container, position);
          if (prev) { prev.focus(); placeCaretAtEnd(prev); }
        },
        onArrowRightAtEnd: function() {
          var next = findNextField(row, container, position);
          if (next) { next.focus(); placeCaretAtStart(next); }
        },
        onLiveChange: liveSync
      });
    }

    // Vertical order of editable fields (top to bottom):
    //   label → above[0] → above[1] → ... → main-word → below[0] → ... → below[N-1]
    function getOrderedFields() {
      var seq = [labelDiv];
      var aboveRows = aboveLinesContainer.querySelectorAll('.word-line-row');
      for (var i = 0; i < aboveRows.length; i++) seq.push(aboveRows[i].querySelector('.word-input'));
      seq.push(mainWordDiv);
      var belowRows = belowLinesContainer.querySelectorAll('.word-line-row');
      for (var j = 0; j < belowRows.length; j++) seq.push(belowRows[j].querySelector('.word-input'));
      return seq;
    }
    function findPreviousField(row, container, position) {
      var seq = getOrderedFields();
      var rowInput = row.querySelector('.word-input');
      var idx = seq.indexOf(rowInput);
      if (idx > 0) return seq[idx - 1];
      return null;
    }
    function findNextField(row, container, position) {
      var seq = getOrderedFields();
      var rowInput = row.querySelector('.word-input');
      var idx = seq.indexOf(rowInput);
      if (idx >= 0 && idx < seq.length - 1) return seq[idx + 1];
      return null;
    }

    function commit() {
      var v = getCurrentValues();
      // Label is now optional, but a node must have SOMETHING — either a
      // label or some word content. Otherwise the node would be invisible
      // and impossible to work with.
      var labelEmpty = richIsEmpty(v.label);
      var hasAnyWord = (v.word && !richIsEmpty(v.word)) ||
                       (v.above && v.above.length > 0) ||
                       (v.below && v.below.length > 0);
      if (labelEmpty && !hasAnyWord) {
        // Nudge user to enter something. Focus label first.
        labelDiv.focus();
        return;
      }
      closeActivePopup();
      if (opts.onCommit) opts.onCommit(v.label, v.word, v.above, v.below, v.refIndex, v.nominalType, v.triangle, v.scopeBearing);
    }

    function liveSync() {
      if (!isEdit || !opts.onLiveChange) return;
      var v = getCurrentValues();
      // For edits, also accept empty label as long as the node has word
      // content. This keeps the live preview useful when the user is
      // typing into the word field of a no-label node.
      var labelEmptyL = richIsEmpty(v.label);
      var hasAnyWordL = (v.word && !richIsEmpty(v.word)) ||
                        (v.above && v.above.length > 0) ||
                        (v.below && v.below.length > 0);
      if (labelEmptyL && !hasAnyWordL) return;
      opts.onLiveChange(v.label, v.word, v.above, v.below, v.refIndex, v.nominalType, v.scopeBearing);
    }

    // Binding annotation is offered only for labels allowed to carry one
    // (Theory settings → labels that can carry a binding annotation). The
    // label is editable here, so this is re-evaluated as it is typed: type DP
    // and the section appears, change it to V and it goes away. That also
    // covers the new-leaf popup, where no label exists when it opens.
    function syncBindingAvailability() {
      var lbl = labelDiv ? String(labelDiv.textContent || '').trim() : '';
      var allowed = canCarryBinding({ label: lbl });
      if (bindingToggle) bindingToggle.style.display = allowed ? '' : 'none';
      if (!allowed) {
        if (bindingFields) bindingFields.style.display = 'none';
      } else {
        syncBindingAccordion();
      }
    }

    function escapeKey() { closeActivePopup(); }

    // ALT+T TOGGLES THE TRIANGLE, in both create and edit mode.
    //
    // Alt rather than Mod: every plain letter is taken — the fields here are
    // text, so pressing T types a T — and Mod+B, Mod+I and Mod+U are already
    // bold, italic and underline in these very fields. Mod+T is the browser's
    // new tab and is not reliably preventable. Alt+T is claimed by neither.
    //
    // preventDefault matters twice over: on a Mac, Option+letter inserts a
    // character (Option+T is a dagger), and these fields would take it.
    popup.addEventListener('keydown', function(e) {
      if (!e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.key !== 't' && e.key !== 'T' && e.key !== '\u2020') return;
      var btn = popup.querySelector('[data-role="triangle"]');
      if (!btn) return;                       // no triangle to toggle in this popup
      e.preventDefault();
      e.stopPropagation();
      btn.click();
    });

    // Build initial above/below rows
    for (var ai = 0; ai < initAbove.length; ai++) {
      addLineRow(aboveLinesContainer, 'above', initAbove[ai], false);
    }
    for (var bi = 0; bi < initBelow.length; bi++) {
      addLineRow(belowLinesContainer, 'below', initBelow[bi], false);
    }

    // Bind label and main-word
    makeRichEditable(labelDiv, {
      onEnter: isEdit ? closeActivePopup : commit,
      onEscape: escapeKey,
      onTab: function() { mainWordDiv.focus(); placeCaretAtEnd(mainWordDiv); },
      onArrowRightAtEnd: function() {
        // Move to first above row if any, else main word
        var firstAbove = aboveLinesContainer.querySelector('.word-input');
        if (firstAbove) { firstAbove.focus(); placeCaretAtStart(firstAbove); }
        else { mainWordDiv.focus(); placeCaretAtStart(mainWordDiv); }
      },
      onLiveChange: function() { syncBindingAvailability(); liveSync(); }
    });

    makeRichEditable(mainWordDiv, {
      onEnter: isEdit ? closeActivePopup : commit,
      onEscape: escapeKey,
      onTab: function() {
        var btn = popup.querySelector('[data-role="triangle"]');
        if (btn) btn.focus();
      },
      onArrowLeftAtStart: function() {
        // Move to last above row if any, else label
        var aboveRows = aboveLinesContainer.querySelectorAll('.word-line-row');
        if (aboveRows.length > 0) {
          var lastAbove = aboveRows[aboveRows.length - 1].querySelector('.word-input');
          lastAbove.focus(); placeCaretAtEnd(lastAbove);
        } else {
          labelDiv.focus(); placeCaretAtEnd(labelDiv);
        }
      },
      onArrowRightAtEnd: function() {
        var firstBelow = belowLinesContainer.querySelector('.word-input');
        if (firstBelow) { firstBelow.focus(); placeCaretAtStart(firstBelow); }
      },
      onLiveChange: liveSync
    });

    addAboveBtn.addEventListener('click', function(e) {
      e.preventDefault(); e.stopPropagation();
      addLineRow(aboveLinesContainer, 'above', '', true);
      liveSync();
    });
    addBelowBtn.addEventListener('click', function(e) {
      e.preventDefault(); e.stopPropagation();
      addLineRow(belowLinesContainer, 'below', '', true);
      liveSync();
    });

    // Null symbol insertion: insert ∅ at the current caret position inside
    // the main word field. We use mousedown rather than click so the
    // word field doesn't lose focus before we insert.
    var nullBtn = popup.querySelector('[data-role="insert-null"]');
    if (nullBtn) {
      nullBtn.addEventListener('mousedown', function(e) {
        e.preventDefault();  // keep focus in word field
        e.stopPropagation();
        // Make sure we're inserting into the main word — focus it if not
        if (document.activeElement !== mainWordDiv) {
          mainWordDiv.focus();
          // If field empty or no saved selection, place caret at end
          placeCaretAtEnd(mainWordDiv);
        }
        var sel = window.getSelection();
        if (sel && sel.rangeCount > 0) {
          var range = sel.getRangeAt(0);
          // Only insert if the caret is inside our editable
          if (mainWordDiv.contains(range.commonAncestorContainer)) {
            range.deleteContents();
            var node = document.createTextNode('∅');
            range.insertNode(node);
            // Move caret after the inserted character
            var newRange = document.createRange();
            newRange.setStartAfter(node);
            newRange.collapse(true);
            sel.removeAllRanges();
            sel.addRange(newRange);
          } else {
            // Fallback: append to end
            mainWordDiv.appendChild(document.createTextNode('∅'));
            placeCaretAtEnd(mainWordDiv);
          }
        } else {
          mainWordDiv.appendChild(document.createTextNode('∅'));
          placeCaretAtEnd(mainWordDiv);
        }
        liveSync();
      });
    }

    if (commitBtn) {
      commitBtn.addEventListener('click', function(e) { e.preventDefault(); e.stopPropagation(); commit(); });
    }
    if (triangleBtn) {
      triangleBtn.addEventListener('click', function(e) {
        e.preventDefault(); e.stopPropagation();
        if (isEdit) {
          // Editing: apply immediately (existing behavior).
          closeActivePopup();
          if (opts.onToggleTriangle) opts.onToggleTriangle();
        } else {
          // Creating: toggle a local pre-set, applied at commit. Keep the
          // popup open so the user can keep editing.
          triangleState = !triangleState;
          triangleBtn.textContent = triangleState ? t('popup.triangle.on') : t('popup.triangle.off');
          // The word changed and nothing else did, so the control looked the
          // same whether the triangle was on or off — under every skin, not
          // just the one that presses its switches in.
          setToggleState(triangleBtn, triangleState);
        }
      });
    }
    var leafDeleteBtnEl = popup.querySelector('[data-role="delete-subtree"]');
    if (leafDeleteBtnEl) {
      leafDeleteBtnEl.addEventListener('click', function(e) {
        e.preventDefault(); e.stopPropagation();
        closeActivePopup();
        if (opts.onDeleteSubtree) opts.onDeleteSubtree();
      });
    }

    setTimeout(function() {
      labelDiv.focus();
      if (opts.initialLabel) {
        if (isEdit) placeCaretAtEnd(labelDiv);
        else selectAll(labelDiv);
      }
    }, 0);

    attachPopupCloseGuards(popup);
  }

  function showInternalPopup(opts) {
    closeActivePopup();
    var popup = document.createElement('div');
    popup.className = 'popup';
    var isEdit = opts.mode === 'edit';
    var swapBtn = opts.showSwap
      ? '<button type="button" class="btn-secondary" data-role="swap">' + t('popup.swap') + '</button>'
      : '';
    var collapseBtn = (isEdit && opts.showCollapse)
      ? '<button type="button" class="btn-secondary" data-role="collapse" title="' + t('popup.collapse.title') + '">' +
          (opts.isCollapsed ? t('popup.expand') : t('popup.collapse')) +
        '</button>'
      : '';
    var unmergeBtn = (isEdit && opts.showUnmerge)
      ? '<button type="button" class="btn-secondary" data-role="unmerge" title="' + t('popup.unmerge.title') + '">' + t('popup.unmerge') + '</button>'
      : '';
    var deleteBtn = (isEdit && opts.showDelete)
      ? '<button type="button" class="btn-secondary danger" data-role="delete-subtree" title="' + t('popup.deleteSubtree.title') + '">' + t('popup.deleteSubtree') + '</button>'
      : '';
    var toStashBtn = (isEdit && opts.showToStash)
      ? '<button type="button" class="btn-secondary" data-role="to-stash" title="' + t('popup.toStash.title') + '">' + t('popup.toStash') + '</button>'
      : '';
    var commitBtnHtml = isEdit ? '' : '<button type="button" data-role="commit">' + (opts.buttonText || t('popup.add')) + '</button>';
    // Alternative labels. Which bar level to use is a convention choice, not
    // something inferable at merge time, so both readings are offered instead
    // of one being imposed; Tab cycles, or the chip can be clicked.
    var candidates = (opts.candidates && opts.candidates.length > 1) ? opts.candidates : null;
    var candidateHtml = candidates
      ? '<div class="label-candidates" data-role="candidates" style="display:flex;gap:6px;align-items:center;margin:-2px 0 2px;">' +
          candidates.map(function(c, i) {
            // RENDERED AS RICH TEXT, not escaped. These candidates are not
            // reader input: suggestProjectLabel builds them from a label that
            // has already been through sanitizeRichHtml, so the markup in them
            // is the markup the reader applied — an italic v stays an italic v.
            // Escaping showed the tags themselves, so a head someone had
            // italicised was proposed back as the literal string i-v-slash-i
            // followed by a prime, which reads as the prediction being broken.
            // Passed through the sanitiser again rather than trusted outright,
            // since that is what decides what may appear in a label anywhere
            // else in the program.
            return '<button type="button" class="btn-secondary cand-btn" data-cand="' + i + '" ' +
              'style="padding:2px 9px;font-size:12.5px;">' + sanitizeRichHtml(c) + '</button>';
          }).join('') +
          '<span style="font-size:11px;color:var(--ink-soft,#8a857c);">' + t('popup.candidates.hint') + '</span>' +
        '</div>'
      : '';

    // Binding annotation is offered on PHRASAL nodes too, gated by the
    // user-editable bindingLabels list (Binding menu → Special lexicon).
    var bindingToggleHtml = true
      ? '<button type="button" class="binding-toggle" data-role="binding-toggle">' +
          '<span class="binding-toggle-caret">\u25b8</span>' +
          '<span>' + t('popup.binding.section') + '</span>' +
        '</button>'
      : '';
    var bindingDrawerHtml = true
      ? '<div class="popup-binding-drawer" data-role="binding-fields" style="display:none;">' +
          '<div class="field">' +
            '<div class="field-label">' + t('popup.field.refIndex') + '</div>' +
            '<div class="ref-index-row" style="display:flex;gap:6px;align-items:center;">' +
              '<input type="text" class="ref-index-input" data-role="ref-index" maxlength="3" ' +
                'placeholder="i" style="width:56px;font-family:Georgia,serif;font-style:italic;' +
                'padding:4px 8px;border:1px solid var(--line-strong);border-radius:5px;background:var(--bg-canvas);">' +
              '<button type="button" class="btn-secondary ref-index-next" data-role="ref-index-next" ' +
                'title="' + t('popup.refIndex.next.title') + '">' + t('popup.refIndex.next') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="field">' +
            '<div class="field-label">' + t('popup.field.nominalType') + '</div>' +
            '<div class="nominal-type-row" data-role="nominal-type-row" style="display:flex;gap:4px;flex-wrap:wrap;">' +
              '<button type="button" class="btn-secondary ntype-btn" data-ntype="" title="' + t('popup.nominalType.none.title') + '">' + t('popup.nominalType.none') + '</button>' +
              '<button type="button" class="btn-secondary ntype-btn" data-ntype="anaphor" title="' + t('popup.nominalType.anaphor.title') + '">' + t('popup.nominalType.anaphor') + '</button>' +
              '<button type="button" class="btn-secondary ntype-btn" data-ntype="pronoun" title="' + t('popup.nominalType.pronoun.title') + '">' + t('popup.nominalType.pronoun') + '</button>' +
              '<button type="button" class="btn-secondary ntype-btn" data-ntype="r-expression" title="' + t('popup.nominalType.rexpr.title') + '">' + t('popup.nominalType.rexpr') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>'
      : '';
    // The other drawer is offered only when RENAMING, for the reason the
    // binding drawer is: the merge and project popups reuse this shell in
    // new-node mode and their commit paths carry the label alone, so anything
    // set here would be silently discarded.
    var otherToggleHtml =
      '<button type="button" class="binding-toggle" data-role="other-toggle">' +
        '<span class="binding-toggle-caret">\u25b8</span>' +
        '<span>' + t('popup.other.section') + '</span>' +
      '</button>';
    var otherDrawerHtml =
      '<div class="popup-binding-drawer" data-role="other-fields" style="display:none;">' +
        '<div class="field">' +
          '<div class="field-label">' + t('popup.field.scopeBearing') + '</div>' +
          '<div class="nominal-type-row" data-role="scope-row" style="display:flex;gap:4px;flex-wrap:wrap;">' +
            '<button type="button" class="btn-secondary scope-btn" data-scope="" title="' + t('popup.scopeBearing.no.title') + '">' + t('popup.scopeBearing.no') + '</button>' +
            '<button type="button" class="btn-secondary scope-btn" data-scope="1" title="' + t('popup.scopeBearing.yes.title') + '">' + t('popup.scopeBearing.yes') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    popup.innerHTML =
      '<div class="popup-banner">' + opts.banner + '</div>' +
      '<div class="field">' +
        '<div class="field-label">' + t('popup.field.label') + '</div>' +
        '<div class="rich-input merge-input" data-role="label" data-placeholder="' + (opts.placeholder || 'TP') + '"></div>' +
      '</div>' +
      candidateHtml +
      swapBtn +
      collapseBtn +
      unmergeBtn +
      toStashBtn +
      deleteBtn +
      commitBtnHtml +
      bindingToggleHtml +
      bindingDrawerHtml +
      otherToggleHtml +
      otherDrawerHtml;
    canvasWrap.appendChild(popup);
    activePopup = popup;
    popup._onClose = opts.onClose;
    var w = 290;
    if (opts.showSwap) w += 80;
    if (opts.showCollapse) w += 90;
    if (opts.showUnmerge) w += 100;
    if (opts.showToStash) w += 130;
    if (opts.showDelete) w += 130;
    if (!isEdit) w += 60;
    if (opts.showBinding) w = Math.max(w, 430);
    positionPopup(popup, opts.clientX, opts.clientY, w);

    var labelDiv = popup.querySelector('[data-role="label"]');
    var commitBtn = popup.querySelector('[data-role="commit"]');
    var swapBtnEl = popup.querySelector('[data-role="swap"]');
    var collapseBtnEl = popup.querySelector('[data-role="collapse"]');
    var unmergeBtnEl = popup.querySelector('[data-role="unmerge"]');
    var toStashBtnEl = popup.querySelector('[data-role="to-stash"]');
    var deleteBtnEl = popup.querySelector('[data-role="delete-subtree"]');

    if (opts.initialLabel) labelDiv.innerHTML = opts.initialLabel;

    function commit() {
      var label = sanitizeRichHtml(labelDiv.innerHTML);
      if (richIsEmpty(label)) { labelDiv.focus(); return; }
      closeActivePopup();
      if (opts.onCommit) opts.onCommit(label);
    }

    // Binding annotation state for this phrasal node (only when offered).
    var bindingToggleEl = popup.querySelector('[data-role="binding-toggle"]');
    var bindingFieldsEl = popup.querySelector('[data-role="binding-fields"]');
    var refIndexInput = popup.querySelector('[data-role="ref-index"]');
    var refIndexNextBtn = popup.querySelector('[data-role="ref-index-next"]');
    var currentNominalType = opts.initialNominalType || '';

    function liveSync() {
      if (!isEdit || !opts.onLiveChange) return;
      var label = sanitizeRichHtml(labelDiv.innerHTML);
      if (richIsEmpty(label)) return;
      opts.onLiveChange(label, refIndexInput ? refIndexInput.value : '', currentNominalType, currentScopeBearing);
    }

    // Accordion: start open when the node already carries an annotation.
    var hasBinding = !!(opts.initialRefIndex || currentNominalType);
    function syncBindingAccordion() {
      if (!bindingToggleEl || !bindingFieldsEl) return;
      bindingFieldsEl.style.display = hasBinding ? 'block' : 'none';
      var caret = bindingToggleEl.querySelector('.binding-toggle-caret');
      if (caret) caret.style.transform = hasBinding ? 'rotate(90deg)' : '';
    }
    if (bindingToggleEl) {
      bindingToggleEl.addEventListener('click', function(e) {
        e.preventDefault(); e.stopPropagation();
        hasBinding = !hasBinding;
        syncBindingAccordion();
      });
    }
    syncBindingAccordion();

    if (refIndexInput) {
      if (opts.initialRefIndex) refIndexInput.value = opts.initialRefIndex;
      refIndexInput.addEventListener('input', function() { liveSync(); });
      refIndexInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') { e.preventDefault(); if (isEdit) closeActivePopup(); else commit(); }
        else if (e.key === 'Escape') { e.preventDefault(); closeActivePopup(); }
      });
    }
    if (refIndexNextBtn && refIndexInput) {
      refIndexNextBtn.addEventListener('click', function(e) {
        e.preventDefault();
        refIndexInput.value = nextRefIndex();
        refIndexInput.focus();
        liveSync();
      });
    }
    var ntypeBtns = popup.querySelectorAll('.ntype-btn');
    function syncNtypeButtons() {
      for (var qi = 0; qi < ntypeBtns.length; qi++) {
        var b = ntypeBtns[qi];
        var on = (b.getAttribute('data-ntype') || '') === currentNominalType;
        b.classList.toggle('active', on);
        // Through the tokens, not the raw ink: a skin decides what ON looks
        // like, and the neumorphic one presses the control in rather than
        // inverting it. Written inline here because these buttons are styled
        // from script, which is exactly why they were missed when the CSS
        // rules were routed through the same tokens.
        b.style.background = on ? 'var(--active-bg)' : '';
        b.style.color = on ? 'var(--active-ink)' : '';
        b.style.boxShadow = on ? 'var(--active-shadow)' : '';
      }
    }
    for (var qb = 0; qb < ntypeBtns.length; qb++) {
      ntypeBtns[qb].addEventListener('click', (function(btn) {
        return function(e) {
          e.preventDefault(); e.stopPropagation();
          currentNominalType = btn.getAttribute('data-ntype') || '';
          syncNtypeButtons();
          liveSync();
        };
      })(ntypeBtns[qb]));
    }
    syncNtypeButtons();

    // A SCOPE-BEARING OPERATOR is the same KIND of thing as the nominal type:
    // a property of the expression that the tree cannot show, which the reader
    // declares and a check reads. So it is declared where the nominal type is.
    // It is NOT binding, though, so it gets its own drawer rather than a line
    // under a heading that says Binding — a shared heading naming one category
    // goes stale the moment it carries a second.
    var currentScopeBearing = !!opts.initialScopeBearing;
    var otherToggleEl = popup.querySelector('[data-role="other-toggle"]');
    var otherFieldsEl = popup.querySelector('[data-role="other-fields"]');
    var otherExpanded = currentScopeBearing;
    function syncOtherAccordion() {
      if (otherFieldsEl) otherFieldsEl.style.display = otherExpanded ? 'flex' : 'none';
      var sCaret = otherToggleEl ? otherToggleEl.querySelector('.binding-toggle-caret') : null;
      if (sCaret) sCaret.style.transform = otherExpanded ? 'rotate(90deg)' : 'rotate(0deg)';
    }
    if (otherToggleEl) {
      otherToggleEl.addEventListener('click', function(e) {
        e.preventDefault(); e.stopPropagation();
        otherExpanded = !otherExpanded;
        syncOtherAccordion();
        // Height changed — re-anchor so the drawer cannot spill past the
        // viewport bottom, the same courtesy the binding drawer gets.
        if (typeof positionPopup === 'function') {
          positionPopup(popup, opts.clientX, opts.clientY, w);
        }
      });
    }
    syncOtherAccordion();
    var scopeBtns = popup.querySelectorAll('.scope-btn');
    function syncScopeButtons() {
      for (var si = 0; si < scopeBtns.length; si++) {
        var sb2 = scopeBtns[si];
        var sOn = !!sb2.getAttribute('data-scope') === currentScopeBearing;
        sb2.classList.toggle('active', sOn);
        // Through the tokens, as the nominal-type buttons are: a skin decides
        // what ON looks like.
        sb2.style.background = sOn ? 'var(--active-bg)' : '';
        sb2.style.color = sOn ? 'var(--active-ink)' : '';
        sb2.style.boxShadow = sOn ? 'var(--active-shadow)' : '';
      }
    }
    for (var sbi = 0; sbi < scopeBtns.length; sbi++) {
      scopeBtns[sbi].addEventListener('click', (function(btn) {
        return function(e) {
          e.preventDefault(); e.stopPropagation();
          currentScopeBearing = !!btn.getAttribute('data-scope');
          syncScopeButtons();
          liveSync();
        };
      })(scopeBtns[sbi]));
    }
    syncScopeButtons();

    // Offered only when renaming; see where the markup is built above.
    function syncOtherAvailability() {
      if (otherToggleEl) otherToggleEl.style.display = isEdit ? '' : 'none';
      if (!isEdit && otherFieldsEl) otherFieldsEl.style.display = 'none';
    }
    syncOtherAvailability();

    // Same rule as the leaf popup: the binding section is offered only for
    // labels allowed to carry an annotation, re-checked as the label is typed
    // (rename IP to DP and it appears; back to IP and it goes).
    function syncBindingAvailability() {
      var lbl = labelDiv ? String(labelDiv.textContent || '').trim() : '';
      // Only when RENAMING an existing node. The merge and project popups use
      // this same popup in new-node mode, where their commit paths carry the
      // label alone — doMerge/doProject take no annotation — so anything typed
      // into the binding fields there was silently discarded. Naming a node
      // being created and annotating it are separate steps; the annotation is
      // made afterwards by double-clicking the node. (The leaf popup keeps its
      // binding fields in both modes, because addLeafNode does store them.)
      var allowed = isEdit && canCarryBinding({ label: lbl });
      if (bindingToggleEl) bindingToggleEl.style.display = allowed ? '' : 'none';
      if (!allowed) {
        if (bindingFieldsEl) bindingFieldsEl.style.display = 'none';
      } else {
        syncBindingAccordion();
      }
    }

    // Run once now — this sits AFTER the accordion block above, so
    // syncBindingAccordion is assigned by the time we call it. Calling it
    // right after the initial label was applied would be too early.
    syncBindingAvailability();

    // Candidate chips: click to apply, Tab to cycle. Applying one replaces the
    // whole label, since the candidates are alternative readings of the same
    // projection rather than text to be appended.
    var candIndex = 0;
    function applyCandidate(i) {
      if (!candidates) return;
      candIndex = ((i % candidates.length) + candidates.length) % candidates.length;
      labelDiv.textContent = candidates[candIndex];
      placeCaretAtEnd(labelDiv);
      var btns = popup.querySelectorAll('.cand-btn');
      for (var k = 0; k < btns.length; k++) {
        var on = (k === candIndex);
        btns[k].style.background = on ? 'var(--active-bg)' : '';
        btns[k].style.color = on ? 'var(--active-ink)' : '';
        btns[k].style.boxShadow = on ? 'var(--active-shadow)' : '';
      }
      syncBindingAvailability();
      liveSync();
    }
    if (candidates) {
      var candWrap = popup.querySelector('[data-role="candidates"]');
      if (candWrap) {
        candWrap.addEventListener('click', function(ev) {
          var b = ev.target.closest('[data-cand]');
          if (!b) return;
          ev.preventDefault();
          applyCandidate(parseInt(b.getAttribute('data-cand'), 10));
          labelDiv.focus();
        });
      }
      applyCandidate(0);
    }

    makeRichEditable(labelDiv, {
      onEnter: isEdit ? closeActivePopup : commit,
      onEscape: closeActivePopup,
      onTab: candidates ? function() { applyCandidate(candIndex + 1); } : undefined,
      onLiveChange: function() { syncBindingAvailability(); liveSync(); }
    });

    if (commitBtn) {
      commitBtn.addEventListener('click', function(e) { e.preventDefault(); e.stopPropagation(); commit(); });
    }
    if (swapBtnEl) {
      swapBtnEl.addEventListener('click', function(e) {
        e.preventDefault(); e.stopPropagation();
        closeActivePopup();
        if (opts.onSwap) opts.onSwap();
      });
    }
    if (collapseBtnEl) {
      collapseBtnEl.addEventListener('click', function(e) {
        e.preventDefault(); e.stopPropagation();
        closeActivePopup();
        if (opts.onToggleCollapse) opts.onToggleCollapse();
      });
    }
    if (unmergeBtnEl) {
      unmergeBtnEl.addEventListener('click', function(e) {
        e.preventDefault(); e.stopPropagation();
        closeActivePopup();
        if (opts.onUnmerge) opts.onUnmerge();
      });
    }
    if (toStashBtnEl) {
      toStashBtnEl.addEventListener('click', function(e) {
        e.preventDefault(); e.stopPropagation();
        closeActivePopup();
        if (opts.onToStash) opts.onToStash();
      });
    }
    if (deleteBtnEl) {
      deleteBtnEl.addEventListener('click', function(e) {
        e.preventDefault(); e.stopPropagation();
        closeActivePopup();
        if (opts.onDeleteSubtree) opts.onDeleteSubtree();
      });
    }

    setTimeout(function() {
      labelDiv.focus();
      if (opts.initialLabel) {
        if (isEdit) placeCaretAtEnd(labelDiv);
        else selectAll(labelDiv);
      }
    }, 0);

    attachPopupCloseGuards(popup);
  }


  // ============================================================
  // Trace popup — minimal: just edit the subscript index
  // ============================================================
  // Opened by double-clicking a trace node. Single-purpose: change the
  // subscript index. Arrow style controls live in showArrowPopup.
  function showTracePopup(opts) {
    closeActivePopup();
    var traceNode = nodes[opts.traceId];
    if (!traceNode || !traceNode.isTrace) return;
    var oldGroup = traceNode.movementGroup;
    if (!oldGroup) return;

    var popup = document.createElement('div');
    popup.className = 'popup arrow-popup';
    popup.innerHTML =
      '<div class="popup-banner">' + t('trace.popup.banner') + '</div>' +
      '<div class="arrow-popup-row">' +
        '<div class="arrow-popup-row-label">' + t('trace.subscript') + '</div>' +
        '<input type="text" class="arrow-popup-label-input" data-role="subscript" maxlength="3" value="' + escapeXml(oldGroup) + '" style="max-width:80px;" />' +
      '</div>' +
      '<div class="arrow-popup-quickbtns">' +
        '<button type="button" class="arrow-popup-quickbtn" data-quick-sub="i">i</button>' +
        '<button type="button" class="arrow-popup-quickbtn" data-quick-sub="j">j</button>' +
        '<button type="button" class="arrow-popup-quickbtn" data-quick-sub="k">k</button>' +
        '<button type="button" class="arrow-popup-quickbtn" data-quick-sub="l">l</button>' +
      '</div>';

    canvasWrap.appendChild(popup);
    activePopup = popup;
    positionPopup(popup, opts.clientX, opts.clientY, 220);

    var subInput = popup.querySelector('[data-role="subscript"]');
    var prevSnap = JSON.stringify(movementMeta[oldGroup] || {});

    function commitNewIndex() {
      var newGroup = (subInput.value || '').trim();
      if (!newGroup || newGroup === oldGroup) return;
      var keys = Object.keys(nodes);
      for (var k = 0; k < keys.length; k++) {
        var n = nodes[keys[k]];
        if (n.movementGroup === newGroup && n.movementGroup !== oldGroup) {
          showNotice(t('trace.indexConflict', { idx: newGroup }));
          subInput.value = oldGroup;
          return;
        }
      }
      for (var i = 0; i < keys.length; i++) {
        var nn = nodes[keys[i]];
        if (nn.movementGroup === oldGroup) nn.movementGroup = newGroup;
      }
      if (movementMeta[oldGroup]) {
        movementMeta[newGroup] = movementMeta[oldGroup];
        delete movementMeta[oldGroup];
      }
      oldGroup = newGroup;
      snapshot();
      render();
    }

    subInput.addEventListener('mousedown', function(e) { e.stopPropagation(); });
    subInput.addEventListener('keydown', function(e) {
      if (e.key === 'Enter') { e.preventDefault(); commitNewIndex(); closeActivePopup(); }
      else if (e.key === 'Escape') { closeActivePopup(); }
      e.stopPropagation();
    });
    subInput.addEventListener('blur', commitNewIndex);

    popup.addEventListener('click', function(ev) {
      var quick = ev.target.closest('[data-quick-sub]');
      if (quick) {
        ev.stopPropagation();
        subInput.value = quick.getAttribute('data-quick-sub');
        commitNewIndex();
      }
    });

    setTimeout(function() {
      subInput.focus();
      subInput.select();
    }, 0);

    attachPopupCloseGuards(popup);
  }




