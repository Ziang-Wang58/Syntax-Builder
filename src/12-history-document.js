  // ============================================================
  // HISTORY
  // ============================================================
  function snapshot() {
    var snap = JSON.parse(JSON.stringify({
      nextId: nextId, nodes: nodes, firstSide: firstSide,
      movementMeta: movementMeta,
      lfMode: lfMode,
      annotations: annotations,
      nextAnnotationId: nextAnnotationId
    }));
    editHistory = editHistory.slice(0, historyIndex + 1);
    editHistory.push(snap);
    historyIndex = editHistory.length - 1;
    if (editHistory.length > 50) {
      editHistory.shift();
      historyIndex--;
    }
    scheduleAutosave();
  }
  function undo() {
    if (historyIndex <= 0) return;
    historyIndex--;
    var snap = editHistory[historyIndex];
    nextId = snap.nextId;
    nodes = JSON.parse(JSON.stringify(snap.nodes));
    firstSide = snap.firstSide || 'right';
    movementMeta = snap.movementMeta ? JSON.parse(JSON.stringify(snap.movementMeta)) : {};
    lfMode = !!snap.lfMode;
    annotations = Array.isArray(snap.annotations) ? JSON.parse(JSON.stringify(snap.annotations)) : [];
    nextAnnotationId = snap.nextAnnotationId || 1;
    selectedAnnotationIds = [];
    editingAnnotationId = null;
    selectedIds = [];
    scheduleAutosave();
    render();
  }
  function redo() {
    if (historyIndex >= editHistory.length - 1) return;
    historyIndex++;
    var snap = editHistory[historyIndex];
    nextId = snap.nextId;
    nodes = JSON.parse(JSON.stringify(snap.nodes));
    firstSide = snap.firstSide || 'right';
    movementMeta = snap.movementMeta ? JSON.parse(JSON.stringify(snap.movementMeta)) : {};
    lfMode = !!snap.lfMode;
    annotations = Array.isArray(snap.annotations) ? JSON.parse(JSON.stringify(snap.annotations)) : [];
    nextAnnotationId = snap.nextAnnotationId || 1;
    selectedAnnotationIds = [];
    editingAnnotationId = null;
    selectedIds = [];
    scheduleAutosave();
    render();
  }

  // ============================================================
  // SAVE / LOAD
  // Format version 1.
  // The shape is stable: future versions either add new optional fields
  // (always backwards-compatible) or bump the version and provide a migration.
  // ============================================================
  var FORMAT_VERSION = 1;

  // The name written into a saved file. It is a LABEL — the loader has never
  // read it — so it can follow the product's name. Files already on disk carry
  // the old one, so both are accepted; a check added later must consult
  // KNOWN_APP_IDS rather than compare against APP_ID, or every tree saved
  // before this build stops opening.
  var APP_ID = 'syntax-builder';
  var KNOWN_APP_IDS = ['syntax-builder', 'merge-syntax-tree'];
  function isKnownAppId(id) {
    // A file with no app field at all is accepted: it never mattered before.
    if (!id) return true;
    for (var i = 0; i < KNOWN_APP_IDS.length; i++) if (id === KNOWN_APP_IDS[i]) return true;
    return false;
  }
  var STORAGE_KEY = 'merge.syntaxtree.autosave.v1';

  // ----- Document name -----
  // The name shown top-right. null means the tree has never been named, in
  // which case the localized "untitled" placeholder is shown. It is set when
  // a file is opened or saved, travels with the saved state, and is restored
  // by autosave, so a named tree keeps its name across reloads.
  var currentDocName = null;
  function stripFileExtension(name) {
    return String(name || '').replace(/\.(tree|json)$/i, '');
  }
  function setDocName(name) {
    var clean = stripFileExtension(name).trim();
    currentDocName = clean || null;
    renderDocName();
  }
  function renderDocName() {
    var el = document.querySelector('.doc-name');
    if (!el) return;
    if (currentDocName) {
      el.textContent = currentDocName;
      el.removeAttribute('data-i18n');       // stop i18n from overwriting it
      el.classList.add('doc-name-set');
    } else {
      el.setAttribute('data-i18n', 'doc.untitled');
      el.textContent = t('doc.untitled');
      el.classList.remove('doc-name-set');
    }
  }

  function serializeState() {
    return {
      version: FORMAT_VERSION,
      app: APP_ID,
      savedAt: new Date().toISOString(),
      docName: currentDocName,
      data: {
        nextId: nextId,
        nodes: nodes,
        firstSide: firstSide,
        movementMeta: movementMeta,
        lfMode: lfMode,
        annotations: annotations,
        nextAnnotationId: nextAnnotationId,
        docLabelColor: docLabelColor,
        docWordColor: docWordColor
      }
    };
  }

  // Apply a serialized state. Handles older versions via migrations if needed.
  function loadState(serialized) {
    if (!serialized || typeof serialized !== 'object') {
      throw new Error('Invalid file format');
    }
    if (!serialized.data || !serialized.data.nodes) {
      throw new Error('Missing tree data');
    }
    if (!isKnownAppId(serialized.app)) {
      throw new Error('Not a tree file from this program: ' + serialized.app);
    }
    var v = serialized.version || 1;
    var data = serialized.data;
    // future: migrations go here, e.g. if (v < 2) data = migrateV1ToV2(data);
    if (v > FORMAT_VERSION) {
      // file was saved by a newer version of the app — try to load anyway, but warn
      console.warn('File saved by a newer version (' + v + '). Attempting to load.');
    }

    // Restore the document name if the file carries one (older files do not).
    if (typeof serialized.docName === 'string' && serialized.docName) {
      setDocName(serialized.docName);
    }
    nextId = data.nextId || 1;
    // Deep-clone to make sure we don't share references with the loaded object
    nodes = JSON.parse(JSON.stringify(data.nodes));
    firstSide = data.firstSide || 'left';
    // Absent in files written before v238, and absent means follow the skin,
    // so an older tree opens looking exactly as it did.
    docLabelColor = data.docLabelColor || null;
    docWordColor = data.docWordColor || null;
    movementMeta = (data.movementMeta && typeof data.movementMeta === 'object')
      ? JSON.parse(JSON.stringify(data.movementMeta))
      : {};
    // Absent in files written before this was introduced, and absent means the
    // tree never passed Spell-Out — which is what an older tree was.
    lfMode = !!data.lfMode;
    // Annotations: optional field, default empty list
    annotations = Array.isArray(data.annotations)
      ? JSON.parse(JSON.stringify(data.annotations))
      : [];
    nextAnnotationId = data.nextAnnotationId || (annotations.length > 0
      ? Math.max.apply(null, annotations.map(function(a) { return a.id; })) + 1
      : 1);
    selectedAnnotationIds = [];
    editingAnnotationId = null;
    selectedIds = [];

    // Backfill missing fields on each node (defensive, in case file was hand-edited
    // or saved by an older version that didn't have a field)
    var keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var n = nodes[keys[i]];
      if (n.label === undefined) n.label = '';
      // Migrate old multi-line array format (node.words = [a, b, c]) to the
      // new three-field format (aboveWords / word / belowWords).
      if (Array.isArray(n.words)) {
        if (n.words.length > 0) {
          n.word = n.words[0];
          n.belowWords = n.words.slice(1);
        }
        delete n.words;
      }
      // Ensure all three fields exist
      if (n.word === undefined || n.word === null) n.word = '';
      if (!Array.isArray(n.aboveWords)) n.aboveWords = [];
      if (!Array.isArray(n.belowWords)) n.belowWords = [];
      if (n.children === undefined) n.children = [];
      if (n.parentId === undefined) n.parentId = null;
      if (n.isLeaf === undefined) n.isLeaf = (n.children.length === 0);
      if (n.triangle === undefined) n.triangle = false;
      if (n.triangleScale === undefined) n.triangleScale = 1.0;
    }

    // Reset history with this state as the only entry
    editHistory = [];
    historyIndex = -1;
    snapshot();
    render();
    // After loading a file, scroll the canvas back to the top-center so
    // the user sees the tree's root rather than wherever they happened
    // to have scrolled in the previous session/file.
    scrollCanvasToTreeTop();
  }

  // Scroll the canvas-area so the tree's top is visible and horizontally
  // centered in the viewport. Called when opening a file, loading the
  // autosave, or starting a new file. Does nothing in normal edits so
  // the user's scroll position is preserved.
  function scrollCanvasToTreeTop() {
    var canvasArea = document.getElementById('canvasArea');
    if (!canvasArea) return;
    if (!lastMainTreeViewBounds) {
      canvasArea.scrollTop = 0;
      canvasArea.scrollLeft = 0;
      return;
    }
    var b = lastMainTreeViewBounds;
    var treeCenterX = (b.minX + b.maxX) / 2;
    var viewportW = canvasArea.clientWidth;
    var targetLeft = Math.max(0, treeCenterX - viewportW / 2);
    canvasArea.scrollLeft = targetLeft;
    canvasArea.scrollTop = 0;
  }

  function saveToFile() {
    var serialized = serializeState();
    var json = JSON.stringify(serialized, null, 2);
    var blob = new Blob([json], { type: 'application/json' });
    // Pick a default filename — first non-empty top label, else 'tree'
    var firstLabel = '';
    var keys2 = Object.keys(nodes);
    for (var j = 0; j < keys2.length; j++) {
      var nn = nodes[keys2[j]];
      if (nn.parentId === null && !nn.isLeaf && !nn.isStashRoot && nn.label) {
        firstLabel = richToPlain(nn.label);
        break;
      }
    }
    var safeName = (firstLabel || 'tree').replace(/[^A-Za-z0-9_\-]/g, '_').slice(0, 32) + '.tree';
    saveBlob(blob, {
      suggestedName: safeName,
      mimeType: 'application/json',
      extension: 'json',
      description: 'Tree JSON file',
      rememberAs: 'sbTree',
      onSaved: function(finalName) { setDocName(finalName); markDocumentSaved(); }
    });
  }

  function openFromFile(file) {
    var reader = new FileReader();
    reader.onload = function(e) {
      try {
        var parsed = JSON.parse(e.target.result);
        loadState(parsed);
        // The file's own name wins over any name stored inside it — that is
        // what the user sees in their folder.
        if (file && file.name) setDocName(file.name);
        markDocumentSaved();
      } catch (err) {
        showNotice(t('alert.loadFail', { msg: err.message }));
      }
    };
    reader.onerror = function() {
      showNotice(t('alert.readFail'));
    };
    reader.readAsText(file);
  }

  // ----- AUTOSAVE to localStorage -----
  var autosaveTimer = null;
  // UNEXPORTED CHANGES
  // ------------------------------------------------------------
  // The tree is kept in localStorage, which survives a reload but not much
  // else: Safari clears the storage of a site left alone for seven days, and
  // none of it follows a reader to another machine. A tree that was never
  // saved to a file is therefore genuinely at risk, and closing the tab is
  // where that becomes irreversible.
  //
  // The flag is set inside scheduleAutosave rather than at each editing
  // command, because that function is already the one place every document
  // change passes through — pushHistory, undo and redo all call it. Anything
  // that changes the document schedules a save by construction, so nothing
  // has to be remembered when a new command is added.
  //
  // WHAT THIS DOES NOT COVER: a tree edited in an earlier session and never
  // exported. The flag starts clean, so opening the program and closing it
  // again asks nothing, which is the right trade — a prompt that appears when
  // nothing happened is a prompt people learn to dismiss unread.
  var docDirty = false;
  var suppressUnloadPrompt = false;

  function markDocumentSaved() { docDirty = false; }

  window.addEventListener('beforeunload', function(ev) {
    // Restore defaults reloads the page on purpose and has already written the
    // tree out, so it must not be met with a browser warning.
    if (suppressUnloadPrompt) return;
    if (!docDirty) return;
    if (Object.keys(nodes).length === 0) return;
    ev.preventDefault();
    ev.returnValue = '';
    return '';
  });

  function scheduleAutosave() {
    docDirty = true;
    if (autosaveTimer) clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(function() {
      try {
        var json = JSON.stringify(serializeState());
        localStorage.setItem(STORAGE_KEY, json);
      } catch (e) {
        // localStorage might be full or disabled — silently ignore
      }
    }, 300);
  }
  function loadAutosave() {
    try {
      var json = localStorage.getItem(STORAGE_KEY);
      if (!json) return false;
      var parsed = JSON.parse(json);
      if (!parsed.data || !parsed.data.nodes) return false;
      // Don't load if it's empty
      if (Object.keys(parsed.data.nodes).length === 0) return false;
      loadState(parsed);
      return true;
    } catch (e) {
      console.warn('Autosave load failed:', e);
      return false;
    }
  }
  function clearAutosave() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
  }

  // ============================================================
  // EXPORT IMAGE — PNG / JPEG / SVG
  // ============================================================
  var EXPORT_PADDING = 24;  // margin around the tree in the exported image

  // Find the main tree (largest non-leaf root). Returns the root id, or null.
  // Which node in the holding area should the next merge take? Building a tree
  // bottom-up means a long run of: make a node, select it, select the tree's
  // root, merge. The two selections are mechanical — the holding area usually
  // holds exactly the piece just made, and the target is always the root — so
  // they can be worked out rather than clicked.
  //
  // A selected holding-area node wins, since an explicit choice should not be
  // second-guessed. Failing that, the sole occupant is taken. With several and
  // none selected there is no basis for choosing, so nothing happens.
  // The holding area in the order it is shown, which is the order the roots
  // come back in, which is ascending id: the order the pieces were made. The
  // renderer builds its list the same way, so "the first two" means the same
  // thing to the reader as it does here.
  // STATES which root is the main tree instead of leaving it to be inferred.
  // findMainTreeId reads the first unflagged non-leaf root in id order, so two
  // unflagged roots means the older one wins — which is an answer about when
  // things were built, not about which one the reader is working on. Marking
  // every other root keeps exactly one unflagged, so the inference has only one
  // answer to find.
  function setMainTree(rootId) {
    var roots = getRootIds();
    for (var i = 0; i < roots.length; i++) {
      var r = nodes[roots[i]];
      if (!r) continue;
      if (roots[i] === rootId) delete r.isStashRoot;
      else if (!r.isLeaf) r.isStashRoot = true;
    }
  }

  function stashIdsInOrder() {
    var rootIds = getRootIds(), mainId = null, stash = [];
    for (var i = 0; i < rootIds.length; i++) {
      var rn = nodes[rootIds[i]];
      if (rn && !rn.isLeaf && !rn.isStashRoot && mainId === null) mainId = rootIds[i];
      else stash.push(rootIds[i]);
    }
    return stash;
  }

  function stashNodeForQuickMerge() {
    // The holding area is EVERY root except the main tree, which render()
    // defines as the first root that is neither a leaf nor flagged as a stash
    // root. Testing isStashRoot alone was wrong: that flag is set on a pasted
    // subtree so it stays put despite being an internal node, and a freshly
    // made leaf never carries it — which is precisely the case this shortcut
    // exists for, so it never fired.
    var stash = stashIdsInOrder();
    if (!stash.length) return null;

    // A SELECTED PIECE WINS, and it is looked for in SELECTION order rather
    // than in pane order. That distinction did not matter while selecting meant
    // clicking; the number keys make holding two pieces easy, and elsewhere in
    // the program the order they were chosen in is what Merge reads, so it
    // would be strange for this one shortcut to read the pane instead.
    for (var i = 0; i < selectedIds.length; i++) {
      if (stash.indexOf(selectedIds[i]) >= 0) return selectedIds[i];
    }

    // NOTHING SELECTED: the first piece in the pane. It used to give up unless
    // the holding area held exactly one, so with two pieces waiting the
    // shortcut silently did nothing — and a shortcut that does nothing is
    // indistinguishable from one that is not bound. The first piece is what the
    // numbering already calls 1, so the fallback is the one the reader can name.
    return stash[0];
  }

  // Select the holding-area piece and the main tree's root, then open the merge
  // popup. The label field is what the user actually has to think about, so
  // that is where this stops; it does not merge behind their back.
  function quickMergeWithMainTree() {
    var mainId = findMainTreeId();

    // ONE NODE SELECTED INSIDE THE TREE MEANS INTERNAL MERGE, and it takes
    // precedence over the holding area. Until now the selection was ignored
    // here entirely: selecting something in the tree and pressing this merged
    // holding-area piece 1 instead, which is not what anyone selecting a node
    // was asking for.
    //
    // It builds no merge of its own — it fills in the second half of the
    // selection and presses the same button, so movement, the adjunction
    // dispatch and the label popup all behave exactly as they do by hand. A
    // separate path here would have been a second implementation of internal
    // merge to keep in step with the first.
    if (mainId !== null && selectedIds.length === 1) {
      var sel = nodes[selectedIds[0]];
      var selRoot = sel ? getRoot(sel.id) : null;
      if (selRoot && selRoot.id === mainId) {
        // The root cannot merge with itself, and silently doing nothing would
        // be indistinguishable from the shortcut not being bound.
        if (sel.id === mainId) {
          showNotice(t('notice.quickMerge.rootWithItself'));
          return;
        }
        // Same order as by hand: the moved piece first, then the tree.
        selectedIds = [sel.id, mainId];
        render();
        var btnI = document.getElementById('btnMerge');
        if (btnI && !btnI.disabled) btnI.click();
        return;
      }
    }

    // WITH NOTHING ON THE CANVAS there is no tree to merge INTO, and the
    // shortcut used to do nothing but explain itself. Building a tree starts by
    // joining two pieces that are both still in the holding area, so that is
    // what it does instead: the first two, in the order they are shown. If two
    // pieces happen to be selected, those are taken — selecting is the reader
    // saying which, and it should not be overruled by the order they were made.
    if (mainId === null) {
      var stash = stashIdsInOrder();
      var picked = [];
      for (var q = 0; q < stash.length; q++) {
        if (selectedIds.indexOf(stash[q]) >= 0) picked.push(stash[q]);
      }
      if (picked.length < 2) picked = stash.slice(0, 2);
      if (picked.length < 2) { showNotice(t('notice.quickMerge.unavailable')); return; }
      selectedIds = [picked[0], picked[1]];
      render();
      var btn0 = document.getElementById('btnMerge');
      if (btn0 && !btn0.disabled) btn0.click();
      return;
    }
    var stashId = stashNodeForQuickMerge();
    if (stashId === null || stashId === mainId) {
      showNotice(t('notice.quickMerge.unavailable'));
      return;
    }
    // Same order as doing it by hand: the new piece first, then the tree. Which
    // side each ends up on is governed by the first-side setting, as always.
    selectedIds = [stashId, mainId];
    render();
    var btn = document.getElementById('btnMerge');
    if (btn && !btn.disabled) btn.click();
  }

  // SKIPS HOLDING-AREA ROOTS, which render and stashIdsInOrder have always done
  // and this did not. The three answered the same question differently: a piece
  // sent to the holding area was drawn in the pane, counted as a holding-area
  // item, and simultaneously reported here as the main tree. Shift+M then found
  // the piece it meant to merge and the tree it meant to merge into were the
  // same node, refused, and explained itself — which read as the shortcut being
  // broken by a holding area it should have handled.
  //
  // The rule is stated once here now; stashIdsInOrder is its complement.
  function findMainTreeId() {
    var rootIds = getRootIds();
    for (var i = 0; i < rootIds.length; i++) {
      var rn = nodes[rootIds[i]];
      if (rn && !rn.isLeaf && !rn.isStashRoot) return rootIds[i];
    }
    // No internal-node tree on the canvas. A lone leaf is a tree to merge into;
    // one that was deliberately put in the holding area is not.
    if (rootIds.length === 1 && nodes[rootIds[0]] && !nodes[rootIds[0]].isStashRoot) {
      return rootIds[0];
    }
    return null;
  }

  // STEP THROUGH THE FOLDER. Mod+Left and Mod+Right open the previous and the
  // next tree file in a folder the reader has pointed at once. A browser
  // cannot see the folder a file came from -- an opened file carries no
  // parent -- so the first step asks for the folder with the directory
  // picker, and the handle is kept where the save locations are kept, so the
  // next session asks only for permission. Chromium has the picker; Firefox
  // and Safari do not, and the step says so rather than doing nothing.
  //
  // The list is the .json files of the folder in natural order (2 before
  // 10), the current file found by the document name; at either end the
  // step stops and says so, and a name not in the folder steps to its first
  // or last file. Opening goes through the same routine as the Open menu.
  var TREE_FOLDER_KIND = 'sbTreeFolder';
  var treeFolderHandle = null;
  function naturalCompare(a, b) {
    return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
  }
  function listTreeFiles(dir) {
    var it = dir.entries(), names = [];
    function next() {
      return it.next().then(function (r) {
        if (r.done) return names;
        var name = r.value[0], h = r.value[1];
        if (h && h.kind === 'file' && /\.json$/i.test(name)) names.push(name);
        return next();
      });
    }
    return next().then(function (out) { out.sort(naturalCompare); return out; });
  }
  function ensureReadable(dir) {
    if (typeof dir.queryPermission !== 'function') return Promise.resolve(dir);
    return dir.queryPermission({ mode: 'read' }).then(function (st) {
      if (st === 'granted') return dir;
      return dir.requestPermission({ mode: 'read' }).then(function (st2) {
        if (st2 !== 'granted') throw new Error('denied');
        return dir;
      });
    });
  }
  function stepFileInFolder(delta) {
    if (typeof window.showDirectoryPicker !== 'function') { showNotice(t('file.step.unsupported')); return; }
    var remembered = treeFolderHandle || rememberedSaveHandles[TREE_FOLDER_KIND] || null;
    var picked = remembered ? Promise.resolve(remembered) : window.showDirectoryPicker({ mode: 'read' });
    picked.then(ensureReadable).then(function (dir) {
      treeFolderHandle = dir;
      rememberSaveLocation(TREE_FOLDER_KIND, dir);
      return listTreeFiles(dir).then(function (names) {
        if (!names.length) { showNotice(t('file.step.none')); return; }
        var cur = -1;
        for (var i = 0; i < names.length; i++) {
          if (currentDocName && stripFileExtension(names[i]) === stripFileExtension(currentDocName)) { cur = i; break; }
        }
        var next = cur < 0 ? (delta > 0 ? 0 : names.length - 1) : cur + delta;
        if (next < 0) { showNotice(t('file.step.first')); return; }
        if (next >= names.length) { showNotice(t('file.step.last')); return; }
        return dir.getFileHandle(names[next]).then(function (fh) { return fh.getFile(); }).then(function (file) {
          openFromFile(file);
          showNotice(t('file.step.opened', { name: names[next], i: next + 1, n: names.length }));
        });
      });
    }).catch(function (e) {
      if (e && e.name === 'AbortError') return;            // the picker was closed
      if (e && e.message === 'denied') { treeFolderHandle = null; return; }
      showNotice(t('file.step.failed'));
    });
  }
