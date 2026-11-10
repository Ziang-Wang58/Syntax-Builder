  function snapshotPositions() {
    var saved = {};
    var keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var n = nodes[keys[i]];
      saved[n.id] = { x: n.x, y: n.y };
    }
    return saved;
  }

  function restorePositions(saved) {
    var keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var n = nodes[keys[i]];
      if (saved[n.id]) {
        n.x = saved[n.id].x;
        n.y = saved[n.id].y;
      }
    }
  }

  function exitPresent() {
    if (!presentState) return;
    if (presentState.autoPlayTimer) clearTimeout(presentState.autoPlayTimer);
    if (presentState.controlsHideTimer) clearTimeout(presentState.controlsHideTimer);
    presentState.overlayEl.remove();
    restorePositions(presentState.savedPositions);
    presentState = null;
    render();  // re-render normal canvas
  }

  function updatePresentVisibility() {
    if (!presentState) return;
    var nodes_ = presentState.overlayEl.querySelectorAll('.present-node');
    for (var i = 0; i < nodes_.length; i++) {
      var step = parseInt(nodes_[i].getAttribute('data-step'), 10);
      if (step <= presentState.currentStep) {
        nodes_[i].classList.add('visible');
      } else {
        nodes_[i].classList.remove('visible');
      }
    }
    // Movement decorations/arrows: sync each chain's visual state to how many
    // hops have fired by currentStep. Skip groups mid-animation (the animation
    // owns the visuals while running).
    var seenGroups = {};
    var hsKeys = Object.keys(presentState.hopSteps || {});
    for (var gi = 0; gi < hsKeys.length; gi++) {
      var grp = hsKeys[gi].split('|')[0];
      if (seenGroups[grp]) continue;
      seenGroups[grp] = true;
      if (presentState.animatingGroups[grp]) continue;  // animation in charge
      syncChainVisuals(grp);
    }
    document.getElementById('pcProgress').textContent =
      presentState.currentStep + ' / ' + presentState.steps.length;
    document.getElementById('pcPrev').disabled = presentState.currentStep <= 0;
    document.getElementById('pcNext').disabled = presentState.currentStep >= presentState.steps.length;
    var pp = document.getElementById('pcPlayPause');
    pp.textContent = presentState.autoPlay ? '⏸' : '▶';
    updatePresentCaption();
  }

  // Chain members (trace nodes + mover) ordered deepest-first (base … mover).
  function chainMembersDeepestFirst(group) {
    var traces = [], mover = null;
    var keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var n = nodes[keys[i]];
      if (n.movementGroup !== group) continue;
      if (n.isTrace) traces.push(n);
      else if (n.isCopy) mover = n;
    }
    if (!mover || !traces.length) return null;
    var members = traces.slice();
    members.push(mover);
    members.sort(function(a, b) { return b.y - a.y; });
    return members;
  }

  // How many hops of `group` have fired by currentStep (hops fire in order).
  function completedHopsForGroup(group) {
    if (!presentState) return 0;
    var members = chainMembersDeepestFirst(group);
    if (!members) return 0;
    var numHops = members.length - 1;
    var done = 0;
    for (var h = 0; h < numHops; h++) {
      var s = presentState.hopSteps[group + '|' + h];
      if (typeof s === 'number' && s <= presentState.currentStep) done++;
      else break;
    }
    return done;
  }

  // Interpolate between two path `d` strings of identical structure (same
  // command sequence) by lerping their numbers. t=1 returns newD exactly.
  function interpPathD(oldD, newD, t) {
    var oldNums = oldD.match(/-?\d+(\.\d+)?/g);
    if (!oldNums) return newD;
    var i = 0;
    return newD.replace(/-?\d+(\.\d+)?/g, function(m) {
      var nv = parseFloat(m);
      var ov = (i < oldNums.length) ? parseFloat(oldNums[i]) : nv;
      i++;
      return (ov + (nv - ov) * t).toFixed(2);
    });
  }

  // Switch a present-mode hop arrow between "short" (points at a short trace)
  // and "over" (points below the tall resting element) by rewriting only the
  // path "d" via setAttribute — NOT innerHTML (setting innerHTML on an SVG <g>
  // is unreliable in Chrome and produced d-less paths). When `animate` is true
  // and the arrow is on screen, the path morphs smoothly to the new geometry.
  // HOW TALL THE MOVED THING ACTUALLY IS ON SCREEN, which is not what the
  // layout says. The arrow aims below its target so the head does not land in
  // the label, and it took that depth from the FINAL layout, where a vacated
  // position holds a small t. In Present mode a position is only small once
  // its own chain has moved: until then it displays the element still sitting
  // there, triangle, yield text and all. A phrase whose subtree contains such
  // a position is therefore drawn taller than the layout records, and the
  // arrowhead landed inside it — on `Which bank` sitting in a PP that had
  // already moved while its own DP had not.
  //
  // Measured, not assumed: every position in the subtree is asked what it is
  // showing at the current step, and the deepest answer wins.
  function presentRestingHeightAt(n) {
    var own = getLeafTotalHeight(n);
    if (!n.isTrace || !n.movementGroup) return own;
    var members = chainMembersDeepestFirst(n.movementGroup);
    if (!members) return own;
    // After `done` hops the element rests on member `done`; below that it has
    // left, above it has not arrived.
    var done = completedHopsForGroup(n.movementGroup);
    if (!members[done] || members[done].id !== n.id) return own;
    return Math.max(own, getLeafTotalHeight(members[members.length - 1]));
  }

  // Height of the whole subtree as displayed, expressed from the root down, so
  // it can be applied wherever that subtree is currently resting.
  function presentDisplayedHeight(root) {
    if (!root) return 0;
    var bottom = root.y + getLeafTotalHeight(root);
    (function visit(n) {
      if (!n) return;
      var b = n.y + presentRestingHeightAt(n);
      if (b > bottom) bottom = b;
      if (n.children) for (var i = 0; i < n.children.length; i++) visit(nodes[n.children[i]]);
    })(root);
    return bottom - root.y;
  }

  function setPresentArrowGeometry(group, hopIndex, mode, animate) {
    if (!presentState) return null;
    var overlay = presentState.overlayEl;
    var g = overlay.querySelector('.present-arrow[data-anim-group="' + group + '"][data-hop="' + hopIndex + '"]');
    if (!g) return null;
    if (g.getAttribute('data-arrow-mode') === mode) return g;  // unchanged
    var members = chainMembersDeepestFirst(group);
    if (!members || hopIndex >= members.length - 1) return g;
    var lower = members[hopIndex], higher = members[hopIndex + 1];
    var meta = getMovementMeta(group);
    var isTopLink = (hopIndex === members.length - 2);
    // Every hop, not only the resting ones: the LAST hop lands the phrase at a
    // position whose own subtree may still be displaying an element that has
    // not moved yet, so it needs the same clearance.
    var endOverride = presentDisplayedHeight(members[members.length - 1]);
    var markup = buildArrowMarkup(lower, higher, meta, group, false, isTopLink, undefined, false, endOverride, undefined, undefined, false, true);
    var dm = markup.match(/d="([^"]+)"/);
    var newD = dm ? dm[1] : null;
    if (!newD) return g;
    var paths = g.querySelectorAll('path');
    if (!paths.length) return g;

    if (animate) {
      var curVp = paths.length >= 2 ? paths[1] : paths[0];
      var oldD = curVp ? curVp.getAttribute('d') : null;
      function sig(d) { return d ? d.replace(/-?\d+(\.\d+)?/g, '#') : ''; }
      if (oldD && sig(oldD) === sig(newD) && parseFloat(g.style.opacity || '0') > 0.01) {
        // Mark target mode now so a concurrent sync treats it as already-set.
        g.setAttribute('data-arrow-mode', mode);
        var startT = performance.now();
        var DUR = 280;
        (function morph(now) {
          if (!presentState) return;
          var t = Math.min(1, (now - startT) / DUR);
          var ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          var dNow = interpPathD(oldD, newD, t < 1 ? ease : 1);
          for (var pi = 0; pi < paths.length; pi++) paths[pi].setAttribute('d', dNow);
          if (t < 1) requestAnimationFrame(morph);
        })(startT);
        return g;
      }
    }

    for (var pj = 0; pj < paths.length; pj++) paths[pj].setAttribute('d', newD);
    g.setAttribute('data-arrow-mode', mode);
    return g;
  }

  // resting position are traces; the moved element rests at members[done]
  // (its content shown there), or has landed at the mover if all hops fired.
  function syncChainVisuals(group) {
    if (!presentState) return;
    var overlay = presentState.overlayEl;
    var members = chainMembersDeepestFirst(group);
    if (!members) return;
    var k = members.length - 1;          // mover index
    var done = completedHopsForGroup(group);   // element rests at members[done]
    var landed = (done >= k);

    // Trace positions (members[0..k-1])
    for (var mi = 0; mi < k; mi++) {
      var mem = members[mi];
      var pre = overlay.querySelector('.trace-pre[data-anim-group="' + group + '"][data-anim-node="' + mem.id + '"]');
      var post = overlay.querySelector('.trace-post[data-anim-group="' + group + '"][data-anim-node="' + mem.id + '"]');
      // The index beside a resting element. Only the OPACITY is set here;
      // whether that change is animated is left to whoever set the transition,
      // which is the landing code. Setting transition to none here would
      // override it, since this runs at the end of every hop — which is
      // exactly what stopped the index from fading in.
      var preSub = overlay.querySelector('.pre-subscript[data-anim-group="' + group + '"][data-anim-node="' + mem.id + '"]');
      if (preSub) preSub.style.opacity = (mi === done) ? '1' : '0';

      // Nodes under the element while it rests here. They are taken back
      // rather than hidden, and only while it is actually over them: the
      // moment it moves on, the tree is exactly as it was.
      //
      // And not before it is over them. A phrase is grown at its base across
      // several steps, so a node beside it is covered only once the part that
      // reaches it has been drawn; dimming everything the finished phrase will
      // eventually cover took nodes back while there was still nothing on top
      // of them.
      var covered = _presentCoveredByTrace[mem.id];
      if (covered) {
        for (var cv = 0; cv < covered.length; cv++) {
          var cel = overlay.querySelector('.present-node[data-node-id="' + covered[cv].id + '"]');
          if (!cel) continue;
          var onTopYet = presentState.currentStep >= covered[cv].step;
          if (mi === done && onTopYet) cel.classList.add('covered-by-mover');
          else cel.classList.remove('covered-by-mover');
        }
      }
      if (pre) {
        pre.style.transition = 'none';
        pre.style.transform = '';
        pre.style.opacity = (mi === done) ? '1' : '0';   // resting element shows here
      }
      if (post) post.style.opacity = (mi < done) ? '1' : '0';  // already a trace
    }

    // Mover + landing decorations
    var copyEls = overlay.querySelectorAll('.present-node[data-copy-group="' + group + '"]');
    for (var c = 0; c < copyEls.length; c++) {
      if (landed) copyEls[c].classList.remove('movement-pending');
      else copyEls[c].classList.add('movement-pending');
    }
    var subEls = overlay.querySelectorAll('.copy-subscript[data-anim-group="' + group + '"]');
    for (var su = 0; su < subEls.length; su++) subEls[su].style.opacity = landed ? '1' : '0';
    var targetOrigEls = overlay.querySelectorAll('.present-node[data-target-orig-group="' + group + '"]');
    for (var t = 0; t < targetOrigEls.length; t++) {
      if (landed) targetOrigEls[t].classList.remove('adj-target-pending');
      else targetOrigEls[t].classList.add('adj-target-pending');
    }
    var expandedLinesEls = overlay.querySelectorAll('.adj-expanded-lines[data-anim-group="' + group + '"]');
    for (var e = 0; e < expandedLinesEls.length; e++) {
      expandedLinesEls[e].style.opacity = landed ? '1' : '0';
      var lns = expandedLinesEls[e].querySelectorAll('line');
      for (var ln = 0; ln < lns.length; ln++) {
        lns[ln].style.strokeDasharray = ''; lns[ln].style.strokeDashoffset = ''; lns[ln].style.transition = '';
      }
    }
    var phrasalEmergingEls = overlay.querySelectorAll('.phrasal-emerging[data-anim-group="' + group + '"]');
    for (var pe = 0; pe < phrasalEmergingEls.length; pe++) {
      phrasalEmergingEls[pe].style.opacity = landed ? '1' : '0';
    }

    // Arrows: hop i is drawn once that hop has fired (i < done). The arrow that
    // leads to the CURRENT intermediate resting spot (i == done-1, and the spot
    // is intermediate) uses "over" geometry so it clears the tall resting
    // element; all others are "short".
    var arrEls = overlay.querySelectorAll('.present-arrow[data-anim-group="' + group + '"]');
    for (var a = 0; a < arrEls.length; a++) {
      var hopN = parseInt(arrEls[a].getAttribute('data-hop'), 10);
      var wantOver = (hopN === done - 1) && (done < k);   // leads to current intermediate rest
      var gEl = setPresentArrowGeometry(group, hopN, wantOver ? 'over' : 'short') || arrEls[a];
      gEl.style.opacity = (hopN < done) ? '1' : '0';
      var paths = gEl.querySelectorAll('path');
      for (var p = 0; p < paths.length; p++) {
        paths[p].style.strokeDasharray = ''; paths[p].style.strokeDashoffset = ''; paths[p].style.opacity = '';
      }
    }
  }

  function goToPresentStep(step) {
    if (!presentState) return;
    if (step < 0) step = 0;
    if (step > presentState.steps.length) step = presentState.steps.length;
    var prevStep = presentState.currentStep;
    presentState.currentStep = step;

    // Going BACKWARDS past a hop step un-marks that hop, so it replays on the
    // way forward again.
    if (step < prevStep) {
      var hs_back = presentState.hopSteps || {};
      var keys_back = Object.keys(hs_back);
      for (var bi = 0; bi < keys_back.length; bi++) {
        if (hs_back[keys_back[bi]] > step) delete presentState.animatedHops[keys_back[bi]];
      }
    }

    // Detect hops whose step is crossed by this forward jump.
    var newlyTriggered = [];   // list of { group, hop, step }
    if (step > prevStep && !presentState.suppressAnimations && presentMovementAnimEnabled()) {
      var hs = presentState.hopSteps || {};
      var keys = Object.keys(hs);
      for (var i = 0; i < keys.length; i++) {
        var ms = hs[keys[i]];
        if (ms > prevStep && ms <= step && !presentState.animatedHops[keys[i]]) {
          var parts = keys[i].split('|');
          newlyTriggered.push({ group: parts[0], hop: parseInt(parts[1], 10), step: ms, key: keys[i] });
        }
      }
      // Fire in derivational order (by step, then hop).
      newlyTriggered.sort(function(a, b) { return (a.step - b.step) || (a.hop - b.hop); });
    }

    // Pre-mark these groups as animating BEFORE updatePresentVisibility, so it
    // won't snap their visuals to a static state and destroy the start frame.
    for (var nt = 0; nt < newlyTriggered.length; nt++) {
      presentState.animatingGroups[newlyTriggered[nt].group] = true;
    }

    updatePresentVisibility();

    if (newlyTriggered.length > 0) {
      playMovementAnimationsSequentially(newlyTriggered);
    }
  }

  // Play a list of hops in order. Auto-play pauses while animating.
  function playMovementAnimationsSequentially(hopList) {
    if (!presentState) return;
    if (hopList.length === 0) return;
    presentState.suppressAdvance = true;
    var idx = 0;
    function next() {
      if (!presentState) return;
      if (idx >= hopList.length) {
        presentState.suppressAdvance = false;
        presentRefreshStars();               // the phrase has landed: its stars may stand
        return;
      }
      var h = hopList[idx++];
      playHopAnimation(h.group, h.hop, next);
    }
    next();
  }

  // THE FRAMEWORK THE PRESENTATION FOLLOWS. GB: the base structure is built
  // whole (D-structure), then every overt application of Move alpha
  // (S-structure), then the covert ones (LF); conditions on a level are
  // reported at that level. MP: Merge and Move interleave, a hop firing as
  // soon as its landing site is built, and every verdict is reported on the
  // tree as it stands. Chosen in the Present menu; MP unless GB is set.
  var PRESENT_FRAMEWORK_KEY = 'merge.syntaxtree.presentFramework.v1';
  function presentFramework() {
    try { return localStorage.getItem(PRESENT_FRAMEWORK_KEY) === 'gb' ? 'gb' : 'mp'; } catch (e) { return 'mp'; }
  }
  function setPresentFramework(fw) {
    try { localStorage.setItem(PRESENT_FRAMEWORK_KEY, fw === 'mp' ? 'mp' : 'gb'); } catch (e) {}
  }
  // The three layers of the caption, each its own switch, on unless set off.
  var PRESENT_CAPTIONS_KEY = 'merge.syntaxtree.presentCaptions.v1';
  var PRESENT_STRING_KEY = 'merge.syntaxtree.presentString.v1';
  var PRESENT_VERDICTS_KEY = 'merge.syntaxtree.presentVerdicts.v1';
  function presentSwitchOn(key) { try { return localStorage.getItem(key) !== '0'; } catch (e) { return true; } }
  function setPresentSwitch(key, on) { try { localStorage.setItem(key, on ? '1' : '0'); } catch (e) {} }
  function presentCaptionsEnabled() { return presentSwitchOn(PRESENT_CAPTIONS_KEY); }
  function setPresentCaptions(on) { setPresentSwitch(PRESENT_CAPTIONS_KEY, on); }
  function presentStringEnabled() { return presentSwitchOn(PRESENT_STRING_KEY); }
  function setPresentString(on) { setPresentSwitch(PRESENT_STRING_KEY, on); }
  function presentVerdictsEnabled() { return presentSwitchOn(PRESENT_VERDICTS_KEY); }
  function setPresentVerdicts(on) { setPresentSwitch(PRESENT_VERDICTS_KEY, on); }
  // WHERE THE CAPTION CARD GOES, chosen in the Present menu.
  //   bottom -- under the tree, in room reserved ONCE for the tallest card of
  //             the whole run, so the tree neither moves nor is covered;
  //   side   -- beside the tree, in a column on the right;
  //   float  -- over the tree at the bottom, translucent until the pointer
  //             rests on it.
  var PRESENT_CAPTION_LAYOUT_KEY = 'merge.syntaxtree.presentCaptionLayout.v1';
  function presentCaptionLayout() {
    try { var v = localStorage.getItem(PRESENT_CAPTION_LAYOUT_KEY); return (v === 'side' || v === 'float') ? v : 'bottom'; } catch (e) { return 'bottom'; }
  }
  function setPresentCaptionLayout(v) {
    try { localStorage.setItem(PRESENT_CAPTION_LAYOUT_KEY, (v === 'side' || v === 'float') ? v : 'bottom'); } catch (e) {}
  }
  // Apply the layout to the open presentation. For the bottom layout the
  // card of every step is rendered once, off screen, and the tallest sets
  // the room reserved for the whole run: a presentation keeps one layout,
  // as a slide deck does, and nothing behind the card ever moves or hides.
  function applyPresentCaptionLayout() {
    if (!presentState) return;
    var overlay = presentState.overlayEl, layout = presentCaptionLayout();
    overlay.classList.remove('cap-bottom', 'cap-side', 'cap-float');
    overlay.classList.add('cap-' + layout);
    if (layout !== 'bottom') { overlay.style.removeProperty('--present-reserve'); return; }
    var probe = document.createElement('div');
    probe.className = 'present-caption';
    probe.style.visibility = 'hidden';
    probe.style.pointerEvents = 'none';
    overlay.appendChild(probe);
    var tallest = 0;
    for (var s = 0; s <= presentState.steps.length; s++) {
      renderPresentCaptionInto(probe, s);
      if (probe.childNodes.length) tallest = Math.max(tallest, probe.offsetHeight);
    }
    overlay.removeChild(probe);
    // The controls sit in the bottom 84px; the card stands above them.
    overlay.style.setProperty('--present-reserve', (tallest ? tallest + 12 : 0) + 84 + 12 + 'px');
  }
  // Returns whether movement animations should play in present mode.
  // Defaults to true; user can disable via View menu.
  var PRESENT_ANIM_KEY = 'merge.syntaxtree.presentMovementAnim.v1';
  function presentMovementAnimEnabled() {
    try {
      var v = localStorage.getItem(PRESENT_ANIM_KEY);
      return v !== '0';  // anything else (null/undefined/'1') = true
    } catch (e) { return true; }
  }
  function setPresentMovementAnim(enabled) {
    try { localStorage.setItem(PRESENT_ANIM_KEY, enabled ? '1' : '0'); } catch (e) {}
  }

  // M-key handler in present mode: replay the most recently animated
  // movement. Looks for the highest-step group that's already been animated
  // and replays it from scratch (resetting its visual state first).
  function replayLastMovement() {
    if (!presentState) return;
    // Find the most recent animated hop (largest step ≤ currentStep).
    var hs = presentState.hopSteps || {};
    var bestKey = null, bestStep = 0;
    var keys = Object.keys(hs);
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      if (presentState.animatedHops[key] && hs[key] <= presentState.currentStep && hs[key] > bestStep) {
        bestStep = hs[key];
        bestKey = key;
      }
    }
    if (!bestKey) return;
    var parts = bestKey.split('|');
    var group = parts[0], hop = parseInt(parts[1], 10);
    // Reset this hop (and any later ones for the group) and replay just it.
    delete presentState.animatedHops[bestKey];
    syncChainVisuals(group);
    presentState.animatingGroups[group] = true;
    presentState.suppressAdvance = true;
    playHopAnimation(group, hop, function() {
      presentState.suppressAdvance = false;
      presentRefreshStars();
    });
  }

  // Animate a SINGLE hop of a chain (Merge/Move interleave: each hop fires when
  // its landing site is built). The moved element rests at members[hop] before
  // this fires; it slides to members[hop+1], leaving a trace behind. If it
  // lands on the mover (last hop), the mover/subscript/wrapper are revealed.
  // Dashed/dotted arrows fade in (no solid-flash); solid arrows stroke-draw.
  // Sample a path "d" string into ~N+1 points by parsing it analytically
  // (handles the M / L / Q commands our arrows use). This avoids
  // getTotalLength/getPointAtLength, which can return 0 / throw on a path that
  // was just inserted via innerHTML and not yet laid out.
  function samplePathString(d, N) {
    if (!d) return [];
    var toks = d.match(/[MLQ]|-?\d+(?:\.\d+)?/g);
    if (!toks) return [];
    var segs = [], last = null, start = null, i = 0;
    while (i < toks.length) {
      var c = toks[i++];
      if (c === 'M') { last = { x: +toks[i++], y: +toks[i++] }; if (!start) start = last; }
      else if (c === 'L') { var l1 = { x: +toks[i++], y: +toks[i++] }; segs.push({ t: 'L', a: last, b: l1 }); last = l1; }
      else if (c === 'Q') { var qc = { x: +toks[i++], y: +toks[i++] }, qe = { x: +toks[i++], y: +toks[i++] }; segs.push({ t: 'Q', a: last, c: qc, b: qe }); last = qe; }
      else { /* skip stray number */ }
    }
    if (!start) return [];
    if (!segs.length) return [start];
    var lens = segs.map(function(s) {
      if (s.t === 'L') return Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y);
      return Math.hypot(s.c.x - s.a.x, s.c.y - s.a.y) + Math.hypot(s.b.x - s.c.x, s.b.y - s.c.y);
    });
    var total = lens.reduce(function(a, b) { return a + b; }, 0) || 1;
    var pts = [start];
    for (var si = 0; si < segs.length; si++) {
      var s = segs[si];
      var cnt = Math.max(1, Math.round(N * lens[si] / total));
      for (var k = 1; k <= cnt; k++) {
        var tt = k / cnt;
        if (s.t === 'L') {
          pts.push({ x: s.a.x + (s.b.x - s.a.x) * tt, y: s.a.y + (s.b.y - s.a.y) * tt });
        } else {
          var u = 1 - tt;
          pts.push({ x: u * u * s.a.x + 2 * u * tt * s.c.x + tt * tt * s.b.x,
                     y: u * u * s.a.y + 2 * u * tt * s.c.y + tt * tt * s.b.y });
        }
      }
    }
    return pts;
  }

  function playHopAnimation(group, hop, onDone) {
    if (!presentState) { if (onDone) onDone(); return; }
    var overlay = presentState.overlayEl;
    var svgEl = overlay.querySelector('svg');
    var hopKey = group + '|' + hop;

    var members = chainMembersDeepestFirst(group);
    if (!members || hop >= members.length - 1) {
      presentState.animatedHops[hopKey] = true;
      delete presentState.animatingGroups[group];
      syncChainVisuals(group);
      if (onDone) onDone();
      return;
    }
    var k = members.length - 1;
    var src = members[hop], dst = members[hop + 1];
    var isLast = (hop === k - 1);

    presentState.animatingGroups[group] = true;
    presentState.lastMovementHop = hopKey;

    // The phantom is the SOURCE position's content layer (the resting element).
    var phantom = overlay.querySelector('.trace-pre[data-anim-group="' + group + '"][data-anim-node="' + src.id + '"]');
    if (!phantom) {
      presentState.animatedHops[hopKey] = true;
      delete presentState.animatingGroups[group];
      syncChainVisuals(group);
      if (onDone) onDone();
      return;
    }

    var metaG = getMovementMeta(group);
    var lineSolid = !(metaG.lineStyle === 'dashed' || metaG.lineStyle === 'dotted');

    phantom.style.transition = 'none';
    phantom.style.transform = '';
    phantom.style.opacity = '1';

    var PULSE_MS = 200, EXPAND_MS = 350, HOP_MS = 700, FADE_MS = 300;
    function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

    // On the LAST hop, the final landing's adjunction branches / target_orig
    // heads expand up front (they belong to the merge that lands the element).
    var expandedLines = isLast ? overlay.querySelector('.adj-expanded-lines[data-anim-group="' + group + '"]') : null;
    var targetOrigEls = isLast ? overlay.querySelectorAll('.present-node[data-target-orig-group="' + group + '"]') : [];
    if (expandedLines) { expandedLines.style.transition = 'opacity ' + EXPAND_MS + 'ms ease'; expandedLines.style.opacity = '1'; }
    for (var to = 0; to < targetOrigEls.length; to++) {
      targetOrigEls[to].style.transition = 'opacity ' + EXPAND_MS + 'ms ease';
      targetOrigEls[to].classList.remove('adj-target-pending');
    }

    function landSrcTrace() {
      // src position is now vacated → show its trace decoration.
      var post = overlay.querySelector('.trace-post[data-anim-group="' + group + '"][data-anim-node="' + src.id + '"]');
      if (post) { post.style.transition = 'opacity ' + FADE_MS + 'ms ease'; post.style.opacity = '1'; }
      // The arrow that pointed AT src (the previous hop) no longer needs to
      // clear a tall resting element there — shorten it to the trace.
      if (hop >= 1) setPresentArrowGeometry(group, hop - 1, 'short', true);
      // hide the phantom (the src pre-layer) — the element now lives at dst
      phantom.style.transition = 'none';
      phantom.style.opacity = '0';
      phantom.style.transform = '';
      // The index fades in exactly ONCE, on the first hop, which is when the
      // chain comes into being and the index first means something. On every
      // later hop the element already carries it — it is part of the layer
      // that flies — so fading it again would be a blink conveying nothing:
      // an index that was on screen a moment ago disappears and returns.
      // The opacity itself is set by syncChainVisuals, which runs next; all
      // that is decided here is whether the change is animated.
      var idxTransition = (hop === 0) ? ('opacity ' + FADE_MS + 'ms ease') : 'none';

      if (isLast) {
        // Landed on the mover: reveal copy + subscript + phrasal wrapper.
        var copyEls = overlay.querySelectorAll('.present-node[data-copy-group="' + group + '"]');
        for (var c = 0; c < copyEls.length; c++) { copyEls[c].style.transition = 'none'; copyEls[c].classList.remove('movement-pending'); }
        var phrasalEmerging = overlay.querySelector('.phrasal-emerging[data-anim-group="' + group + '"]');
        if (phrasalEmerging) { phrasalEmerging.style.transition = 'opacity ' + FADE_MS + 'ms ease'; phrasalEmerging.style.opacity = '1'; }
        var subEl = overlay.querySelector('.copy-subscript[data-anim-group="' + group + '"]');
        if (subEl) subEl.style.transition = idxTransition;
      } else {
        // Landed on an intermediate position: the element now rests there.
        // The content SNAPS, because the phantom was already drawn at this
        // spot and a fade would show it twice.
        var dstPre = overlay.querySelector('.trace-pre[data-anim-group="' + group + '"][data-anim-node="' + dst.id + '"]');
        if (dstPre) { dstPre.style.transition = 'none'; dstPre.style.transform = ''; dstPre.style.opacity = '1'; }
        var dstSub = overlay.querySelector('.pre-subscript[data-anim-group="' + group + '"][data-anim-node="' + dst.id + '"]');
        if (dstSub) dstSub.style.transition = idxTransition;
      }
    }

    function finish() {
      delete presentState.animatingGroups[group];
      presentState.animatedHops[hopKey] = true;
      syncChainVisuals(group);
      if (onDone) onDone();
    }

    function startSlide() {
      if (!presentState || !presentState.animatingGroups[group]) return;
      // Pulse this hop's endpoints.
      var prS = createPulseRing(src.x, src.y), prD = createPulseRing(dst.x, dst.y);
      svgEl.appendChild(prS); svgEl.appendChild(prD);
      setTimeout(function() { if (prS.parentNode) prS.remove(); if (prD.parentNode) prD.remove(); }, 350);

      var arrowG = overlay.querySelector('.present-arrow[data-anim-group="' + group + '"][data-hop="' + hop + '"]');
      if (!arrowG) {
        // No arrow for this hop — glide the phantom across (node-to-node).
        phantom.style.transition = 'transform ' + HOP_MS + 'ms ease';
        phantom.style.transform = 'translate(' + (dst.x - src.x) + 'px,' + (dst.y - src.y) + 'px)';
        setTimeout(function() { landSrcTrace(); finish(); }, HOP_MS);
        return;
      }
      var paths = arrowG.querySelectorAll('path');
      var vp = paths.length >= 2 ? paths[1] : paths[0];
      var thickHit = paths.length >= 2 ? paths[0] : null;
      arrowG.style.opacity = '1';

      // Compute this hop's TARGET geometry in memory (intermediate landings use
      // "over" so the arrow clears the tall resting element; the last hop uses
      // "short"). We extract the path string from the generated markup and draw
      // by setAttribute on the existing path — NO innerHTML rebuild on an SVG
      // <g> (that was unreliable and produced d-less paths / crashes).
      var metaA = getMovementMeta(group);
      var isTopA = (hop === members.length - 2);
      var endOv = presentDisplayedHeight(members[members.length - 1]);
      var targetMarkup = buildArrowMarkup(src, dst, metaA, group, false, isTopA, undefined, false, endOv, undefined, undefined, false, true);
      var tdm = targetMarkup.match(/d="([^"]+)"/);
      var targetD = tdm ? tdm[1] : vp.getAttribute('d');
      // Keep the static-sync state consistent so finish()/syncChainVisuals
      // won't try to rebuild (and snap) this arrow.
      arrowG.setAttribute('data-arrow-mode', isLast ? 'short' : 'over');

      var savedME = vp.getAttribute('marker-end');
      var savedMS = vp.getAttribute('marker-start');
      var samples = samplePathString(targetD, 80);
      var canGrow = samples.length >= 2 && isFinite(samples[0].x) && isFinite(samples[samples.length - 1].x);
      var N = canGrow ? samples.length - 1 : 0;
      var p0 = canGrow ? samples[0] : { x: src.x, y: src.y };
      var p1 = canGrow ? samples[N] : { x: dst.x, y: dst.y };
      var anchorX = p0.x, anchorY = p0.y;
      var corrDx = (dst.x - src.x) - (p1.x - p0.x);
      var corrDy = (dst.y - src.y) - (p1.y - p0.y);

      // Hide the head while drawing; reveal it when the line nearly arrives.
      if (savedME) vp.removeAttribute('marker-end');
      if (savedMS) vp.removeAttribute('marker-start');
      vp.style.transition = 'none';
      if (canGrow) {
        vp.style.opacity = '';
        vp.setAttribute('d', 'M ' + samples[0].x.toFixed(1) + ',' + samples[0].y.toFixed(1));
      } else {
        // Fallback: show the full target line, fade it in, phantom moves linearly.
        if (targetD) vp.setAttribute('d', targetD);
        vp.style.opacity = '0';
      }
      if (thickHit && targetD) thickHit.setAttribute('d', targetD);
      if (thickHit) thickHit.style.opacity = '0';

      var startT = performance.now();
      var markerRestored = false;
      function frame(now) {
        if (!presentState || !presentState.animatingGroups[group]) return;
        var p = Math.min(1, (now - startT) / HOP_MS);
        var pe = easeInOutCubic(p);
        var ptx, pty;
        if (canGrow) {
          var fidx = pe * N;
          var idx = Math.floor(fidx);
          if (idx < 0) idx = 0; if (idx > N) idx = N;
          var a = samples[idx], b = samples[Math.min(N, idx + 1)];
          var f = fidx - idx;
          ptx = a.x + (b.x - a.x) * f;
          pty = a.y + (b.y - a.y) * f;
        } else {
          ptx = p0.x + (p1.x - p0.x) * pe;
          pty = p0.y + (p1.y - p0.y) * pe;
        }
        phantom.style.transition = 'none';
        phantom.style.transform = 'translate(' + ((ptx - anchorX) + corrDx * pe) + 'px,' + ((pty - anchorY) + corrDy * pe) + 'px)';
        if (canGrow) {
          // Grow the line: partial polyline from start up to the current tip.
          var idx2 = Math.min(N, Math.floor(pe * N));
          var f2 = pe * N - idx2;
          var d = 'M ' + samples[0].x.toFixed(1) + ',' + samples[0].y.toFixed(1);
          for (var s2 = 1; s2 <= idx2; s2++) d += ' L ' + samples[s2].x.toFixed(1) + ',' + samples[s2].y.toFixed(1);
          if (f2 > 0) d += ' L ' + ptx.toFixed(1) + ',' + pty.toFixed(1);
          vp.setAttribute('d', d);
        } else {
          // Fallback reveal: fade the full line in.
          vp.style.opacity = String(pe);
        }
        if (pe >= 0.92 && !markerRestored) {
          markerRestored = true;
          if (savedME) vp.setAttribute('marker-end', savedME);
          if (savedMS) vp.setAttribute('marker-start', savedMS);
        }
        if (p < 1) {
          requestAnimationFrame(frame);
        } else {
          // Restore the exact (smooth) target path + markers + hit-path.
          if (targetD) vp.setAttribute('d', targetD);
          vp.style.opacity = '';
          if (savedME) vp.setAttribute('marker-end', savedME);
          if (savedMS) vp.setAttribute('marker-start', savedMS);
          if (thickHit) { if (targetD) thickHit.setAttribute('d', targetD); thickHit.style.opacity = ''; }
          vp.style.transition = '';
          landSrcTrace();
          finish();
        }
      }
      requestAnimationFrame(frame);
    }

    setTimeout(startSlide, PULSE_MS + (isLast ? EXPAND_MS : 0));
  }

  // Yellow pulse ring at (x, y), animated and self-cleaning
  function createPulseRing(x, y) {
    var ns = 'http://www.w3.org/2000/svg';
    var ring = document.createElementNS(ns, 'circle');
    ring.setAttribute('cx', x);
    ring.setAttribute('cy', y + LABEL_FONT_SIZE / 2);
    ring.setAttribute('r', '4');
    ring.setAttribute('fill', 'none');
    ring.setAttribute('stroke', '#E8A93B');
    ring.setAttribute('stroke-width', '2');
    ring.style.opacity = '1';
    ring.style.transition = 'all 280ms ease-out';
    // Trigger animation on next frame
    requestAnimationFrame(function() {
      ring.setAttribute('r', '22');
      ring.style.opacity = '0';
    });
    return ring;
  }


  function presentNext() {
    if (!presentState) return;
    if (presentState.currentStep >= presentState.steps.length) {
      stopAutoPlay();
      return;
    }
    goToPresentStep(presentState.currentStep + 1);
  }
  function presentPrev() {
    if (!presentState) return;
    stopAutoPlay();
    goToPresentStep(presentState.currentStep - 1);
  }
  // Restart is step zero, nothing shown, the opening caption up. It used to
  // step on to 1 a moment later so that an empty stage did not look like a
  // dead button; the caption now says what the empty stage is.
  function presentRestart() {
    if (!presentState) return;
    stopAutoPlay();
    goToPresentStep(0);
  }

  // Auto-play speed (ms per step). User-adjustable, persisted in localStorage.
  var SPEED_KEY = 'merge.syntaxtree.autoSpeed.v1';
  var DEFAULT_SPEED = 1200;
  function getStoredAutoSpeed() {
    try {
      var v = parseInt(localStorage.getItem(SPEED_KEY), 10);
      if (!isNaN(v) && v >= 200 && v <= 10000) return v;
    } catch (e) {}
    return DEFAULT_SPEED;
  }
  function setStoredAutoSpeed(ms) {
    try { localStorage.setItem(SPEED_KEY, String(ms)); } catch (e) {}
  }

  function startAutoPlay() {
    if (!presentState) return;
    presentState.autoPlay = true;
    updatePresentVisibility();
    function tick() {
      if (!presentState || !presentState.autoPlay) return;
      if (presentState.currentStep >= presentState.steps.length) {
        stopAutoPlay();
        return;
      }
      // If we're mid-animation, wait it out before advancing
      if (presentState.suppressAdvance) {
        presentState.autoPlayTimer = setTimeout(tick, 200);
        return;
      }
      presentNext();
      presentState.autoPlayTimer = setTimeout(tick, getStoredAutoSpeed());
    }
    presentState.autoPlayTimer = setTimeout(tick, getStoredAutoSpeed());
  }
  function stopAutoPlay() {
    if (!presentState) return;
    presentState.autoPlay = false;
    if (presentState.autoPlayTimer) {
      clearTimeout(presentState.autoPlayTimer);
      presentState.autoPlayTimer = null;
    }
    updatePresentVisibility();
  }
  function toggleAutoPlay() {
    if (!presentState) return;
    if (presentState.autoPlay) stopAutoPlay();
    else {
      // If we're already at the end, restart first
      if (presentState.currentStep >= presentState.steps.length) {
        goToPresentStep(0);
        setTimeout(function() { startAutoPlay(); }, 200);
      } else {
        startAutoPlay();
      }
    }
  }

  function scheduleHideControls() {
    if (!presentState) return;
    if (presentState.controlsHideTimer) clearTimeout(presentState.controlsHideTimer);
    var ctrl = document.getElementById('presentControls');
    if (!ctrl) return;
    ctrl.classList.remove('idle');
    presentState.controlsHideTimer = setTimeout(function() {
      if (ctrl) ctrl.classList.add('idle');
    }, 2000);
  }

  function bindPresentControls() {
    document.getElementById('pcPrev').addEventListener('click', function(e) { e.stopPropagation(); presentPrev(); });
    document.getElementById('pcNext').addEventListener('click', function(e) { e.stopPropagation(); presentNext(); });
    document.getElementById('pcPlayPause').addEventListener('click', function(e) { e.stopPropagation(); toggleAutoPlay(); });
    document.getElementById('pcRestart').addEventListener('click', function(e) { e.stopPropagation(); presentRestart(); });
    document.getElementById('pcExit').addEventListener('click', function(e) { e.stopPropagation(); exitPresent(); });

    // Speed slider — updates value live, even during auto-play
    var speedSlider = document.getElementById('pcSpeed');
    var speedValue = document.getElementById('pcSpeedValue');
    speedSlider.addEventListener('input', function(e) {
      e.stopPropagation();
      var ms = parseInt(speedSlider.value, 10);
      setStoredAutoSpeed(ms);
      speedValue.textContent = (ms / 1000).toFixed(1) + 's';
    });
    // Stop slider clicks/drags from bubbling up and triggering controls hide
    speedSlider.addEventListener('mousedown', function(e) { e.stopPropagation(); });
    speedSlider.addEventListener('click', function(e) { e.stopPropagation(); });

    // Mouse movement reveals controls
    presentState.overlayEl.addEventListener('mousemove', scheduleHideControls);
  }

  // ================================================================
  // WHAT A STEP SAYS. A presentation that only draws answers one question,
  // how the tree was built; a class also needs to hear what each step did,
  // to see the string it has produced so far, and to see a violation at the
  // step that produces it rather than on a list at the end. All three read
  // the tree AS IT STANDS AT THE STEP: the nodes revealed so far, and each
  // chain with its phrase at the position its fired hops have carried it to.
  //
  // THE DERIVATION SHOWN IS THE MINIMALIST ONE -- Merge, and Move as soon as
  // the landing site is built -- which is what computePresentSteps computes.
  // The GB picture is representational, D-structure to S-structure to LF,
  // and is a different presentation, not a different reading of this one.
  // ================================================================

  // The tree as it stands at `step`: a copy holding the revealed nodes, with
  // every chain that has not finished moving put back where it stands -- the
  // phrase at the member its fired hops reached, the members above it absent,
  // the members below it traces. A phrasal mover carries its words into the
  // in-situ leaf, so the string and the checks see the phrase, not a gap.
  function presentTableAt(step) {
    // A landing site and the mover it holds have no reveal step of their own:
    // the movement step is their reveal. So what is revealed is read from
    // three sources that agree with the screen -- the reveal steps, the nodes
    // the presentation marks as shown by this step, and for every chain the
    // members its fired hops have reached with the projections holding them.
    var revealed = {};
    for (var i = 0; i < step && i < presentState.steps.length; i++) {
      var st = presentState.steps[i];
      if (st.type === 'reveal') revealed[st.nodeId] = true;
    }
    var shown = presentState.overlayEl ? presentState.overlayEl.querySelectorAll('.present-node[data-node-id]') : [];
    for (var si = 0; si < shown.length; si++) {
      if (parseInt(shown[si].getAttribute('data-step'), 10) <= step) revealed[shown[si].getAttribute('data-node-id')] = true;
    }
    var fired = {}, hs = presentState.hopSteps || {};
    for (var key in hs) if (hs.hasOwnProperty(key) && hs[key] <= step) { var g = key.split('|')[0]; fired[g] = (fired[g] || 0) + 1; }
    for (var fg in fired) if (fired.hasOwnProperty(fg)) {
      var fm = chainMembersDeepestFirst(fg);
      if (!fm) continue;
      for (var fi = 0; fi <= fired[fg] && fi < fm.length; fi++) {
        revealed[fm[fi].id] = true;
        if (fm[fi].parentId !== null && fm[fi].parentId !== undefined) revealed[fm[fi].parentId] = true;
      }
    }
    var table = {};
    for (var id in nodes) if (nodes.hasOwnProperty(id) && revealed[id]) table[id] = JSON.parse(JSON.stringify(nodes[id]));
    var order = presentTreeOrder();
    var groups = {};
    for (var id2 in nodes) if (nodes.hasOwnProperty(id2) && nodes[id2].movementGroup) groups[nodes[id2].movementGroup] = true;
    for (var g2 in groups) {
      var mem = chainMembersDeepestFirst(g2);
      if (!mem) continue;
      var f = fired[g2] || 0, N = mem.length - 1;
      if (f >= N) continue;                       // fully moved: as drawn
      var here = table[mem[f].id], mover = mem[N];
      if (here) {
        here.isTrace = false; here.isCopy = true;
        here.label = here.label || mover.label;
        // The pieces of a phrasal mover that the presentation has revealed
        // at the base before the phrase moves hang under the in-situ node,
        // in sentence order, so the string and the checks see one phrase
        // where it stands and not its words twice. With no piece revealed the
        // node carries the whole yield as its word.
        var pieces = presentRevealedPiecesOf(table, mover.id, order);
        if (pieces.length) {
          here.children = pieces;
          here.isHead = false; here.isLeaf = false; here.triangle = false;   // a phrase with daughters, whatever the trace leaf carried
          for (var pj = 0; pj < pieces.length; pj++) table[pieces[pj]].parentId = here.id;
          here.word = mover.word;
        } else {
          here.word = mover.word || presentYieldOf(nodes, mover.id);
        }
      }
      for (var mi = f + 1; mi < N; mi++) presentDropFromTable(table, mem[mi].id);
      if (here) delete table[mover.id]; else presentDropFromTable(table, mover.id);
    }
    for (var id3 in table) if (table.hasOwnProperty(id3)) {
      table[id3].children = (table[id3].children || []).filter(function (c) { return !!table[c]; });
    }
    return table;
  }
  // Every node numbered in the order the tree gives them, a leaf's number
  // being its place in the sentence.
  function presentTreeOrder() {
    var order = {}, k = 0;
    (function number(id) { var n = nodes[id]; if (!n) return; order[id] = k++; for (var i = 0; i < (n.children || []).length; i++) number(n.children[i]); })(presentState.rootId);
    return order;
  }
  // The topmost revealed descendants of a node, in tree order: those in the
  // table whose own parent is not, the node itself excluded.
  function presentRevealedPiecesOf(table, id, order) {
    var out = [];
    (function walk(cur, top) {
      var n = nodes[cur];
      if (!n) return;
      if (cur !== id && table[cur]) { if (top) out.push(cur); top = false; }
      for (var i = 0; i < (n.children || []).length; i++) walk(n.children[i], top);
    })(id, true);
    out.sort(function (a, b) { return (order[a] || 0) - (order[b] || 0); });
    return out;
  }
  function presentDropFromTable(table, id) {
    if (!table[id]) return;
    var kids = (table[id].children || []).slice();
    delete table[id];
    for (var i = 0; i < kids.length; i++) presentDropFromTable(table, kids[i]);
  }
  // The string of a subtree in a table: overt words in order, a trace as t
  // with its chain letter, null signs left out.
  function presentYieldOf(table, rootId) {
    var out = [];
    (function walk(id) {
      var n = table[id];
      if (!n) return;
      if (!n.children || !n.children.length) {
        if (n.isTrace) { var g = String(n.movementGroup || ''), sub = ''; for (var c = 0; c < g.length; c++) sub += (typeof SUBSCRIPT_MAP !== 'undefined' && SUBSCRIPT_MAP[g[c]]) || g[c]; out.push('t' + sub); return; }
        var w = richToPlain(n.word || '');
        if (w && w !== '\u2205' && w !== '\u00D8' && w !== 'e') out.push(w);
        return;
      }
      for (var i = 0; i < n.children.length; i++) walk(n.children[i]);
    })(rootId);
    return out.join(' ');
  }
  // The string at a step: the leaves of the tree in sentence order, those the
  // table holds, as the table holds them -- pieces not yet joined still stand
  // in their order, since Merge does not reorder.
  function presentStringAt(table) {
    // The table is a forest until the root is revealed. Its roots are taken
    // in the order the tree gives them, and each is walked by the table's own
    // shape, which is where an in-situ phrase keeps its pieces.
    var order = presentTreeOrder(), roots = [];
    for (var id in table) if (table.hasOwnProperty(id)) {
      var p = table[id].parentId;
      if (p === null || p === undefined || !table[p]) roots.push(id);
    }
    roots.sort(function (a, b) { return (order[a] || 0) - (order[b] || 0); });
    var out = [];
    for (var r = 0; r < roots.length; r++) { var y = presentYieldOf(table, roots[r]); if (y) out.push(y); }
    return out.join(' ');
  }
  // Run a function against a table standing in for the tree. The checks read
  // the global table, as undo and redo replace it; this borrows that.
  function withPresentTable(table, fn) {
    var saved = nodes, savedFallback = bindingDomainRootFallback;
    nodes = table;
    // A forest whose root is not yet built has no root sentence: the domain
    // functions must not take a fragment for one. Once the root is in the
    // table the tree is what the canvas judges, fallback and all.
    bindingDomainRootFallback = !!table[presentState.rootId];
    try { return fn(); } finally { nodes = saved; bindingDomainRootFallback = savedFallback; }
  }

  // A node named for a caption: its label and its word, each marked so the
  // caption can set them apart -- the label in the label face, the word as
  // the panel sets a variable. The marks are private-use code points that no
  // label or word contains.
  var LABEL_OPEN = '\uE002', LABEL_CLOSE = '\uE003';
  function presentNodeName(n, table) {
    if (!n) return '?';
    // The label and the word travel as the rich markup the canvas draws,
    // so a superscript zero or an italic v survives into the caption; a
    // yield computed from the leaves is plain text and is escaped.
    var w = n.word || '', l = n.label || '';
    if (richIsEmpty(w) && ((n.children && n.children.length) || n.isTrace)) w = escapeXml(presentYieldOf(table || nodes, n.id));
    var lm = !richIsEmpty(l) ? LABEL_OPEN + l + LABEL_CLOSE : '', wm = !richIsEmpty(w) ? VAR_OPEN + w + VAR_CLOSE : '';
    return (lm && wm) ? lm + ' ' + wm : (lm || wm || '?');
  }
  function presentLabelMark(l) { return richIsEmpty(l) ? '' : LABEL_OPEN + l + LABEL_CLOSE; }
  // Append a caption string: labels and words become spans, the rest text.
  function appendCaptionText(el, marked) {
    var re = new RegExp('(' + VAR_OPEN + '[^' + VAR_CLOSE + ']*' + VAR_CLOSE + '|' + LABEL_OPEN + '[^' + LABEL_CLOSE + ']*' + LABEL_CLOSE + ')', 'g');
    var last = 0, m;
    while ((m = re.exec(marked)) !== null) {
      if (m.index > last) el.appendChild(document.createTextNode(marked.slice(last, m.index)));
      var span = document.createElement('span');
      var isLabel = m[1].charAt(0) === LABEL_OPEN;
      span.className = isLabel ? 'pc-cap-label' : 'binding-notice-var';
      span.innerHTML = richToChipHtml(m[1].slice(1, -1), !isLabel);
      el.appendChild(span);
      last = m.index + m[0].length;
    }
    if (last < marked.length) el.appendChild(document.createTextNode(marked.slice(last)));
  }
  // A position named for a caption, off the same reading the node menu shows.
  function presentPositionName(id, table) {
    var p = argumentPositionOf(id);
    var par = nodes[id] ? nodes[nodes[id].parentId] : null;
    var pl = par ? richToPlain(par.label || '') : '';
    if (!p) return pl;
    var xp = p.headId !== undefined && nodes[p.headId] ? presentLabelMark(nodes[p.headId].label) : LABEL_OPEN + escapeXml(p.head) + LABEL_CLOSE;
    if (p.kind === 'complement') return t('present.cap.pos.comp', { head: p.headId !== undefined && nodes[p.headId] ? presentNodeName(nodes[p.headId], table) : xp });
    if (p.kind === 'subject' || p.kind === 'specifier') return t('present.cap.pos.spec', { xp: xp });
    return t('present.cap.pos.adjoin', { xp: xp });
  }
  // A node as it stands at a step: its table entry; for a chain member the
  // table has put back at an earlier position, that position; else the
  // node as drawn.
  function presentStandIn(table, id) {
    if (table[id]) return table[id];
    var n = nodes[id];
    if (n && n.movementGroup) {
      var mem = chainMembersDeepestFirst(n.movementGroup);
      if (mem) for (var i = 0; i < mem.length; i++) if (table[mem[i].id] && table[mem[i].id].isCopy && !nodes[mem[i].id].isCopy) return table[mem[i].id];
    }
    return n;
  }
  // The sentence for a step: what was added, merged, projected, or moved.
  function presentStepCaption(step, table) {
    if (!presentState || step < 1) return t('present.cap.start');
    table = table || presentTableAt(step);
    var at = function (id) { return presentStandIn(table, id); };
    var st = presentState.steps[step - 1];
    if (!st) return '';
    if (st.type === 'movement') {
      var mem = chainMembersDeepestFirst(st.group);
      if (!mem) return '';
      var from = mem[st.hop], to = mem[st.hop + 1], mover = mem[mem.length - 1];
      var name = presentNodeName(mover, table);
      if (isSyntacticHead(mover)) {
        // Into a head position (the landing hangs under a bar or phrase):
        // the head moves from one position to the other. Under another
        // head (a complex head): it adjoins to that head.
        var host = nodes[to.parentId];
        if (host && isSyntacticHead(host)) return t('present.cap.headMove', { mover: name, to: presentLabelMark(host.label) });
        var wd = mover.word || '';
        return t('present.cap.headMoveTo', { mover: !richIsEmpty(wd) ? VAR_OPEN + wd + VAR_CLOSE : name, from: presentLabelMark(from.label), to: presentLabelMark(to.label) });
      }
      var kind = landingKindOf(to.id) === 'A-bar' ? t('present.cap.kind.abar') : t('present.cap.kind.a');
      return t('present.cap.move', { mover: name, from: presentPositionName(from.id, table), to: presentPositionName(to.id, table), kind: kind });
    }
    var n = at(st.nodeId);
    if (!n) return '';
    // The daughters as the step has them: an in-situ phrase has the pieces
    // revealed before it, so their union is what this step merges.
    var kids = (n.children && n.children.length) ? n.children : ((nodes[st.nodeId] && nodes[st.nodeId].children) || []);
    if (!kids.length || n.isHead) return t('present.cap.add', { node: presentNodeName(n, table) });
    if (kids.length === 1) {
      // Under GB a landing site is formed at D-structure with the position
      // Move alpha will fill still empty: the drawn node has two daughters,
      // the table one, and the absent one is a chain member not yet moved.
      var drawn = (nodes[st.nodeId] && nodes[st.nodeId].children) || [];
      if (drawn.length === 2) {
        var absent = nodes[drawn[0] === kids[0] ? drawn[1] : drawn[0]];
        if (absent && absent.movementGroup && !table[absent.id]) return t('present.cap.formEmpty', { a: presentNodeName(at(kids[0]), table), label: presentLabelMark(n.label) });
      }
      return t('present.cap.project', { from: presentNodeName(at(kids[0]), table), label: presentLabelMark(n.label) });
    }
    // GB has no Merge: two sisters FORM their mother by the X-bar schema.
    return t(presentFramework() === 'gb' ? 'present.cap.form' : 'present.cap.merge', { a: presentNodeName(at(kids[0]), table), b: presentNodeName(at(kids[1]), table), label: presentLabelMark(n.label) });
  }

  // THE VERDICTS AT A STEP, from the same checks the canvas runs, under the
  // same switches, on the tree as it stands. Not while a placeholder is
  // revealed: the canvas suspends judgment on those and so does this.
  function presentVerdictsAt(step) {
    if (!presentState) return [];
    presentState.verdictCache = presentState.verdictCache || {};
    if (presentState.verdictCache[step]) return presentState.verdictCache[step];
    var table = presentTableAt(step);
    var out = [];
    // JUDGED AS IT STANDS, root or no root. Before the root is built the
    // table is a forest, and a condition whose domain is already complete
    // -- a governing category closed, a CP with both its positions filled
    // -- holds on it now, at the step that completed the domain. Where a
    // domain is not yet there the engine answers nothing: an anaphor with
    // no governing category, a nominal with no clause above it.
    var tableRoots = [];
    for (var tid in table) if (table.hasOwnProperty(tid)) { var tp = table[tid].parentId; if (tp === null || tp === undefined || !table[tp]) tableRoots.push(tid); }
    if (tableRoots.length) {
      out = withPresentTable(table, function () {
        var v = [];
        for (var pr = 0; pr < tableRoots.length; pr++) if (placeholderCount(tableRoots[pr]) > 0) return v;
        var anyBinding = bindingCheckEnabled || proTheoremCheckEnabled || improperCheckEnabled || dfcCheckEnabled || opCheckEnabled;
        if (anyBinding) v = v.concat(checkBindingConditions());
        if (improperCheckEnabled) v = v.concat(checkImproperMovement());
        if (caseCheckEnabled) v = v.concat(checkCaseFilter());
        if (dfcCheckEnabled) v = v.concat(checkDoublyFilledComp());
        if (opCheckEnabled) v = v.concat(checkNullOperators());
        if (crossoverCheckEnabled) v = v.concat(checkCrossover());
        var rep = [];
        if (islandCheckEnabled) rep = rep.concat(checkSubjacency()).concat(checkCED()).concat(checkOtherIslands()).concat(islandConfigurations());
        rep = rep.concat(checkECP()).concat(checkHMC()).concat(checkBeckEffects());
        for (var i = 0; i < rep.length; i++) {
          var av = rep[i];
          var wanted =
            (av.condition === 'subjacency' && subjacencyCheckEnabled) ||
            (av.condition === 'ced' && cedCheckEnabled) ||
            (av.condition === 'ecp' && ecpCheckEnabled) ||
            (av.condition === 'hmc' && hmcCheckEnabled) ||
            (av.condition === 'beck' && beckCheckEnabled) ||
            av.condition === 'island' || av.condition === 'otherIsland';
          if (!wanted && av.condition !== 'subjacency' && av.condition !== 'ced' && !av.island) continue;   // a silenced non-island principle says nothing
          av.silent = !wanted;
          v.push(av);
        }
        return v;
      });
    }
    presentState.verdictCache[step] = out;
    return out;
  }
  function presentVerdictKey(v) { return v.condition + '|' + v.nodeId + '|' + (v.reason || '') + '|' + (v.island || ''); }

  // The caption bar: the sentence, the string, and the verdicts new at this
  // step -- each with the tag the panel would show and the same sentence.
  // The nodes they stand on get a star in the presentation, cleared and
  // redrawn at every step so stepping back takes them away again.
  // THE LEVELS OF A GB DERIVATION, as step numbers. Under the GB framework the
  // steps are grouped (computePresentSteps): every base reveal, then every
  // overt hop, then every covert hop. So D-structure is complete at the step
  // before the first hop (or the last step, when nothing moves), S-structure
  // at the step before the first covert hop (or the last), and LF at the
  // last step when a covert hop exists.
  function presentLevelSteps() {
    // LF begins at the first step that exists only at LF: a covert hop or
    // the reveal of a node born at LF (an adjunction segment QR makes).
    var steps = presentState.steps, N = steps.length, firstHop = -1, firstCovert = -1;
    for (var i = 0; i < N; i++) {
      var st = steps[i];
      if ((st.covert || st.lf) && firstCovert < 0) firstCovert = i + 1;
      if (st.type !== 'movement') continue;
      if (firstHop < 0) firstHop = i + 1;
    }
    // With no overt hop, D-structure still ends where LF begins.
    var firstAfterD = (firstHop > 0 && firstCovert > 0) ? Math.min(firstHop, firstCovert) : Math.max(firstHop, firstCovert);
    return {
      d: firstAfterD > 0 ? firstAfterD - 1 : N,
      s: firstCovert > 0 ? firstCovert - 1 : N,
      lf: firstCovert > 0 ? N : 0
    };
  }
  // The stage a step belongs to under GB: D-structure while the base
  // structure is built, S-structure while Move alpha applies, LF from the
  // first step that exists only at LF. With nothing moving, the last step
  // is both D-structure and S-structure.
  function presentStageName(step, lv) {
    if (step <= lv.d) return (step === lv.d && lv.s === lv.d) ? t('present.level.d') + ' = ' + t('present.level.s') : t('present.level.d');
    if (step <= lv.s) return t('present.level.s');
    return t('present.level.lf');
  }
  // A condition on the movement operation itself, as against a condition on
  // a level of representation. Subjacency, the CED and the islands constrain
  // Move alpha; the HMC, improper movement and Beck effects are stated on the
  // hop. Binding, Case, the PRO theorem, the ECP, the filters and crossover
  // are conditions on S-structure or LF and are not triggered by any step.
  function isMovementCondition(v) {
    var c = v.condition;
    return c === 'subjacency' || c === 'ced' || c === 'island' || c === 'otherIsland' ||
           c === 'hmc' || c === 'improper' || c === 'beck';
  }
  // The verdicts the presentation SHOWS at a step. Under MP every verdict
  // standing on the tree as it stands. Under GB a condition on movement is
  // shown from its hop, while a condition on a level is shown only once that
  // level is complete -- the representation it is stated on does not exist
  // before then. Nothing when verdicts are switched off.
  function presentShownVerdictsAt(step) {
    if (!presentState || step < 1 || !presentVerdictsEnabled()) return [];
    var all = presentVerdictsAt(step);
    if (presentFramework() !== 'gb') return presentLastingVerdicts(all);
    var lv = presentLevelSteps(), out = [];
    for (var i = 0; i < all.length; i++) {
      if (isMovementCondition(all[i]) || step >= lv.s) out.push(all[i]);
    }
    return out;
  }
  // Under MP a verdict is shown from the step it first holds -- but only a
  // verdict that still holds when the derivation is complete. One that holds
  // on a half-built domain and is undone by a later step is not a verdict
  // on the sentence, and to say it arose would be to say something false.
  function presentLastingVerdicts(list) {
    var fin = presentVerdictsAt(presentState.steps.length), keys = {};
    for (var i = 0; i < fin.length; i++) keys[presentVerdictKey(fin[i])] = true;
    var out = [];
    for (var j = 0; j < list.length; j++) if (keys[presentVerdictKey(list[j])]) out.push(list[j]);
    return out;
  }
  // STARS ON THE PRESENTATION for every verdict shown at the current step,
  // kept by node across steps: one new to the step fades in, one whose
  // verdict no longer stands goes, the rest stay as they are. WHILE A HOP IS
  // ANIMATING nothing new is drawn -- the phrase has not arrived where its
  // star would stand -- and the animation calls back here when it lands.
  function presentRefreshStars() {
    if (!presentState) return;
    var stage = presentState.overlayEl.querySelector('.present-stage svg');
    if (!stage) return;
    var layer = stage.querySelector('#presentMarks');
    if (!layer) { layer = document.createElementNS('http://www.w3.org/2000/svg', 'g'); layer.setAttribute('id', 'presentMarks'); stage.appendChild(layer); }
    var now = presentShownVerdictsAt(presentState.currentStep);
    var landing = Object.keys(presentState.animatingGroups || {}).length > 0;
    var standing = {}, olds = layer.querySelectorAll('.present-star');
    for (var oi = 0; oi < olds.length; oi++) standing[olds[oi].getAttribute('data-node-id')] = olds[oi];
    var marked = {};
    for (var m = 0; m < now.length; m++) {
      var n = nodes[now[m].nodeId];
      if (!n || marked[n.id]) continue;
      marked[n.id] = true;
      var star = standing[String(n.id)];
      if (!star && landing) continue;               // drawn when the hop lands
      var at = presentStarPlace(stage, n);
      if (!star) {
        star = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        star.setAttribute('class', 'present-star');
        star.setAttribute('data-node-id', String(n.id));
        star.setAttribute('text-anchor', 'end');
        star.textContent = '*';
        star.style.opacity = '0';
        layer.appendChild(star);
        // A style flush, not a frame: the transition runs from the flushed
        // opacity of 0, and it runs even in a tab the browser is not painting.
        void star.getBoundingClientRect();
        star.style.opacity = '1';
      }
      star.setAttribute('x', at.x); star.setAttribute('y', at.y);
    }
    for (var key in standing) if (standing.hasOwnProperty(key) && !marked[key]) layer.removeChild(standing[key]);
  }
  // Where a star goes: just off the left edge of the label, at its top, as
  // the canvas puts it. Read from the label AS DRAWN -- its box and its
  // transform in the presentation -- since a phrase drawn at its base or a
  // tree in its base-state layout is not where the final coordinates say.
  // Falls back to the coordinates when the label is not drawn yet.
  function presentStarPlace(stage, n) {
    // The canvas has two rules: by the WORD when the node has one, hugging
    // its left edge at its top like a superscript; by the label otherwise.
    var host = presentState.overlayEl.querySelector('.present-node.visible[data-node-id="' + n.id + '"]') ||
               presentState.overlayEl.querySelector('.present-node[data-node-id="' + n.id + '"]');
    var byWord = hasMainWord(n);
    var el = host ? host.querySelector(byWord ? '.present-word' : '.present-label') : null;
    if (!el && host) { el = host.querySelector('.present-label'); byWord = false; }
    try {
      if (el) {
        // The box, carried into the stage's own coordinates: getCTM alone
        // would land in the viewport, scaled by the viewBox fit.
        var b = el.getBBox(), ctm = el.getScreenCTM(), back = stage.getScreenCTM();
        if (b && ctm && back && (b.width || b.height)) {
          var pt = stage.createSVGPoint();
          var m = back.inverse().multiply(ctm);
          if (byWord) {
            pt.x = b.x; pt.y = b.y;
            var w = pt.matrixTransform(m);
            return { x: w.x + 3, y: w.y + 5 };
          }
          pt.x = b.x; pt.y = parseFloat(el.getAttribute('y')) || (b.y + b.height);
          var p = pt.matrixTransform(m);
          return { x: p.x - 1, y: p.y - (LABEL_FONT_SIZE - 4) };
        }
      }
    } catch (e) {}
    return byWord ? { x: n.x - (n.wordWidth || 24) / 2 + 3, y: n.y + getMainWordTopOffset(n) + 5 } : { x: n.x - 12, y: n.y + 2 };
  }
  // A block of verdicts under a heading: the panel's division, the island
  // once, by kind and chain, with its description; then each rule broken,
  // with its own sentence and no island name repeated beside it. Two
  // columns, the tag and its sentence.
  function appendVerdictBlock(cap, heading, list) {
    if (!list.length) return;
    var block = document.createElement('div');
    block.className = 'pc-cap-verdicts';
    var head = document.createElement('div');
    head.className = 'pc-cap-verdicts-head';
    head.textContent = heading;
    block.appendChild(head);
    var islandsSeen = {}, islandRows = [], ruleRows = [];
    for (var k = 0; k < list.length; k++) {
      var v = list[k], pk = violationParts(v);
      if (v.island) {
        var ik = v.island + '|' + (v.group || '');
        if (!islandsSeen[ik]) { islandsSeen[ik] = true; islandRows.push({ tag: pk.island, island: true, text: panelSentence(t('movement.islandDesc.' + v.island)), plain: true }); }
      }
      if (pk.principle && !v.silent) ruleRows.push({ tag: pk.principle, marked: panelSentence(bindingViolationMarked(v)) });
    }
    // The phenomenon before the rules it breaks, as the panel orders them.
    var rows = islandRows.concat(ruleRows);
    for (var r = 0; r < rows.length; r++) {
      var tag = document.createElement('span');
      tag.className = 'pc-cap-tag' + (rows[r].island ? ' is-island' : '');
      tag.textContent = rows[r].tag;
      block.appendChild(tag);
      var text = document.createElement('span');
      text.className = 'pc-cap-text';
      if (rows[r].plain) text.textContent = rows[r].text; else appendMarkedText(text, rows[r].marked);
      block.appendChild(text);
    }
    cap.appendChild(block);
  }
  // THE CAPTION CONTENT FOR A STEP, rendered into an element: the sentence
  // (with the GB stage tab), the string, the verdict blocks, the legend rows.
  // Written into whatever element is given, so the same routine both fills
  // the card on screen and measures every step's card off screen when the
  // layout reserves room for the tallest. Returns the verdicts shown.
  function renderPresentCaptionInto(cap, step) {
    while (cap.firstChild) cap.removeChild(cap.firstChild);
    // The content goes into a body of its own, which carries the cap and
    // the scrolling; the card clips nothing, so the stage tab can stand on
    // its edge. The body is taken away again when there is nothing in it.
    var body = document.createElement('div');
    body.className = 'pc-cap-body';
    var table = step > 0 ? presentTableAt(step) : {};
    var gb = presentFramework() === 'gb', lv = gb ? presentLevelSteps() : null;
    var st = step > 0 ? presentState.steps[step - 1] : null;
    if (presentCaptionsEnabled()) {
      var line = document.createElement('div');
      line.className = 'pc-cap-step';
      // Under GB the card carries the stage the derivation is in, on its
      // corner, at every step: a level is a stretch of steps, not one.
      if (gb && step > 0) {
        var tab = document.createElement('span');
        tab.className = 'pc-cap-stage';
        tab.textContent = presentStageName(step, lv);
        cap.appendChild(tab);
      }
      appendCaptionText(line, presentStepCaption(step, table));
      body.appendChild(line);
    }
    if (presentStringEnabled() && step > 0) {
      var y = document.createElement('div');
      y.className = 'pc-cap-yield';
      y.textContent = t('present.cap.yield') + ' ' + presentStringAt(table);
      body.appendChild(y);
    }
    var now = presentShownVerdictsAt(step), before = step > 1 ? presentShownVerdictsAt(step - 1) : [];
    var seen = {};
    for (var b = 0; b < before.length; b++) seen[presentVerdictKey(before[b])] = true;
    var fresh = [];
    for (var i = 0; i < now.length; i++) if (!seen[presentVerdictKey(now[i])]) fresh.push(now[i]);
    if (!gb) {
      appendVerdictBlock(body, t('present.cap.newViolations'), fresh);
    } else {
      // A condition on movement is reported at the hop that broke it; a
      // condition on a level is reported at the level, and named for it.
      var byMove = [], atLevel = [];
      for (var f = 0; f < fresh.length; f++) {
        if (st && st.type === 'movement' && isMovementCondition(fresh[f])) byMove.push(fresh[f]); else atLevel.push(fresh[f]);
      }
      appendVerdictBlock(body, t('present.cap.byMove'), byMove);
      var levelName = (lv.lf && step >= lv.lf) ? t('present.level.lf') : t('present.level.s');
      appendVerdictBlock(body, t('present.cap.atLevel', { level: levelName }), atLevel);
    }
    // What the colours on the presentation mean, one row per colour present,
    // from the same sections the canvas legend is built of. Shown for as long
    // as a colour is on the tree, not only at the step it appeared.
    var secs = reportLegendSections(reportSetsFromVerdicts(now)), lrows = [];
    for (var si = 0; si < secs.length; si++) for (var ri = 0; ri < secs[si].rows.length; ri++) lrows.push(secs[si].rows[ri]);
    if (lrows.length) {
      var lg = document.createElement('div');
      lg.className = 'pc-cap-legend';
      for (var li = 0; li < lrows.length; li++) {
        var lr = document.createElement('span');
        lr.className = 'pc-cap-legend-row';
        var dot = document.createElement('span');
        dot.className = 'pc-cap-legend-dot';
        dot.style.background = lrows[li].color;
        lr.appendChild(dot);
        lr.appendChild(document.createTextNode(lrows[li].text));
        lg.appendChild(lr);
      }
      body.appendChild(lg);
    }
    if (body.childNodes.length) cap.appendChild(body);
    else while (cap.firstChild) cap.removeChild(cap.firstChild);   // no content, no tab: the card hides itself
    return now;
  }
  function updatePresentCaption() {
    if (!presentState) return;
    var cap = document.getElementById('presentCaption');
    if (!cap) return;
    var now = renderPresentCaptionInto(cap, presentState.currentStep);
    // THE COLOURS AT THIS STEP come from the verdicts shown at it, by the
    // same rule the canvas colours by; so a node is coloured when the verdict
    // that colours it is shown, not from the first step it is drawn.
    var sets = reportSetsFromVerdicts(now);
    presentRefreshStars();
    // The labels of the presentation take the colour of this step, or their
    // own ink back when the verdict that coloured them is not shown.
    var labels = presentState.overlayEl.querySelectorAll('.present-node[data-node-id] .present-label');
    for (var li2 = 0; li2 < labels.length; li2++) {
      var host = labels[li2].closest('.present-node');
      var ink = host ? reportInkFor(sets, host.getAttribute('data-node-id')) : null;
      labels[li2].setAttribute('fill', ink || labels[li2].getAttribute('data-ink') || '');
    }
  }
