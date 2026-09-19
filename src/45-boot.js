  // ============================================================
  // Analysis menu — general structural-relation tools (not binding-specific).
  // ============================================================
  document.getElementById('menuAnalysis').addEventListener('click', function(e) {
    e.stopPropagation();
    if (activeMenu) { closeActiveMenu(); return; }
    var menuItem = e.currentTarget;
    var rect = menuItem.getBoundingClientRect();
    var dropdown = document.createElement('div');
    dropdown.className = 'menu-dropdown';
    dropdown.style.left = rect.left + 'px';
    dropdown.style.minWidth = '260px';

    dropdown.innerHTML =
      '<div class="menu-dropdown-section">' + t('menu.analysis.section') + '</div>' +
      '<div class="menu-dropdown-item" data-toggle="ccommand-show">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (ccommandShowEnabled ? '✓' : '') + '</span>' +
          t('menu.analysis.ccommand') +
        '</span>' +
      '</div>' +
      '<div class="menu-dropdown-hint">' + t('menu.analysis.ccommand.hint') + '</div>' +
      '<div class="menu-dropdown-item" data-toggle="mcommand-show">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (mcommandShowEnabled ? '✓' : '') + '</span>' +
          t('menu.analysis.mcommand') +
        '</span>' +
      '</div>' +
      '<div class="menu-dropdown-hint">' + t('menu.analysis.mcommand.hint') + '</div>' +
      // MOVED HERE FROM BINDING. It is a display option, not a condition of the
      // theory, and it sat under `binding theory` beside the checks that judge
      // a tree. Its own i18n keys were already named for this menu, which is
      // where it belonged from the start. The wording still follows the
      // local-domain mode, since the two definitions name different things.
      '<div class="menu-dropdown-item" data-toggle="gcdomain-show">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (gcDomainShowEnabled ? '✓' : '') + '</span>' +
          t(bindingDomainMode === 'simple' ? 'menu.analysis.gcdomain.simple'
                                           : 'menu.analysis.gcdomain.gc') +
        '</span>' +
      '</div>';

    document.body.appendChild(dropdown);
    pruneHiddenFeatures(dropdown);
    activeMenu = dropdown;
    var topA = rect.bottom + 4;
    var maxBottomA = window.innerHeight - 24;
    if (topA + dropdown.offsetHeight > maxBottomA) topA = Math.max(8, maxBottomA - dropdown.offsetHeight);
    dropdown.style.top = topA + 'px';

    dropdown.addEventListener('click', function(ev) {
      var toggleTarget = ev.target.closest('[data-toggle="ccommand-show"]');
      if (toggleTarget) {
        closeActiveMenu();
        setCcommandShowEnabled(!ccommandShowEnabled);
        return;
      }
      if (ev.target.closest('[data-toggle="mcommand-show"]')) {
        closeActiveMenu();
        setMcommandShowEnabled(!mcommandShowEnabled);
        return;
      }
      // Moved here with the item itself. A handler left behind in the menu the
      // item came from leaves the entry looking perfectly normal and doing
      // nothing at all, which no gate would have caught.
      if (ev.target.closest('[data-toggle="gcdomain-show"]')) {
        closeActiveMenu();
        setGcDomainShowEnabled(!gcDomainShowEnabled);
      }
    });
    dropdown.addEventListener('mousedown', function(ev) { ev.stopPropagation(); });
  });
  // close menu on any outside click
  document.addEventListener('click', function() { closeActiveMenu(); });

  // file input handler
  document.getElementById('fileOpenInput').addEventListener('change', function(e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    openFromFile(file);
    // reset so the same file can be re-opened
    e.target.value = '';
  });

  window.addEventListener('resize', layoutAllOverlays);

  // ---- Zoom / pan input -------------------------------------------------
  (function setupViewTransform() {
    var area = document.getElementById('canvasArea');
    if (!area) return;

    // Ctrl/Cmd + wheel zooms about the cursor; plain wheel keeps scrolling.
    area.addEventListener('wheel', function(e) {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      zoomStep(e.deltaY < 0 ? 1 : -1, e.clientX, e.clientY);
    }, { passive: false });

    // Hold SPACE to drag the canvas, the convention in drawing tools. Middle
    // mouse also pans, for people who expect that instead.
    var spaceDown = false, panning = false, panX = 0, panY = 0, sl = 0, st = 0;
    document.addEventListener('keydown', function(e) {
      if (e.code !== 'Space' && e.key !== ' ') return;
      var t = e.target, tag = t && t.tagName ? t.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (t && t.isContentEditable)) return;
      if (presentState) return;               // Space advances the derivation there
      if (!spaceDown) { spaceDown = true; area.style.cursor = 'grab'; }
      e.preventDefault();
    });
    document.addEventListener('keyup', function(e) {
      if (e.code === 'Space' || e.key === ' ') {
        spaceDown = false;
        if (!panning) area.style.cursor = '';
      }
    });
    area.addEventListener('mousedown', function(e) {
      if (!spaceDown && e.button !== 1) return;
      panning = true; panX = e.clientX; panY = e.clientY;
      sl = area.scrollLeft; st = area.scrollTop;
      area.style.cursor = 'grabbing';
      e.preventDefault(); e.stopPropagation();
    }, true);
    document.addEventListener('mousemove', function(e) {
      if (!panning) return;
      area.scrollLeft = sl - (e.clientX - panX);
      area.scrollTop  = st - (e.clientY - panY);
    });
    document.addEventListener('mouseup', function() {
      if (!panning) return;
      panning = false;
      area.style.cursor = spaceDown ? 'grab' : '';
    });
  })();

  // global keyboard shortcuts (only when not editing in a popup)
  document.addEventListener('keydown', function(e) {
    // If editing an annotation text, only intercept Escape (the editable
    // div handles its own Enter/Escape via its blur handler).
    if (editingAnnotationId !== null) {
      if (e.key === 'Escape') { e.preventDefault(); stopEditingAnnotation(false); }
      return;
    }
    // If an annotation tool is armed, Escape cancels it
    if (pendingAnnotationType && e.key === 'Escape') {
      e.preventDefault();
      cancelAnnotationTool();
      return;
    }
    // skip if user is currently typing in a contenteditable
    if (e.target && e.target.classList && e.target.classList.contains('rich-input')) return;
    // Unmodified letter shortcuts must never fire while the user is typing, and
    // the contenteditable check above misses <input>/<textarea> — the theory
    // settings search box, the index field, the lexicon box. Dialogs count as
    // typing context too: a letter there belongs to the dialog, not the canvas.
    var typing = (function() {
      var t = e.target;
      if (!t) return false;
      var tag = t.tagName ? t.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
      if (t.isContentEditable) return true;
      if (document.querySelector('.dialog-overlay')) return true;
      if (typeof activePopup !== 'undefined' && activePopup) return true;
      return false;
    })();

    // 1 to 9 SELECT AND DESELECT ITEMS IN THE HOLDING AREA. Building a tree in
    // pieces means reaching for the same two items over and over, and the
    // holding area is where the pieces waiting to be merged live — so it is the
    // one list in the program worth a number key.
    //
    // NOTHING NEW ABOUT WHAT SELECTION MEANS: this calls the same toggleSelect
    // a click does, so pressing a number twice deselects, at most two are ever
    // held, and the ORDER is the order they were pressed in, which is the order
    // Merge uses to decide which piece goes on the left. A second selection
    // mechanism would have had to reproduce all of that and would eventually
    // have disagreed with the first.
    //
    // The numbers follow stashIdsInOrder, which is the order the pane draws in,
    // so what the reader counts on screen is what they press.
    if (!typing && !presentState && /^[1-9]$/.test(e.key) &&
        !e.ctrlKey && !e.metaKey && !e.altKey) {
      var stashOrder = stashIdsInOrder();
      var wanted = parseInt(e.key, 10) - 1;
      if (wanted < stashOrder.length) {
        e.preventDefault();
        toggleSelect(stashOrder[wanted]);
        return;
      }
    }

    // Delete / Backspace deletes the selected annotation (when no node is
    // selected and we're not in any field)
    if ((e.key === 'Delete' || e.key === 'Backspace') &&
        selectedAnnotationIds.length > 0 && selectedIds.length === 0) {
      var tagD = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
      if (tagD === 'INPUT' || tagD === 'TEXTAREA') return;
      e.preventDefault();
      deleteSelectedAnnotations();
      return;
    }

    // Present mode shortcuts take priority
    if (presentState) {
      if (e.key === 'Escape') { e.preventDefault(); exitPresent(); return; }
      if ((e.metaKey || e.ctrlKey) && (e.key === 'p' || e.key === 'P')) { e.preventDefault(); exitPresent(); return; }
      // Space plays and pauses, which is what the play button promises;
      // the arrow steps.
      if (e.key === ' ') { e.preventDefault(); toggleAutoPlay(); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); presentNext(); return; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); presentPrev(); return; }
      if (e.key === 'r' || e.key === 'R') { e.preventDefault(); presentRestart(); return; }
      if (e.key === 'p' || e.key === 'P') { e.preventDefault(); toggleAutoPlay(); return; }
      if (e.key === 'm' || e.key === 'M') { e.preventDefault(); replayLastMovement(); return; }
      return;  // swallow other keys in Present mode
    }

    // Core building actions get single-key shortcuts: drawing a full-sized
    // tree is dozens of clicks otherwise. They route through the toolbar
    // buttons so every guard those already apply (Merge needs exactly two
    // nodes selected, Project needs one) is reused rather than duplicated.
    // Shift+M: merge the holding-area piece into the tree in one keystroke,
    // doing the two selections that are mechanical and stopping at the label.
    if (!typing && !e.metaKey && !e.ctrlKey && !e.altKey && e.shiftKey &&
        (e.key === 'm' || e.key === 'M')) {
      e.preventDefault();
      quickMergeWithMainTree();
      return;
    }

    if (!typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
      var quick = null;
      if (e.key === 'n' || e.key === 'N') quick = 'btnAdd';
      else if (e.key === 'm' || e.key === 'M') quick = 'btnMerge';
      else if (e.key === 'p' || e.key === 'P') quick = 'btnProject';
      if (quick) {
        var qb = document.getElementById(quick);
        if (qb && !qb.disabled) { e.preventDefault(); qb.click(); return; }
      }
    }

    var meta = e.metaKey || e.ctrlKey;
    if (meta && (e.key === '=' || e.key === '+')) { e.preventDefault(); zoomStep(1); return; }
    if (meta && e.key === '-')                    { e.preventDefault(); zoomStep(-1); return; }
    if (meta && e.key === '0')                    { e.preventDefault(); setZoom(1); return; }
    if (meta && e.key === '1')                    { e.preventDefault(); zoomToFit(); return; }
    // Mod+Left / Mod+Right: the previous / next tree file in the folder. Not
    // while typing, where the same keys move the caret by a word.
    if (meta && !typing && !e.shiftKey && !e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      stepFileInFolder(e.key === 'ArrowRight' ? 1 : -1);
      return;
    }

    if (meta && (e.key === 'z' || e.key === 'Z')) {
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    } else if (meta && (e.key === 'y' || e.key === 'Y')) {
      e.preventDefault();
      redo();
    } else if (meta && (e.key === 's' || e.key === 'S')) {
      e.preventDefault();
      saveToFile();
    } else if (meta && (e.key === 'o' || e.key === 'O')) {
      e.preventDefault();
      document.getElementById('fileOpenInput').click();
    } else if (meta && e.shiftKey && (e.key === 'p' || e.key === 'P')) {
      e.preventDefault();
      if (selectedIds.length === 1) {
        document.getElementById('btnProject').click();
      }
    } else if (meta && (e.key === 'p' || e.key === 'P')) {
      // Mod+P enters the presentation (and leaves it, above). The browser
      // would print; a page without a print layout has nothing to print.
      e.preventDefault();
      if (hasDrawableTree()) enterPresent();
    } else if (meta && (e.key === 'c' || e.key === 'C')) {
      // Cmd/Ctrl+C → copy selection. Decides between node-subtree copy
      // and annotation copy based on what's currently selected. Skip if
      // target is a regular input/textarea (OS handles text copy there).
      var tagC = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
      if (tagC === 'INPUT' || tagC === 'TEXTAREA') return;
      // Also let it through if there's an active text selection
      var s = window.getSelection && window.getSelection();
      if (s && s.toString && s.toString().length > 0) return;
      if (selectedAnnotationIds.length > 0) {
        e.preventDefault();
        copySelectedAnnotationsToClipboard();
      } else if (selectedIds.length === 1) {
        e.preventDefault();
        copySubtreeToClipboard(selectedIds[0]);
      }
    } else if (meta && (e.key === 'v' || e.key === 'V')) {
      // Cmd/Ctrl+V → paste whatever was last copied (annotation or subtree).
      var tagV = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
      if (tagV === 'INPUT' || tagV === 'TEXTAREA') return;
      if (lastClipboardKind === 'annotation' && annotationClipboard) {
        e.preventDefault();
        pasteAnnotationFromClipboard();
      } else if (lastClipboardKind === 'subtree' && subtreeClipboard) {
        e.preventDefault();
        pasteSubtreeFromClipboard();
      }
    } else if (meta && (e.key === ']')) {
      // Cmd+] / Cmd+Shift+] → bring forward / bring to front (annotation)
      if (selectedAnnotationIds.length > 0) {
        e.preventDefault();
        arrangeAnnotation(selectedAnnotationIds[0], e.shiftKey ? 'front' : 'forward');
      }
    } else if (meta && (e.key === '[')) {
      // Cmd+[ / Cmd+Shift+[ → send backward / send to back (annotation)
      if (selectedAnnotationIds.length > 0) {
        e.preventDefault();
        arrangeAnnotation(selectedAnnotationIds[0], e.shiftKey ? 'back' : 'backward');
      }
    } else if (meta && e.altKey && (e.key === 'n' || e.key === 'N' || e.code === 'KeyN')) {
      // The key CODE as well: on a Mac the Option key can turn the letter
      // into a dead key or a symbol before the page sees the key value.
      // NEW DOCUMENT. Mod+N is a browser-reserved combination — it opens a
      // window and a page cannot preventDefault it — which the branch here used
      // to acknowledge by doing nothing at all, while the File menu and the help
      // panel both went on printing Mod+N. Three places promising a key, one of
      // them knowing it could never fire.
      //
      // Mod+Shift+N is reserved too (an incognito window), so the modifier that
      // is left is Alt. The letter stays N because bare N already makes a node
      // and the two readings of N are worth keeping together.
      e.preventDefault();
      newDocument();
    } else if (meta && !e.altKey && (e.key === 'n' || e.key === 'N')) {
      // Bare Mod+N still belongs to the browser. Left alone deliberately: a page
      // that swallowed it would break the window the reader asked for.
    } else if (!meta && !e.shiftKey && !e.altKey && (e.key === 'm' || e.key === 'M')) {
      // Bare M → Merge (when two nodes selected). Bare letter shortcuts
      // only fire when no modifier is held; this guard also keeps them
      // from stealing keystrokes from <input> fields (their keydowns
      // never reach here because we returned early on rich-input above,
      // and plain <input> elements are not the focus target in normal
      // tree-editing flow).
      if (selectedIds.length === 2) {
        e.preventDefault();
        document.getElementById('btnMerge').click();
      }
    } else if (!meta && !e.shiftKey && !e.altKey && (e.key === 'p' || e.key === 'P')) {
      // Bare P → Project (when exactly one node selected)
      if (selectedIds.length === 1) {
        e.preventDefault();
        document.getElementById('btnProject').click();
      }
    } else if (!meta && !e.shiftKey && !e.altKey && (e.key === 'n' || e.key === 'N')) {
      // Bare N → new Node. Like M/P, only fires with no modifier and never
      // steals input keystrokes (rich-input returns early above, and plain
      // inputs aren't the focus target in normal tree editing). No selection
      // is required — a node can be created any time.
      var tagN = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
      if (tagN === 'INPUT' || tagN === 'TEXTAREA') return;
      e.preventDefault();
      document.getElementById('btnAdd').click();
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      // Three cases depending on what is selected:
      //   1. All selected nodes are in stash → delete stash subtrees (one undo step).
      //   2. A single main-tree node is selected:
      //        - Internal node: Shift+Delete = delete subtree, otherwise unmerge.
      //        - Leaf:           always delete subtree (leaves can't be unmerged).
      //   3. Multiple main-tree nodes selected → ignore (ambiguous).
      //   4. Mix of stash + main-tree → ignore (also ambiguous).
      if (selectedIds.length === 0) return;
      var mainTreeId = findMainTreeId();
      var stashRootsToDelete = {};
      var mainTreeSelected = [];
      for (var si = 0; si < selectedIds.length; si++) {
        var rt = getRoot(selectedIds[si]);
        if (!rt) continue;
        if (rt.id === mainTreeId) {
          mainTreeSelected.push(selectedIds[si]);
        } else {
          stashRootsToDelete[rt.id] = true;
        }
      }
      var stashIds = Object.keys(stashRootsToDelete).map(function(s) { return parseInt(s, 10); });

      if (stashIds.length > 0 && mainTreeSelected.length === 0) {
        // Pure stash selection → batch delete
        e.preventDefault();
        deleteStashSubtrees(stashIds);
      } else if (mainTreeSelected.length === 1 && stashIds.length === 0) {
        // Single main-tree node
        e.preventDefault();
        var targetId = mainTreeSelected[0];
        var targetNode = nodes[targetId];
        if (!targetNode) return;
        if (e.shiftKey || targetNode.isLeaf) {
          // Shift+Delete OR leaf node → delete subtree
          deleteSubtreeFromTree(targetId);
        } else {
          // Internal node + plain Delete → unmerge
          unmergeNode(targetId);
        }
      }
      // Mixed selection or multi main-tree nodes: do nothing
    }
  });

  bindFormatBar();

  // Language switcher
  document.getElementById('btnLang').addEventListener('click', function(e) {
    e.stopPropagation();
    toggleLang();
  });
  // Apply initial translation
  applyI18nToDOM();

  window.addEventListener('resize', function() { render(); });

  // Read the remembered save folders now, long before any Save is clicked:
  // the click itself cannot afford to wait for them (see saveBlob).
  loadRememberedSaveLocations();

  // Try to restore from autosave first; if nothing there, start with empty state
  var restored = loadAutosave();
  if (!restored) {
    // A blank canvas at startup is a new document in every sense except that
    // newDocument was not the thing that made it. The stored default was read
    // only inside that function, so on a browser opening the program for the
    // first time it was never read at all.
    seedNewDocumentColors();
    snapshot();
    render();
  }
  // Startup is not an edit. snapshot() above goes through scheduleAutosave and
  // would otherwise leave the flag set before the reader has touched anything.
  markDocumentSaved();
  // The course setup: menus a course hides leave the bar, and their checks
  // are switched off, before the reader sees anything.
  applyFeatureVisibility();
  // The Present button names its key; the help lists it with the others.
  document.getElementById('btnPresent').title = fmtShortcut('Mod+P');
