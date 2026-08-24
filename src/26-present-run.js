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
    var treeMaxY = 0;
    for (var nk in nodes) { var nn = nodes[nk]; if (!nn) continue; var bb = nn.y + getLeafTotalHeight(nn); if (bb > treeMaxY) treeMaxY = bb; }
    // Every hop, not only the resting ones: the LAST hop lands the phrase at a
    // position whose own subtree may still be displaying an element that has
    // not moved yet, so it needs the same clearance.
    var endOverride = presentDisplayedHeight(members[members.length - 1]);
    var markup = buildArrowMarkup(lower, higher, meta, group, false, 0, treeMaxY, isTopLink, undefined, true, endOverride);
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
        return;
      }
      var h = hopList[idx++];
      playHopAnimation(h.group, h.hop, next);
    }
    next();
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
      var tMaxY = 0;
      for (var nkA in nodes) { var nnA = nodes[nkA]; if (!nnA) continue; var bbA = nnA.y + getLeafTotalHeight(nnA); if (bbA > tMaxY) tMaxY = bbA; }
      var endOv = presentDisplayedHeight(members[members.length - 1]);
      var targetMarkup = buildArrowMarkup(src, dst, metaA, group, false, 0, tMaxY, isTopA, undefined, true, endOv);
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
  function presentRestart() {
    if (!presentState) return;
    stopAutoPlay();
    goToPresentStep(0);
    setTimeout(function() { goToPresentStep(1); }, 250);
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

