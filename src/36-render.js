  // Show a notice at the bottom of the canvas. Stays visible until the next
  // call to showCanvasNotice (or clearCanvasNotice). This is intentional —
  // teachers want to see the warning while inspecting the result, not have it
  // disappear in 4 seconds.
  function showCanvasNotice(message) {
    var existing = document.querySelector('.canvas-notice');
    if (existing) existing.remove();
    var notice = document.createElement('div');
    notice.className = 'canvas-notice';
    notice.textContent = message;
    // Allow user to dismiss by clicking
    notice.style.pointerEvents = 'auto';
    notice.style.cursor = 'pointer';
    notice.title = 'Click to dismiss';
    notice.addEventListener('click', function() {
      notice.classList.add('fading');
      setTimeout(function() { if (notice.parentNode) notice.remove(); }, 400);
    });
    mountOverlay(notice, 'top-center');
  }
  function clearCanvasNotice() {
    var existing = document.querySelector('.canvas-notice');
    if (existing) existing.remove();
  }

  function toggleSelect(id) {
    var idx = selectedIds.indexOf(id);
    if (idx >= 0) {
      selectedIds.splice(idx, 1);
    } else {
      if (selectedIds.length >= 2) selectedIds.shift();
      selectedIds.push(id);
    }
    render();
  }

  function clearSelection() {
    if (selectedIds.length === 0) return;
    selectedIds = [];
    render();
  }

  function toggleFirstSide() {
    firstSide = firstSide === 'right' ? 'left' : 'right';
    render();
  }

  function escapeXml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // ============================================================
  // RENDER
  // ============================================================
  // Render the stash pane into its own SVG so it can scroll independently
  // from the main canvas. The SVG sizes itself to fit all stash items.
  function renderStashPane(stashIds) {
    if (stashIds.length === 0) {
      stashSvg.innerHTML = '';
      stashSvg.setAttribute('height', '0');
      return;
    }

    var stashY = 12;  // top padding inside the scroll area
    var stashMarkup = '';
    var anyStashArrow = false;  // marker defs are emitted once, at the end, if any card needs them
    // Pane width — derived from the actual rendered stash pane so the
    // user-resized width takes effect immediately. Subtract a small
    // right margin so cards don't kiss the scrollbar.
    var stashPaneEl = document.getElementById('stashPane');
    var actualPaneW = stashPaneEl ? stashPaneEl.clientWidth : 220;
    var paneW = actualPaneW - 12;
    // We want the cards to be horizontally centered in the pane

    for (var s = 0; s < stashIds.length; s++) {
      var stashRootId = stashIds[s];
      layoutSubtree(stashRootId);
      var sb = computeBounds(stashRootId);

      // Determine box width first so we can center it within the pane
      var subtreeW = sb.maxX - sb.minX;
      var subtreeH = sb.maxY - sb.minY;
      var boxW = subtreeW + STASH_BOX_PAD_X * 2;
      var boxH = subtreeH + STASH_BOX_PAD_Y * 2;
      if (boxW < 64) boxW = 64;
      // Cap box width to fit inside the pane
      var maxBoxW = paneW;
      if (boxW > maxBoxW) boxW = maxBoxW;

      // Center horizontally inside the pane
      var boxX = (paneW - boxW) / 2 + 6;  // 6 = a small left margin
      var boxY = stashY;

      // Position the subtree so it sits centered inside the box
      var subtreeCenterX = boxX + boxW / 2;
      var sxOffset = subtreeCenterX - (sb.minX + subtreeW / 2);
      var syOffset = (boxY + STASH_BOX_PAD_Y) - sb.minY;
      applyOffset(stashRootId, sxOffset, syOffset);

      // A chain inside this piece is drawn here, in the pane, in the piece's
      // own coordinates — not on the canvas, where those coordinates mean
      // nothing. Inert: no handle and no pointer, since the arrow controls
      // listen on the canvas SVG. The arc can bow below the tree, so the card
      // grows to hold it instead of letting it spill onto the next card.
      var stashArrows = renderMovementArrows(false, stashRootId, { inert: true, noDefs: true });
      if (stashArrows) {
        anyStashArrow = true;
        if (_arrowExtent && _arrowExtent.maxY !== -Infinity) {
          var needH = (_arrowExtent.maxY + STASH_BOX_PAD_Y) - boxY;
          if (needH > boxH) boxH = needH;
        }
      }

      // Group everything for this stash item
      stashMarkup += '<g class="stash-card" data-stash-id="' + stashRootId + '">';

      // Background box
      stashMarkup +=
        '<rect x="' + boxX + '" y="' + boxY + '" width="' + boxW + '" height="' + boxH + '" ' +
        'rx="' + STASH_BOX_RADIUS + '" ry="' + STASH_BOX_RADIUS + '" ' +
        'fill="' + screenSurface + '" stroke="' + screenGhost + '" stroke-width="0.8" stroke-dasharray="4 3" ' +
        'style="pointer-events:none;"/>';

      // Numeral in the top-left corner. It was already here as a count; from
      // v247 it is also the key that selects this item, so the first nine are
      // drawn a shade stronger than the rest — past nine there is no key, and a
      // number that looks like a shortcut but is not would be worse than none.
      stashMarkup +=
        '<text x="' + (boxX + 6) + '" y="' + (boxY + 12) + '" ' +
        'font-family="JetBrains Mono, Menlo, Consolas, monospace" font-size="9" ' +
        'fill="' + (s < 9 ? screenInk : screenFaint) + '" ' +
        'opacity="' + (s < 9 ? '0.85' : '0.5') + '" ' +
        'style="pointer-events:none;user-select:none;">' +
        (s + 1) + '</text>';

      // The actual subtree, and its arrows on top of it
      stashMarkup += renderSubtreeSVG(stashRootId);
      stashMarkup += stashArrows;

      // Delete button — small ✕ in a circle at the top-right
      var btnCx = boxX + boxW - 9;
      var btnCy = boxY + 9;
      stashMarkup +=
        '<g class="stash-delete-btn" data-stash-id="' + stashRootId + '" style="cursor:pointer;">' +
          '<circle cx="' + btnCx + '" cy="' + btnCy + '" r="8" fill="' + screenSurface + '" stroke="' + screenInkStrong + '" stroke-width="0.8"/>' +
          '<line x1="' + (btnCx - 3) + '" y1="' + (btnCy - 3) + '" x2="' + (btnCx + 3) + '" y2="' + (btnCy + 3) + '" stroke="#1B1A17" stroke-width="1.2" stroke-linecap="round"/>' +
          '<line x1="' + (btnCx + 3) + '" y1="' + (btnCy - 3) + '" x2="' + (btnCx - 3) + '" y2="' + (btnCy + 3) + '" stroke="#1B1A17" stroke-width="1.2" stroke-linecap="round"/>' +
        '</g>';

      stashMarkup += '</g>';
      stashY = boxY + boxH + STASH_GAP;
    }

    var totalHeight = stashY + 12;  // bottom padding
    stashSvg.setAttribute('viewBox', '0 0 ' + paneW + ' ' + totalHeight);
    stashSvg.setAttribute('width', paneW);
    stashSvg.setAttribute('height', totalHeight);
    stashSvg.innerHTML = (anyStashArrow ? movementArrowDefs(false) : '') + stashMarkup;
  }

  // Resize the canvas-content div (and the SVG inside it) so it's at
  // least as big as the rendered tree plus annotations, with some
  // breathing room. When the content exceeds the viewport, the canvas-
  // area shows scroll bars. When the content fits, content stays at
  // viewport size (no spurious scroll bars).
  function resizeCanvasToFit() {
    var canvasContent = document.getElementById('canvasContent');
    var canvasArea = document.getElementById('canvasArea');
    if (!canvasContent || !canvasArea) return;
    var viewportW = canvasArea.clientWidth;
    var viewportH = canvasArea.clientHeight;

    // Find the maximum extent across everything that lives on the canvas:
    // the rendered tree (lastMainTreeViewBounds, in canvas coords) and
    // all annotations (which have x/y/w/h fields, also in canvas coords).
    var maxX = viewportW, maxY = viewportH;
    if (lastMainTreeViewBounds) {
      // We want some right/bottom padding past the tree's furthest extent
      maxX = Math.max(maxX, lastMainTreeViewBounds.maxX + TREE_PADDING_X);
      maxY = Math.max(maxY, lastMainTreeViewBounds.maxY + TREE_PADDING_Y);
    }
    for (var i = 0; i < annotations.length; i++) {
      var a = annotations[i];
      if (typeof a.x !== 'number') continue;
      if (a.x + a.w > maxX - 20) maxX = a.x + a.w + 20;
      if (a.y + a.h > maxY - 20) maxY = a.y + a.h + 20;
    }
    // Movement arrows can bow out past the tree on the right / below — grow the
    // canvas so the arc isn't clipped. (Left bows are clamped to the canvas
    // edge in buildArrowMarkup, since content can't extend left of x=0.)
    if (lastArrowBounds) {
      if (lastArrowBounds.maxX > maxX - 20) maxX = lastArrowBounds.maxX + 20;
      if (typeof lastArrowBounds.maxY === 'number' && lastArrowBounds.maxY > maxY - 20) {
        maxY = lastArrowBounds.maxY + 20;
      }
    }

    // The content box takes the SCALED extent, so the scrollbars span the
    // zoomed tree and continue to serve as pan.
    canvasContent.style.width  = (maxX * viewZoom) + 'px';
    canvasContent.style.height = (maxY * viewZoom) + 'px';

    // Each SVG keeps an UNSCALED viewBox and takes a scaled width/height, so
    // the browser scales it natively and node coordinates never change.
    var canvasSvg = document.getElementById('canvasSvg');
    if (canvasSvg) {
      canvasSvg.setAttribute('width',  maxX * viewZoom);
      canvasSvg.setAttribute('height', maxY * viewZoom);
      canvasSvg.setAttribute('viewBox', '0 0 ' + maxX + ' ' + maxY);
    }
    // The annotation layer is HTML, so it takes a CSS transform instead.
    var annLayer = document.getElementById('annotationLayer');
    if (annLayer) {
      annLayer.style.width = maxX + 'px';
      annLayer.style.height = maxY + 'px';
      annLayer.style.transformOrigin = '0 0';
      annLayer.style.transform = (viewZoom === 1) ? '' : 'scale(' + viewZoom + ')';
    }
    // Keep the binding-domain overlay in sync and drive its fade in/out.
    // Only show when style A and the active domain is in the main tree.
    var overlayDomain = null;
    if (gcActiveDomainRoot !== null && nodes[gcActiveDomainRoot]) {
      var gr = getRoot(gcActiveDomainRoot);
      var mt = findMainTreeId ? findMainTreeId() : null;
      if (gr && (mt === null || gr.id === mt || true)) overlayDomain = gcActiveDomainRoot;
    }
    updateGcOverlay(overlayDomain, maxX, maxY);
    // Annotation layer is absolute-inset over canvas-content, so it
    // grows automatically with the content. No explicit sizing needed.
  }

  function render() {
    var rootIds = getRootIds();
    var canvasRect = canvasArea.getBoundingClientRect();
    var canvasW = canvasRect.width;

    // Resolve the active c-command probe for this render:
    //   - a right-click-locked probe (ccommandProbeId) always shows;
    //   - a hovered node (ccommandHoverId) shows only when the "hover to show"
    //     toggle is on; hover takes precedence so moving the mouse previews
    //     different probes without disturbing a locked one.
    ccommandActiveProbe = null;
    ccommandDomainSet = {};
    var _probe = null;
    if (ccommandShowEnabled && ccommandHoverId !== null && nodes[ccommandHoverId]) {
      _probe = ccommandHoverId;
    } else if (ccommandProbeId !== null && nodes[ccommandProbeId]) {
      _probe = ccommandProbeId;
    }
    if (_probe !== null) {
      ccommandActiveProbe = _probe;
      var _dom = ccommandDomainOf(_probe);
      for (var _di = 0; _di < _dom.length; _di++) ccommandDomainSet[_dom[_di]] = true;
    }

    mcommandActiveProbe = null;
    mcommandDomainSet = {};
    var _mprobe = null;
    if (mcommandShowEnabled && mcommandHoverId !== null && nodes[mcommandHoverId]) {
      _mprobe = mcommandHoverId;
    } else if (mcommandProbeId !== null && nodes[mcommandProbeId]) {
      _mprobe = mcommandProbeId;
    }
    if (_mprobe !== null) {
      mcommandActiveProbe = _mprobe;
      var _mdom = mcommandDomainOf(_mprobe);
      for (var _mi = 0; _mi < _mdom.length; _mi++) mcommandDomainSet[_mdom[_mi]] = true;
    }

    // Resolve the active binding-domain probe (anaphor/pronoun only):
    //   - a right-click-locked node (gcProbeId) always shows;
    //   - a hovered node (gcHoverId) shows only when the binding-domain hover
    //     toggle is on. Hover takes precedence.
    gcActiveDomainRoot = null;
    gcActiveProbeNode = null;
    var _gcProbe = null;
    if (gcDomainShowEnabled && gcHoverId !== null && gcEligible(gcHoverId)) {
      _gcProbe = gcHoverId;
    } else if (gcProbeId !== null && gcEligible(gcProbeId)) {
      _gcProbe = gcProbeId;
    }
    gcGovernorId = null;
    gcSubjectId = null;
    if (_gcProbe !== null) {
      gcActiveProbeNode = _gcProbe;
      if (isProProbe(_gcProbe)) {
        // PRO is probed for GOVERNMENT, not for a domain. The PRO Theorem is
        // stated over governors, and a well-formed PRO has no domain to frame,
        // so no frame is drawn and the governor is looked up on its own.
        gcActiveDomainRoot = null;
        if (bindingDomainMode === 'gc') gcGovernorId = governorOf(_gcProbe);
      } else {
        gcActiveDomainRoot = bindingDomainId(_gcProbe);
        // Show the ingredients only under the GC definition; the simple
        // minimal-clause rule does not appeal to a governor or a subject.
        if (bindingDomainMode === 'gc' && gcActiveDomainRoot !== null) {
          gcGovernorId = governorOf(_gcProbe);
          gcSubjectId = closestSubjectInDomain(_gcProbe, gcActiveDomainRoot);
        }
      }
    }

    // identify main tree (largest non-leaf, but skip ones explicitly
    // flagged as stash roots — those are pasted subtrees that should
    // stay in the stash even though they happen to be internal nodes).
    var mainTreeId = null;
    var stashIds = [];
    for (var i = 0; i < rootIds.length; i++) {
      var rn = nodes[rootIds[i]];
      if (!rn.isLeaf && !rn.isStashRoot && mainTreeId === null) {
        mainTreeId = rootIds[i];
      } else {
        stashIds.push(rootIds[i]);
      }
    }

    // Computed BEFORE the tree is drawn: the labels need to know, and the
    // violation list further down is not built until after the nodes exist.
    // Cheap — it walks chains, not geometry — and the result is reused below
    // so the marks and the reported violations can never disagree.
    var subjViolations = [];
    subjacencyCrossedIds = {};
    var ecpViolations = [];
    var hmcViolations = [];
    var beckViolations = [];
    ecpBlockerIds = {};
    ecpBarrierIds = {};
    beckBlockerIds = {};
    crossoverVariableIds = {};
    crossoverPronounIds = {};
    crossoverStrongSeen = false;
    // COMPUTED UNDER THE MASTER SWITCH ALONE. These run before the tree is
    // drawn because the labels need to know which nodes to colour, and they
    // must run whether or not their own principle is being listed: the island
    // is found here, and a sub-switch decides only whether its reason appears.
    // Leaving the sub-switch in this condition left the arrays empty and the
    // island unreported, which is the fault v233a set out to fix and missed.
    if (islandCheckEnabled &&
        typeof mainTreeId !== 'undefined' && mainTreeId !== null &&
        placeholderCount(mainTreeId) === 0) {
      subjViolations = checkSubjacency();
      for (var svi = 0; svi < subjViolations.length; svi++) {
        var vn = nodes[subjViolations[svi].nodeId];
        var vr = vn ? getRoot(vn.id) : null;
        if (!vr || vr.id !== mainTreeId) continue;      // stash fragments are not judged
        var ids = subjViolations[svi].crossedIds || [];
        // COLOURING FOLLOWS THE LISTING. The check runs under the master switch
        // so the island is always found, but a principle that is not being
        // listed should not paint the tree either — and the legend, which
        // exists to explain those colours, then goes with it rather than
        // needing a rule of its own.
        if (subjacencyCheckEnabled) {
          for (var ci = 0; ci < ids.length; ci++) subjacencyCrossedIds[ids[ci]] = true;
        }
      }
    }
    // THE ECP IS NOT ONLY ABOUT ISLANDS, so it is no longer computed inside the
    // island master switch. It explains three of the island effects, which is
    // why it sits beside Subjacency and the CED — but section 6.2 also has it
    // ruling out super-raising, where there is no island at all: the trace is
    // not theta-governed and the subject of the intervening clause blocks
    // antecedent-government. Computed under the island switch it went silent on
    // exactly the cases that have nothing to do with islands.
    if (typeof mainTreeId !== 'undefined' && mainTreeId !== null &&
        placeholderCount(mainTreeId) === 0) {
      ecpViolations = checkECP();
      for (var evi = 0; evi < ecpViolations.length; evi++) {
        var en2 = nodes[ecpViolations[evi].nodeId];
        var er = en2 ? getRoot(en2.id) : null;
        if (!er || er.id !== mainTreeId) continue;
        var bid = ecpViolations[evi].blockerId;
        if (ecpCheckEnabled && bid !== null && bid !== undefined) {
          if (ecpViolations[evi].blockedBy === 'barrier') ecpBarrierIds[bid] = true;
          else ecpBlockerIds[bid] = true;
        }
      }
    }

    // BECK EFFECTS: an operator the reader marked, crossed by a covert hop.
    // Computed here so the intervener is coloured before the tree is drawn,
    // and listed or silenced below by its own switch, as the HMC is.
    if (typeof mainTreeId !== 'undefined' && mainTreeId !== null &&
        placeholderCount(mainTreeId) === 0) {
      beckViolations = checkBeckEffects();
      for (var bki = 0; bki < beckViolations.length; bki++) {
        var bkn = nodes[beckViolations[bki].nodeId];
        var bkr = bkn ? getRoot(bkn.id) : null;
        if (!bkr || bkr.id !== mainTreeId) continue;
        var bkid = beckViolations[bki].blockerId;
        if (beckCheckEnabled && bkid !== null && bkid !== undefined) beckBlockerIds[bkid] = true;
      }
    }

    // BEFORE THE TREE IS DRAWN, which is where the other two colour sets are
    // filled and where this one has to be. It sat with the notice instead, four
    // hundred lines below the call that renders the nodes — so the marks were
    // computed from the tree that had just been drawn and applied to the next
    // one. On a tree that stops changing, that is never.
    var crossoverViolations = (typeof mainTreeId !== 'undefined' && mainTreeId !== null &&
                               placeholderCount(mainTreeId) === 0) ? checkCrossover() : [];
    for (var xi = 0; xi < crossoverViolations.length; xi++) {
      var xv = crossoverViolations[xi];
      var xn = nodes[xv.nodeId];
      var xr = xn ? getRoot(xn.id) : null;
      if (!xr || xr.id !== mainTreeId) continue;      // stash fragments are not judged
      if (xv.reason === 'crossover.violation.variableBound') {
        crossoverVariableIds[xv.nodeId] = true;
        // STRONG IS WEAK PLUS ONE, and this is the one. The variable set is
        // filled by both — weak marks the trace too, since a reader needs to see
        // the reach that failed — so its contents cannot tell them apart.
        crossoverStrongSeen = true;
      } else {
        crossoverPronounIds[xv.nodeId] = true;
        if (xv.traceId != null) crossoverVariableIds[xv.traceId] = true;
      }
    }

    var svgContent = '';

    // main tree (now uses the full canvas area, since stash lives in its own pane)
    if (mainTreeId !== null) {
      layoutSubtree(mainTreeId);
      var bounds = computeBounds(mainTreeId);
      var treeW = bounds.maxX - bounds.minX;
      // Center the tree horizontally within the larger of the viewport
      // and the tree itself. This way:
      //  - If tree is narrower than viewport, it's centered in the
      //    visible area (no scroll).
      //  - If tree is wider than viewport, it spans the full content
      //    width and the user scrolls to either side.
      var contentW = Math.max(canvasW, treeW + TREE_PADDING_X * 2);
      var availableW = contentW - TREE_PADDING_X * 2;
      var offsetX = TREE_PADDING_X + (availableW - treeW) / 2 - bounds.minX;
      var offsetY = TREE_PADDING_Y - bounds.minY;
      applyOffset(mainTreeId, offsetX, offsetY);
      // The binding-domain frame (style A) is drawn by the persistent overlay
      // (updateGcOverlay), which handles fade in/out — nothing inline here.
      // c-command visualization: text coloring is applied inside
      // renderSubtreeSVG via ccommandDomainSet / ccommandActiveProbe (computed
      // in render() below), so nothing extra is drawn here.
      svgContent += renderSubtreeSVG(mainTreeId);

      // Movement arrows live on top of the tree — THIS tree's arrows. A chain
      // inside a holding-area piece is drawn by renderStashPane, in the pane.
      svgContent += renderMovementArrows(false, mainTreeId);

      // Binding Theory: check Conditions A/B/C and draw a red * next to each
      // violating node. A top notice explains the specifics. Only when the
      // Binding check is enabled.
      // A ? placeholder governs, so it unsettles the PRO Theorem exactly as it
      // unsettles Conditions A/B/C; the suspension covers whichever is on.
      // The island check counts as one switch here, not four: its sub-switches
      // choose what is listed, never whether anything is looked for.
      // EVERY SWITCH THAT CAN PRODUCE A VIOLATION, or the checks behind the
      // missing ones never run. The HMC sat outside this list while its call
      // sat inside the block the list guards, so a reader who turned on the
      // HMC alone had a ticked menu item and no judgement -- the menu promised
      // and the pipeline did not deliver, and nothing on screen said which.
      // Beck effects and crossover are computed above, before the tree is
      // drawn, but are LISTED in here, and were missing for the same reason.
      // The island master switch stands for Subjacency and the CED, whose only
      // menu entries grey out with it, so neither can be on alone. THE ECP CAN:
      // it has a second entry of its own under Intervention, and a reader who
      // ticks that one alone has asked for a verdict. Left out of this list,
      // that reader got the tree coloured and the legend filled -- the ECP is
      // computed above, before the tree is drawn -- and the notice saying no
      // checks were on. Reconstruction is absent because it rescues and never
      // reports.
      var anyBindingCheck = bindingCheckEnabled || proTheoremCheckEnabled || improperCheckEnabled ||
                            dfcCheckEnabled || opCheckEnabled || islandCheckEnabled ||
                            hmcCheckEnabled || beckCheckEnabled || crossoverCheckEnabled ||
                            ecpCheckEnabled || caseCheckEnabled;
      var pendingPlaceholders = anyBindingCheck ? placeholderCount(mainTreeId) : 0;
      if (anyBindingCheck && pendingPlaceholders > 0) {
        // Say what is missing rather than judge a half-stated tree.
        updateBindingNotice(null, pendingPlaceholders);
      } else if (anyBindingCheck) {
        var bindViolations = checkBindingConditions();
        if (improperCheckEnabled) bindViolations = bindViolations.concat(checkImproperMovement());
        if (caseCheckEnabled) bindViolations = bindViolations.concat(checkCaseFilter());
        if (dfcCheckEnabled) bindViolations = bindViolations.concat(checkDoublyFilledComp());
        if (opCheckEnabled) bindViolations = bindViolations.concat(checkNullOperators());
        bindViolations = bindViolations.concat(crossoverViolations);

        // THE HMC IS NOT AN ISLAND. Section 6 of the handout opens by dividing
        // locality in two: impenetrable domains, which is what islands are, and
        // intervening categories, which is what the HMC and Relativized
        // Minimality are. So it runs on its own, outside the island master
        // switch — a tree with head movement and no islands in it should still
        // be judged on it.
        //
        // ALWAYS COMPUTED. Whether it is LISTED is decided below with
        // everything else, from av.condition, which is the one place a
        // sub-switch may be consulted.
        hmcViolations = checkHMC();
        var reportable = [];

        if (islandCheckEnabled) {
          // THE ISLAND IS FOUND UNDER THE MASTER SWITCH, whichever explanations
          // are on. Turning all three principles off asks to be shown the
          // island without the reasons, not to be shown nothing: the island is
          // the phenomenon and they are accounts of it. Every check therefore
          // runs, and the sub-switches decide only which of them are LISTED.
          // The configurations themselves come last: an island a principle
          // has already named folds into that row; one no principle names in
          // the framework in force is still listed, as an island.
          var allIsland = subjViolations
            .concat(checkCED())
            .concat(checkOtherIslands())
            .concat(islandConfigurations());
          // THE HMC IS NOT AN ISLAND and does not belong in this list. The
          // handout opens section 6 by dividing locality into two kinds:
          // impenetrable domains, which is what islands are, and intervening
          // categories, which is what the HMC and Relativized Minimality are.
          // Running it under the island master switch would file an
          // intervention effect as a domain effect.
          //
          // It rides the ECP switch instead, because that is the principle it
          // derives from — turning the ECP off turns off both statements of
          // the same fact, which is the only arrangement that does not report
          // one thing twice or leave the derived one running alone.
          reportable = reportable.concat(allIsland);
        }

        // ONE PLACE DECIDES WHAT IS LISTED, for the island principles and for
        // the HMC alike. The island four are only collected when the master
        // switch is on, since the island is the phenomenon they explain; the
        // HMC is not an island and is collected regardless, so a tree with head
        // movement and no islands in it is still judged on it. Both then pass
        // through the same test, which is the only place a sub-switch may be
        // consulted at all.
        // The ECP and the HMC are principles rather than island effects, so both
        // join the report whatever the island switch says. Each is then listed
        // or silenced by its own switch, below.
        reportable = reportable.concat(ecpViolations).concat(hmcViolations).concat(beckViolations);
        for (var ai = 0; ai < reportable.length; ai++) {
          var av = reportable[ai];
          var wanted =
            (av.condition === 'subjacency' && subjacencyCheckEnabled) ||
            (av.condition === 'ced' && cedCheckEnabled) ||
            (av.condition === 'ecp' && ecpCheckEnabled) ||
            // Its own switch. It derives from the ECP, but the ECP entry sits
            // under the island master switch and this does not belong there.
            (av.condition === 'hmc' && hmcCheckEnabled) ||
            // The other intervention effect, with its own switch beside the HMC.
            (av.condition === 'beck' && beckCheckEnabled) ||
            av.condition === 'island' ||          // an island by its shape, whichever framework
            av.condition === 'otherIsland';       // stated as a configuration
          av.silent = !wanted;                    // still names the island
          bindViolations.push(av);
        }
        // Keep only violations whose node is in the MAIN tree (stash nodes are
        // fragments, not a clause to evaluate).
        var mainViolations = [];
        for (var bvi = 0; bvi < bindViolations.length; bvi++) {
          var vNode = nodes[bindViolations[bvi].nodeId];
          if (!vNode) continue;
          var vRoot = getRoot(vNode.id);
          if (vRoot && vRoot.id === mainTreeId) mainViolations.push(bindViolations[bvi]);
        }
        svgContent += renderBindingMarkers(mainViolations);
        updateBindingNotice(mainViolations);
      } else {
        // NOTHING IS SWITCHED ON, and the panel says so. Left silent, this
        // state and "checked, no faults" look identical, and a reader who has
        // not found the menus takes the silence for a pass. Every switch
        // defaults to off, so on a fresh install this is what the first tree
        // meets.
        updateBindingNotice([], 0, true);
      }
      updateTreeLegend();

      // Record where the tree visually sits, in canvas coords. Used by
      // export to keep annotations aligned with the tree.
      var afterBounds = computeBounds(mainTreeId);
      lastMainTreeViewBounds = afterBounds;
    } else {
      updateBindingNotice([]);
      updateTreeLegend();
      lastMainTreeViewBounds = null;
    }

    // Build selection-order badges. We need to know the layout positions
    // (set by renderSubtreeSVG / renderStashPane below), but for stash items
    // their positions are set inside renderStashPane. So we render stash first,
    // then compute badges, then write everything to the DOM.
    renderStashPane(stashIds);

    // Now compute badges (positions are final)
    var mainBadges = '';
    var stashBadges = '';
    for (var sel = 0; sel < selectedIds.length; sel++) {
      var selId = selectedIds[sel];
      var selNode = nodes[selId];
      if (!selNode) continue;
      var halfW = Math.max(selNode.nodeFootprint / 2, 14);
      var badgeX = selNode.x + halfW + 2;
      var badgeY = selNode.y;
      var badgeMarkup =
        '<g class="sel-badge">' +
          '<circle cx="' + (badgeX + 9) + '" cy="' + badgeY + '" r="9" fill="' + screenInkStrong + '" stroke="' + screenSurface + '" stroke-width="1.5"/>' +
          '<text x="' + (badgeX + 9) + '" y="' + (badgeY + 4) + '" text-anchor="middle" ' +
            'font-family="JetBrains Mono, Menlo, Consolas, monospace" font-size="10" font-weight="500" fill="white" ' +
            'style="pointer-events:none;user-select:none;">' + (sel + 1) + '</text>' +
        '</g>';
      var rootForSel = getRoot(selId);
      var isStash = rootForSel && rootForSel.id !== mainTreeId;
      if (isStash) stashBadges += badgeMarkup;
      else mainBadges += badgeMarkup;
    }

    // Write content + badges to the DOM in a single innerHTML assignment per
    // SVG. (Doing innerHTML += later would reparse the whole SVG and discard
    // any event listeners bound to elements inside it — that's a critical bug.)
    canvas.innerHTML = svgContent + mainBadges;
    if (stashBadges) {
      // stashSvg.innerHTML was set inside renderStashPane; append badges
      // BEFORE we attach event listeners by re-setting innerHTML.
      stashSvg.innerHTML = stashSvg.innerHTML + stashBadges;
    }

    // ----- Size the canvas content so the tree can scroll if it exceeds
    // the viewport. The .canvas-content div is the scroll-target, sized
    // to max(viewport, tree-extent + padding). The SVG itself fits that
    // div via width/height attributes + viewBox so its coordinate system
    // stays in canvas pixels (which annotations rely on).
    resizeCanvasToFit();

    // ----- Attach handlers AFTER all DOM mutation is complete -----
    var allHits = [].concat(
      Array.prototype.slice.call(canvas.querySelectorAll('.node-hit')),
      Array.prototype.slice.call(stashSvg.querySelectorAll('.node-hit'))
    );
    var hits = allHits;
    for (var h = 0; h < hits.length; h++) {
      (function(el) {
        var id = parseInt(el.getAttribute('data-id'), 10);
        el.addEventListener('click', function(e) {
          e.stopPropagation();
          toggleSelect(id);
        });
        // Hover preview of the c-command domain (only when the Analysis
        // "hover to show" toggle is on, and only for main-tree nodes). Does
        // not disturb selection or a right-click-locked probe.
        el.addEventListener('mouseenter', function() {
          var need = false;
          if (ccommandShowEnabled && isInMainTree(id) && ccommandHoverId !== id) {
            ccommandHoverId = id; need = true;
          }
          if (mcommandShowEnabled && isInMainTree(id) && mcommandProbeEligible(id) &&
              mcommandHoverId !== id) {
            mcommandHoverId = id; need = true;
          }
          if (gcDomainShowEnabled && isInMainTree(id) && gcEligible(id) && gcHoverId !== id) {
            gcHoverId = id; need = true;
          }
          if (need) render();
        });
        el.addEventListener('mouseleave', function() {
          var need = false;
          if (ccommandHoverId === id) { ccommandHoverId = null; need = true; }
          if (mcommandHoverId === id) { mcommandHoverId = null; need = true; }
          if (gcHoverId === id) { gcHoverId = null; need = true; }
          if (need) render();
        });
        // Right-click a node → context menu (currently: toggle c-command
        // domain display). Available regardless of the hover toggle.
        el.addEventListener('contextmenu', function(e) {
          if (!isInMainTree(id)) return;   // only main-tree nodes
          e.preventDefault();
          e.stopPropagation();
          showNodeContextMenu(id, e.clientX, e.clientY);
        });
        el.addEventListener('dblclick', function(e) {
          e.stopPropagation();
          e.preventDefault();
          var node = nodes[id];
          if (!node) return;
          // Find the owning SVG. Fall back through several routes for
          // robustness: closest('svg'), then ownerSVGElement, then the
          // main canvas as a last resort.
          var ownerSvg = null;
          if (typeof el.closest === 'function') ownerSvg = el.closest('svg');
          if (!ownerSvg) ownerSvg = el.ownerSVGElement;
          if (!ownerSvg) ownerSvg = canvas;
          var rect = ownerSvg.getBoundingClientRect();
          if (node.isTrace) {
            // Double-click on a trace opens a focused popup just for editing
            // the subscript index. Arrow style is in a separate popup
            // (double-click the arrow itself).
            showTracePopup({
              clientX: rect.left + cx2client(node.x),
              clientY: rect.top + cx2client(node.y),
              traceId: id
            });
          } else if (node.isLeaf) {
            var origLabel = node.label;
            var origWord = node.word || '';
            var origAbove = (node.aboveWords || []).slice();
            var origBelow = (node.belowWords || []).slice();
            var origRefIndex = node.refIndex || '';
            var origNominalType = node.nominalType || '';
            var origScopeBearing = !!node.scopeBearing;
            // Only main-tree leaves get a delete button (stash leaves are
            // already deletable via the hover ✕)
            var leafShowDelete = isInMainTree(id);
            showLeafPopup({
              mode: 'edit',
              clientX: rect.left + cx2client(node.x),
              clientY: rect.top + cx2client(node.y),
              initialLabel: node.label,
              initialWord: origWord,
              initialAbove: origAbove,
              initialBelow: origBelow,
              initialRefIndex: origRefIndex,
              initialNominalType: origNominalType,
              initialScopeBearing: origScopeBearing,
              banner: t('popup.renameLeaf'),
              showTriangle: hasWordContent(node),
              isTriangle: !!node.triangle,
              showDelete: leafShowDelete,
              onToggleTriangle: function() { toggleTriangle(id); },
              onDeleteSubtree: function() { deleteSubtreeFromTree(id); },
              onLiveChange: function(label, word, above, below, refIndex, nominalType, scopeBearing) {
                liveUpdateLeaf(id, label, word, above, below, refIndex, nominalType, scopeBearing);
              },
              onClose: function() {
                commitEditSnapshot(id, origLabel, origWord, origAbove, origBelow, origRefIndex, origNominalType, origScopeBearing);
              }
            });
          } else {
            var origLabel2 = node.label;
            var origRefIndex2 = node.refIndex || '';
            var origNominalType2 = node.nominalType || '';
            var origScopeBearing2 = !!node.scopeBearing;
            // Only main-tree internal nodes get unmerge / delete buttons
            var inMain = isInMainTree(id);
            // Only the ROOT of the main tree can be sent to the holding
            // area (sending an interior subtree would leave its parent
            // malformed). A root has no parent.
            var isRoot = (node.parentId === null || node.parentId === undefined);
            showInternalPopup({
              mode: 'edit',
              clientX: rect.left + cx2client(node.x),
              clientY: rect.top + cx2client(node.y),
              initialLabel: node.label,
              banner: t('popup.renameNode'),
              showSwap: node.children && node.children.length === 2,
              showCollapse: node.children && node.children.length > 0,
              isCollapsed: isCollapsed(node),
              showUnmerge: inMain,
              showToStash: inMain && isRoot,
              showDelete: inMain,
              onSwap: function() { swapChildren(id); },
              onToggleCollapse: function() { toggleCollapse(id); },
              onUnmerge: function() { unmergeNode(id); },
              onToStash: function() { sendTreeToStash(id); },
              onDeleteSubtree: function() { deleteSubtreeFromTree(id); },
              showBinding: canCarryBinding(node),
              initialRefIndex: node.refIndex || '',
              initialNominalType: node.nominalType || '',
              initialScopeBearing: origScopeBearing2,
              onLiveChange: function(label, refIndex, nominalType, scopeBearing) {
                if (arguments.length > 1) liveUpdateInternal(id, label, refIndex, nominalType, scopeBearing);
                else liveUpdateInternal(id, label);
              },
              onClose: function() {
                commitEditSnapshot(id, origLabel2, '', [], [], origRefIndex2, origNominalType2, origScopeBearing2);
              }
            });
          }
        });
      })(hits[h]);
    }

    // triangle resize handles (might be in main canvas OR stash svg)
    var handles = [].concat(
      Array.prototype.slice.call(canvas.querySelectorAll('.triangle-handle')),
      Array.prototype.slice.call(stashSvg.querySelectorAll('.triangle-handle'))
    );
    for (var th = 0; th < handles.length; th++) {
      (function(handleEl) {
        handleEl.addEventListener('mousedown', function(e) {
          e.stopPropagation();
          e.preventDefault();
          var nodeId = parseInt(handleEl.getAttribute('data-id'), 10);
          var node = nodes[nodeId];
          if (!node) return;
          startTriangleResize(nodeId, e.clientX);
        });
        handleEl.addEventListener('dblclick', function(e) {
          e.stopPropagation();
          e.preventDefault();
          var nodeId = parseInt(handleEl.getAttribute('data-id'), 10);
          var node = nodes[nodeId];
          if (!node) return;
          if ((node.triangleScale || 1.0) !== 1.0) {
            node.triangleScale = 1.0;
            snapshot();
            render();
          }
        });
      })(handles[th]);
    }

    // stash card delete buttons (only live in stash svg now)
    var deleteBtns = stashSvg.querySelectorAll('.stash-delete-btn');
    for (var d = 0; d < deleteBtns.length; d++) {
      (function(btnEl) {
        btnEl.addEventListener('click', function(e) {
          e.stopPropagation();
          e.preventDefault();
          var stashId = parseInt(btnEl.getAttribute('data-stash-id'), 10);
          deleteStashSubtree(stashId);
        });
      })(deleteBtns[d]);
    }

    // movement arrows — double-click opens style popup
    var arrows = canvas.querySelectorAll('.movement-arrow');
    for (var ar = 0; ar < arrows.length; ar++) {
      (function(arrowEl) {
        arrowEl.addEventListener('dblclick', function(e) {
          e.stopPropagation();
          e.preventDefault();
          var group = arrowEl.getAttribute('data-group');
          showArrowPopup({
            group: group,
            link: arrowEl.getAttribute('data-link'),
            clientX: e.clientX,
            clientY: e.clientY
          });
        });
      })(arrows[ar]);
    }

    // Curve handles — drag to adjust the curve's depth (dodge nodes)
    var handles = canvas.querySelectorAll('.arrow-curve-handle');
    for (var hi = 0; hi < handles.length; hi++) {
      (function(handleEl) {
        handleEl.addEventListener('mousedown', function(e) {
          e.stopPropagation();
          e.preventDefault();
          var group = handleEl.getAttribute('data-group');
          var linkKey = handleEl.getAttribute('data-link');
          var startClientY = e.clientY;
          var startClientX = e.clientX;
          var curMap = (movementMeta[group] && movementMeta[group].linkCurveOffsets) || null;
          var initialOffset = (curMap && typeof curMap[linkKey] === 'number')
            ? curMap[linkKey]
            : ((movementMeta[group] && typeof movementMeta[group].curveDepthOffset === 'number')
                ? movementMeta[group].curveDepthOffset : 0);
          var curMapX = (movementMeta[group] && movementMeta[group].linkCurveOffsetsX) || null;
          var initialOffsetX = (curMapX && typeof curMapX[linkKey] === 'number') ? curMapX[linkKey] : 0;
          handleEl.classList.add('dragging');

          function onMove(ev) {
            var dy = ev.clientY - startClientY;
            var dx = ev.clientX - startClientX;
            // Clamp to a sane range so the curve doesn't fly to infinity
            var newOffset = Math.max(-400, Math.min(600, initialOffset + dy));
            var newOffsetX = Math.max(-600, Math.min(600, initialOffsetX + dx));
            if (!movementMeta[group]) movementMeta[group] = {};
            if (!movementMeta[group].linkCurveOffsets) movementMeta[group].linkCurveOffsets = {};
            if (!movementMeta[group].linkCurveOffsetsX) movementMeta[group].linkCurveOffsetsX = {};
            movementMeta[group].linkCurveOffsets[linkKey] = newOffset;
            movementMeta[group].linkCurveOffsetsX[linkKey] = newOffsetX;
            render();
          }
          function onUp() {
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseup', onUp);
            // Re-find this link's handle in the freshly rendered DOM and clear
            // its dragging class. The old handleEl reference may be stale.
            var fresh = canvas.querySelector('.arrow-curve-handle[data-group="' + group + '"][data-link="' + linkKey + '"]');
            if (fresh) fresh.classList.remove('dragging');
            // Snapshot for undo
            snapshot();
          }
          document.addEventListener('mousemove', onMove);
          document.addEventListener('mouseup', onUp);
        });
      })(handles[hi]);
    }

    document.getElementById('btnMerge').disabled = selectedIds.length !== 2;
    document.getElementById('btnProject').disabled = selectedIds.length !== 1;
    // Present opens a full-screen view of the main tree; with no tree it used
    // to open, find nothing and close again with an apology.
    document.getElementById('btnPresent').disabled = !hasDrawableTree();
    document.getElementById('btnUndo').disabled = historyIndex <= 0;
    document.getElementById('btnRedo').disabled = historyIndex >= editHistory.length - 1;
    hint.style.display = Object.keys(nodes).length === 0 ? 'block' : 'none';
    headValueEl.textContent = firstSide;

    // update merge hint
    if (selectedIds.length === 0) {
      mergeHintEl.textContent = t('hint.empty.' + firstSide);
    } else if (selectedIds.length === 1) {
      var n1 = nodes[selectedIds[0]];
      mergeHintEl.textContent = t('hint.one.' + firstSide, { label: richToPlain(n1.label) });
    } else {
      var n1b = nodes[selectedIds[0]];
      var n2b = nodes[selectedIds[1]];
      var leftLabel = firstSide === 'left' ? richToPlain(n1b.label) : richToPlain(n2b.label);
      var rightLabel = firstSide === 'left' ? richToPlain(n2b.label) : richToPlain(n1b.label);
      mergeHintEl.textContent = t('hint.two', { left: leftLabel, right: rightLabel });
    }

    // Annotation overlay
    renderAnnotations();
  }

