  // ============================================================
  // Movement (Internal Merge) helpers
  // ============================================================
  // A movement group links a mover (the copy in its new high position) and one
  // or more traces (in original positions). All members share a `movementGroup`
  // string (the subscript index, e.g. "i", "j").
  //
  // Node fields:
  //   - movementGroup : string | undefined   — subscript index, identifies the group
  //   - isTrace       : boolean              — true for the trace (original position)
  //                                            false/undef for the mover (copy)
  //
  // The mover is the copy that appears HIGH in the tree (the new top, or its child).
  // The trace is the node that stayed in the original (lower) position.
  // Both share the same movementGroup index.

  // Returns true iff `ancestorId` is an ancestor of (or equal to) `descId`
  function isAncestor(ancestorId, descId) {
    var cur = descId;
    while (cur !== null && cur !== undefined) {
      if (cur === ancestorId) return true;
      var n = nodes[cur];
      if (!n) return false;
      cur = n.parentId;
    }
    return false;
  }

  // ============================================================
  // BINDING THEORY (GB, classic Conditions A / B / C)
  //
  // Foundations:
  //   - c-command: A c-commands B iff A≠B, neither dominates the other, and
  //     A's PARENT dominates B. (Standard for binary trees — a node c-commands
  //     its sibling and everything the sibling dominates.)
  //   - binding: A binds B iff A and B are coindexed (same refIndex) AND A
  //     c-commands B.
  //   - governing category (simplified, textbook): the smallest TP / finite
  //     clause containing the node. We detect it by walking up to the nearest
  //     node whose label marks a clause (TP / IP / S, incl. subscripted forms).
  //
  // Conditions (checked only for nodes the user has typed with a nominalType
  // AND given a refIndex):
  //   A (anaphor):      must be BOUND within its governing category.
  //   B (pronoun):      must be FREE within its governing category.
  //   C (R-expression): must be FREE everywhere (no coindexed c-commander).
  // ============================================================

  // A c-commands B?
  function cCommands(aId, bId) {
    if (aId === bId) return false;
    if (isAncestor(aId, bId)) return false;   // A dominates B
    if (isAncestor(bId, aId)) return false;   // B dominates A
    var a = nodes[aId];
    if (!a || a.parentId === null || a.parentId === undefined) return false;
    // A's parent must dominate B (i.e. B is under A's parent).
    return isAncestor(a.parentId, bId);
  }

  // All nodes the probe c-commands (its sister + the sister's whole subtree —
  // the accurate c-command domain). Returns an array of ids.
  function ccommandDomainOf(probeId) {
    var out = [];
    if (!nodes[probeId]) return out;
    var root = getRoot(probeId);
    if (!root) return out;
    (function walk(id) {
      if (id !== probeId && cCommands(probeId, id)) out.push(id);
      var n = nodes[id];
      if (n && n.children) for (var i = 0; i < n.children.length; i++) walk(n.children[i]);
    })(root.id);
    return out;
  }

  function mcommandDomainOf(probeId) {
    var out = [];
    if (!nodes[probeId] || !mcommandProbeEligible(probeId)) return out;
    var root = getRoot(probeId);
    if (!root) return out;
    (function walk(id) {
      if (id !== probeId && mCommands(probeId, id)) out.push(id);
      var n = nodes[id];
      if (n && n.children) for (var i = 0; i < n.children.length; i++) walk(n.children[i]);
    })(root.id);
    return out;
  }

  // A rounded-rect bounding box (canvas coords) around a node's visible content
  // (label + word block), used to paint c-command highlights.
  function nodeBoxFor(n) {
    var halfW = Math.max((n.nodeFootprint || 24) / 2, 12) + 3;
    var top = n.y - 3;
    var h;
    if (effLeaf(n) && hasWordContent(n)) {
      h = getLeafTotalHeight(n) + 6;
    } else {
      h = labelHeightOf(n) + 6;
    }
    return { x: n.x - halfW, y: top, w: halfW * 2, h: h };
  }

  // Render the c-command highlight layer: a soft tint behind every node the
  // probe c-commands, plus a distinct outline on the probe itself. Returns SVG
  // markup meant to sit UNDER the tree (drawn before node content).
  function renderCcommandLayer(probeId) {
    if (!probeId || !nodes[probeId]) return '';
    var domain = ccommandDomainOf(probeId);
    var markup = '';
    // Tint behind c-commanded nodes.
    for (var i = 0; i < domain.length; i++) {
      var bn = nodes[domain[i]];
      if (!bn) continue;
      var box = nodeBoxFor(bn);
      markup += '<rect x="' + box.x + '" y="' + box.y + '" width="' + box.w + '" height="' + box.h + '" ' +
                'rx="4" fill="rgba(46,134,193,0.13)" stroke="rgba(46,134,193,0.30)" stroke-width="0.75"/>';
    }
    // Distinct outline on the probe node itself.
    var pn = nodes[probeId];
    var pbox = nodeBoxFor(pn);
    markup += '<rect x="' + pbox.x + '" y="' + pbox.y + '" width="' + pbox.w + '" height="' + pbox.h + '" ' +
              'rx="4" fill="rgba(214,137,16,0.10)" stroke="#D68910" stroke-width="1.4" stroke-dasharray="3,2"/>';
    return markup;
  }

  // Render the binding-domain (governing category) shading: one soft rounded
  // rectangle covering the whole TP subtree that constitutes the domain. Sits
  // at the very bottom of the z-order (drawn before everything). A subtle top
  // label ("binding domain") is omitted to keep it clean; the shape alone
  // reads as "the clause the anaphor/pronoun must be bound/free within".
  function renderBindingDomainLayer(domainRootId) {
    // Style A frame is drawn by the persistent overlay (updateGcOverlay) so it
    // can fade in AND out; nothing is drawn inline in the main SVG.
    return '';
  }

  // Persistent binding-domain frame overlay with real fade in/out. Called each
  // render. Style A uses this overlay (so removal can animate); styles B/C are
  // still drawn inline in the main SVG. `domainRootId` is the domain to show,
  // or null to hide.
  var _gcOverlayCurrentKey = null;   // remembers which domain is shown
  function updateGcOverlay(domainRootId, mainW, mainH) {
    var svg = document.getElementById('gcOverlaySvg');
    if (!svg) return;
    // Keep the overlay the same size / coordinate system as the main SVG.
    if (mainW && mainH) {
      svg.setAttribute('width', mainW * viewZoom);
      svg.setAttribute('height', mainH * viewZoom);
      svg.setAttribute('viewBox', '0 0 ' + mainW + ' ' + mainH);
    }

    var wantShow = domainRootId !== null
      && domainRootId !== undefined && nodes[domainRootId];

    var frame = svg.querySelector('.gc-overlay-frame');

    if (!wantShow) {
      // Fade out (if a frame exists) then remove after the transition.
      if (frame) {
        frame.classList.remove('shown');
        _gcOverlayCurrentKey = null;
        var toRemove = frame;
        setTimeout(function() {
          if (toRemove && toRemove.parentNode && !toRemove.classList.contains('shown')) {
            toRemove.parentNode.removeChild(toRemove);
          }
        }, 340);
      }
      return;
    }

    // Compute the frame geometry.
    var b = computeBounds(domainRootId);
    if (!isFinite(b.minX) || !isFinite(b.maxX)) return;
    var padX = 14, padTop = 10, padBot = 12;
    var x = b.minX - padX, y = b.minY - padTop;
    var w = (b.maxX - b.minX) + padX * 2, h = (b.maxY - b.minY) + padTop + padBot;
    var tag = domainLabelText(domainRootId);
    var key = domainRootId + ':' + Math.round(x) + ',' + Math.round(y) + ',' + Math.round(w) + ',' + Math.round(h);

    // THE FILL CARRIES THE REGION, THE BORDER ONLY CLOSES IT. It used to be the
    // other way round — a 5% fill inside a half-opaque border — so the domain
    // was read off its outline. A filled plane is easier to follow across a
    // room, which is the whole of the reason here.
    //
    // ONE DOMAIN IS SHADED AT A TIME — gcActiveDomainRoot holds a single id —
    // so regions never overlap here. A filled plane is sometimes argued for on
    // the grounds that overlapping regions deepen where they meet and save the
    // reader working out which outline encloses which; that argument needs many
    // regions at once and does not apply until this program shades many too.
    //
    // Colour comes from the skin. The opacity does not need to: 0.11 lands the
    // filled region between 1.20 and 1.21 contrast against the canvas of every
    // skin, once the dark one is given a blue it can carry.
    var inner =
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="12" ' +
        'fill="' + screenDomainTint + '" fill-opacity="0.11" ' +
        'stroke="' + screenDomainTint + '" stroke-opacity="0.28" stroke-width="1"/>' +
      '<text x="' + (x + 8) + '" y="' + (y + 15) + '" font-family="Georgia, serif" ' +
        'font-size="11" fill="' + screenDomainTint + '" fill-opacity="0.85" ' +
        'font-style="italic">' + escapeXml(tag) + '</text>';

    if (!frame) {
      // Create fresh, fade in on next frame.
      frame = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      frame.setAttribute('class', 'gc-overlay-frame');
      frame.innerHTML = inner;
      svg.appendChild(frame);
      _gcOverlayCurrentKey = key;
      // Force reflow then add .shown so the opacity transition runs.
      void frame.getBoundingClientRect();
      requestAnimationFrame(function() { frame.classList.add('shown'); });
    } else {
      // Already present: update geometry only if it changed; keep it shown.
      if (key !== _gcOverlayCurrentKey) {
        frame.innerHTML = inner;
        _gcOverlayCurrentKey = key;
      }
      frame.classList.add('shown');
    }
  }


  function domainLabelText(id) {
    var n = nodes[id];
    if (!n) return '';
    var plain = String(n.label || '').replace(/<[^>]*>/g, '').replace(/[ᵢⱼₖ₀-₉]/g, '').replace(/[_'].*$/, '').trim();
    return plain || 'TP';
  }

  // Relation lines from the probe to each nominal binder (style C only). Soft
  // curved connectors, drawn above the domain wash but below node text.
  // Does the label mark a clause boundary (governing category = smallest such)?
  // Recognizes TP / IP / S and their subscripted / primed variants, ignoring
  // rich-text tags and trailing indices.
  function isClauseNode(node) {
    if (!node) return false;
    // Through effectiveLabelOf, so a coordination of DPs answers as a DP here
    // as well. Asking the same question in two places and getting two answers
    // is how a domain and a bounding node come to disagree about one node.
    var plain = effectiveLabelOf(node);
    if (!plain) return false;
    // Strip a trailing subscript/index so "TPᵢ" / "TP_i" still match.
    plain = plain.replace(/[ᵢⱼₖ₀-₉]/g, '').replace(/[_'].*$/, '').trim();
    // Which phrases count as a binding domain is user-editable (Theory
    // settings), so a framework treating some other phrase as the locality
    // domain can say so. Only the SIMPLE definition consults this; under the
    // GC definition the domain follows from governor + subject instead.
    var list = (specialLexicon && specialLexicon.bindingDomainLabels) || [];
    for (var i = 0; i < list.length; i++) {
      if (String(list[i]).toLowerCase() === plain.toLowerCase()) return true;
    }
    return false;
  }

  // ============================================================
  // Governing Category engine (textbook-accurate, GB).
  //
  //   GC(a) = the minimal domain containing a, the GOVERNOR of a,
  //           and a SUBJECT.
  //
  // Government: g governs a iff (i) g is an X° head, (ii) g m-commands a,
  // (iii) Minimality is respected (closest governor wins), and (iv) no CP
  // barrier intervenes (CP blocks outside government; a bare IP does not —
  // that is exactly what lets ECM verbs govern the embedded subject).
  //
  // Governor qualification = a CONTENTFUL head:
  //   - lexical heads V/N/A/P and D — qualify;
  //   - finite T/I (has AGR) — qualifies;
  //   - non-finite T/I (e.g. "to") — does NOT qualify (no AGR). Which words
  //     count as non-finite T is data, not code: see specialLexicon below,
  //     so other languages can be covered by adding their items;
  //   - an EMPTY C° — does NOT qualify (no content at all); a contentful C°
  //     (for/if/that) does.
  // ============================================================

  // --- Theory settings: a declarative REGISTRY of user-editable lists that
  // drive theory-sensitive judgements. Adding a new list means adding one
  // entry here (plus its i18n strings) — the dialog builds itself from this,
  // so no UI code has to change. Persisted in localStorage; stored values are
  // merged OVER the defaults, so new categories appear for existing users.
  //
  //   affects   — WHICH CHECKS IN THIS PROGRAM the setting feeds. Deliberately
  //               a fact about the software rather than a claim about the
  //               theory: bounding nodes serve only Subjacency in the framework
  //               with bounding nodes in it, but their successor notion, the
  //               barrier of Chomsky (1986), feeds proper government and the
  //               ECP as well. Saying what reads the list here stays true when
  //               more is built; saying what the notion is *for* would not.
  //               It also answers the question a user actually has when editing
  //               a list changes nothing on the canvas: which check to turn on.
  //   group     — which theory module it belongs to (left nav grouping)
  //   itemKind  — 'word'  : lexical items, normalised to lower case
  //               'label' : node labels, case preserved
  // Groups are ordered general → theory-specific. A setting belongs in
  // 'general' when more than one module consumes it: finiteness, for one,
  // drives Case (ECM), control (PRO) and raising, not just binding.
  var LEXICON_GROUPS = [
    { key: 'general', name: 'theory.group.general' },
    { key: 'binding', name: 'theory.group.binding' },
    { key: 'movement', name: 'theory.group.movement' }
  ];
  var LEXICON_CATEGORIES = [
    {
      key: 'nonfiniteT', group: 'general', itemKind: 'word',
      name: 'lexicon.nonfiniteT.name', desc: 'lexicon.nonfiniteT.desc', affects: 'lexicon.nonfiniteT.affects', ph: 'lexicon.nonfiniteT.ph',
      defaults: ['to']
    },
    {
      // THE COMPLEMENTIZERS THAT ASSIGN CASE. `for` gives Case to the subject
      // of the infinitival it takes; `that` gives nothing. These, with V, P
      // and finite T, are the Case assigners the Case Filter looks for.
      key: 'caseComplementisers', group: 'general', itemKind: 'word',
      name: 'lexicon.caseComplementisers.name', desc: 'lexicon.caseComplementisers.desc', affects: 'lexicon.caseComplementisers.affects', ph: 'lexicon.caseComplementisers.ph',
      defaults: ['for']
    },
    {
      key: 'complementisers', group: 'movement', itemKind: 'word',
      name: 'lexicon.complementisers.name', desc: 'lexicon.complementisers.desc', affects: 'lexicon.complementisers.affects',
      ph: 'lexicon.complementisers.ph',
      defaults: ['that', 'if', 'whether', 'for']
    },
    {
      // Which heads project an A-BAR position in their specifier. A-positions
      // are where an argument can be base-generated or found at LF; A-bar
      // positions are the rest, and a movement counts as A or A-bar by where
      // it LANDS. Spec-CP is the familiar case, but a fronted topic and a
      // focused constituent land in A-bar positions too, and how those are
      // drawn is not settled: a topic may be given its own TopP, adjoined to
      // TP, or placed in Spec-CP, and the handout's own trees leave it out.
      // That is exactly why this is data rather than code.
      //
      // Anything NOT on this list projects an A-position in its specifier,
      // which keeps Spec-TP and Spec-vP where they belong.
      key: 'abarHeads', group: 'movement', itemKind: 'label',
      name: 'lexicon.abarHeads.name', desc: 'lexicon.abarHeads.desc', affects: 'lexicon.abarHeads.affects', ph: 'lexicon.abarHeads.ph',
      defaults: ['C', 'Top', 'Foc']
    },
    {
      // WHICH LABELS NAME A COORDINATE STRUCTURE. Notation varies more here
      // than almost anywhere else — &P, ConjP, CoordP, and a bare & are all in
      // use — and none of them is more correct than the others, so the list is
      // editable rather than built in. Matched on the whole label.
      key: 'coordinationLabels', group: 'movement', itemKind: 'label',
      name: 'lexicon.coordinationLabels.name', desc: 'lexicon.coordinationLabels.desc',
      affects: 'lexicon.coordinationLabels.affects',
      ph: 'lexicon.coordinationLabels.ph',
      // MAXIMAL PROJECTIONS ONLY. The bare & was here too, which was harmless
      // while a coordination was drawn flat; once `and` is the HEAD of &P it
      // carries that label, and the walk that asks which conjunct a position
      // sits in would stop at the head and read the head as the coordination
      // itself. A head is not a phrase.
      defaults: ['&P', 'ConjP', 'CoordP']
    },
    {
      // THE BOUNDING NODES of Subjacency. Movement may not cross more than one
      // of these in a single step. Which nodes bound is a PARAMETER, not a
      // universal: English bounds on IP(TP) and NP(DP), Italian on NP(DP) and
      // CP (Rizzi 1982), which is why the wh-island effect is absent there.
      // Editing this list is how the parameter is set, so the contrast is
      // reproducible rather than hard-coded.
      //
      // Matching is on the WHOLE label, not the category letter: N-bar must not
      // count as a bounding node just because NP does. Both the NP and the DP
      // spellings are shipped so that trees drawn either way are covered.
      key: 'boundingNodes', group: 'movement', itemKind: 'label',
      name: 'lexicon.boundingNodes.name', desc: 'lexicon.boundingNodes.desc', affects: 'lexicon.boundingNodes.affects',
      ph: 'lexicon.boundingNodes.ph',
      defaults: ['TP', 'IP', 'NP', 'DP']
    },
    {
      key: 'bindingLabels', group: 'binding', itemKind: 'label',
      name: 'lexicon.bindingLabels.name', desc: 'lexicon.bindingLabels.desc', affects: 'lexicon.bindingLabels.affects', ph: 'lexicon.bindingLabels.ph',
      defaults: ['DP', 'NP', 'D', 'N', 'PRO', 'pro']
    },
    {
      key: 'bindingDomainLabels', group: 'binding', itemKind: 'label',
      name: 'lexicon.bindingDomainLabels.name', desc: 'lexicon.bindingDomainLabels.desc', affects: 'lexicon.bindingDomainLabels.affects',
      ph: 'lexicon.bindingDomainLabels.ph',
      defaults: ['TP', 'IP']
    }
  ];
