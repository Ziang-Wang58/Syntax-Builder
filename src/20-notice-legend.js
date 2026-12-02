  // Draw a red "*" next to each violating node (top-right, so it doesn't
  // collide with the index subscript at bottom-right). Each marker carries a
  // <title> so hovering shows the specific condition + explanation.
  function renderBindingMarkers(violations) {
    if (!violations || !violations.length) return '';
    // A silenced check contributes a name, not a mark on the tree.
    violations = violations.filter(function(v) { return !v.silent; });
    if (!violations.length) return '';
    // A node may have more than one violation (e.g. both A and C). Group by
    // node so we draw a single * with a combined tooltip.
    var byNode = {};
    for (var i = 0; i < violations.length; i++) {
      var v = violations[i];
      if (!byNode[v.nodeId]) byNode[v.nodeId] = [];
      byNode[v.nodeId].push(v);
    }
    var markup = '';
    for (var nid in byNode) {
      var n = nodes[nid];
      if (!n) continue;
      var vs = byNode[nid];
      // Tooltip: one line per condition.
      var tipLines = [];
      for (var k = 0; k < vs.length; k++) {
        tipLines.push(bindingViolationText(vs[k]));
      }
      var tip = tipLines.join('\n');
      // Position the * like a prefixed superscript hugging the upper-left of
      // the WORD itself (the *John convention). We use the word's actual text
      // width (n.wordWidth) — not the node's full footprint — so it sits right
      // next to the word rather than out at the node-box edge. When there's no
      // word, hug the label instead.
      var starX, starY;
      if (hasMainWord(n)) {
        var wHalf = (n.wordWidth || 24) / 2;
        starX = n.x - wHalf + 3;                       // hug the word's left edge closely
        starY = n.y + getMainWordTopOffset(n) + 5;     // near the word's top (superscript)
      } else {
        // MEASURED, NOT ESTIMATED, AND MEASURED ON WHAT IS ACTUALLY DRAWN.
        //
        // Three things had to go. The node footprint is max(label, word, 24)
        // and can carry a triangle's base, so it is far wider than a narrow
        // label. labelWidth is taken from node.label, which for a trace is the
        // ORIGINAL label — under the `t` style the canvas draws one italic t
        // and a subscript while the stored label may still read AdvP. And an
        // estimate plus a guessed allowance for the subscript is how this came
        // back a second time only nearly right.
        //
        // measureTextReal asks the canvas for the real glyph width and falls
        // back to the estimate where there is no canvas, which is the same
        // machinery the layout itself uses.
        var drawnLabel, drawnItalic = false;
        if (n.isTrace && currentTraceStyle === 't') { drawnLabel = 't'; drawnItalic = true; }
        else drawnLabel = richToPlain(n.label || '');
        var lw = measureTextReal(drawnLabel, LABEL_FONT_SIZE, drawnItalic, false);
        if (n.isTrace && n.movementGroup) {
          lw += measureTextReal(String(n.movementGroup), LABEL_FONT_SIZE * 0.7, false, false);
        }
        var lHalf = (lw || 24) / 2;
        starX = n.x - lHalf - 1;
        starY = n.y + 2;                               // just above the label top
      }
      markup +=
        '<g class="binding-violation-marker" data-node-id="' + n.id + '">' +
          '<title>' + escapeXml(tip) + '</title>' +
          '<text x="' + starX + '" y="' + starY + '" text-anchor="end" ' +
            'font-family="Georgia, Times New Roman, serif" font-size="' + (WORD_FONT_SIZE * 0.8) + '" ' +
            'font-weight="600" fill="#C0392B" style="pointer-events:auto;cursor:help;user-select:none;">*</text>' +
        '</g>';
    }
    return markup;
  }

  // THE REPORT COLOUR SETS AS ONE OBJECT. The canvas fills the globals once
  // per render; the presentation builds the same shape from the verdicts
  // standing at a step. Both are read by the same legend builder and the
  // same ink rule, so a colour means one thing wherever it is drawn.
  function canvasReportSets() {
    return {
      subjacencyCrossedIds: subjacencyCrossedIds,
      ecpBlockerIds: ecpBlockerIds,
      ecpBarrierIds: ecpBarrierIds,
      beckBlockerIds: beckBlockerIds,
      crossoverVariableIds: crossoverVariableIds,
      crossoverPronounIds: crossoverPronounIds,
      crossoverStrongSeen: crossoverStrongSeen
    };
  }
  // The sets a list of verdicts colours, by the same reading of each verdict
  // that render() applies to the canvas: the nodes a Subjacency step crossed,
  // the blocker of an ECP or Beck verdict (a barrier or an intervener), the
  // pronoun and the variable of a crossover.
  function reportSetsFromVerdicts(list) {
    var s = { subjacencyCrossedIds: {}, ecpBlockerIds: {}, ecpBarrierIds: {}, beckBlockerIds: {},
              crossoverVariableIds: {}, crossoverPronounIds: {}, crossoverStrongSeen: false };
    for (var i = 0; i < list.length; i++) {
      var v = list[i];
      if (v.condition === 'subjacency') {
        var ids = v.crossedIds || [];
        for (var c = 0; c < ids.length; c++) s.subjacencyCrossedIds[ids[c]] = true;
      } else if (v.condition === 'ecp') {
        if (v.blockerId !== null && v.blockerId !== undefined) {
          if (v.blockedBy === 'barrier') s.ecpBarrierIds[v.blockerId] = true; else s.ecpBlockerIds[v.blockerId] = true;
        }
      } else if (v.condition === 'beck') {
        if (v.blockerId !== null && v.blockerId !== undefined) s.beckBlockerIds[v.blockerId] = true;
      } else if (v.condition === 'crossover') {
        if (v.reason === 'crossover.violation.variableBound') { s.crossoverVariableIds[v.nodeId] = true; s.crossoverStrongSeen = true; }
        else { s.crossoverPronounIds[v.nodeId] = true; if (v.traceId != null) s.crossoverVariableIds[v.traceId] = true; }
      }
    }
    return s;
  }
  // The ink a report gives a node, in the order the canvas decides it: the
  // operator a covert hop crossed, then a blocker of antecedent-government,
  // then a crossed bounding node, then the crossover pair. Null when none.
  function reportInkFor(sets, id) {
    if (sets.beckBlockerIds[id]) return '#B8860B';
    if (sets.ecpBlockerIds[id] || sets.ecpBarrierIds[id]) return '#8E44AD';
    if (sets.subjacencyCrossedIds[id]) return '#C0392B';
    if (sets.crossoverPronounIds[id]) return '#E65100';
    if (sets.crossoverVariableIds[id]) return '#1565D8';
    return null;
  }
  // The legend sections a report gives: one per principle that coloured
  // something, each with its rows (a colour and what it marks) and its note
  // (the rule). Read from a sets object so the canvas and the presentation
  // share it.
  function reportLegendSections(sets) {
    var out = [];
    // Subjacency. The colour on the tree is the whole message; saying what it
    // means belongs in one place, not on every node that carries it.
    var crossedAny = false;
    for (var ck in sets.subjacencyCrossedIds) { crossedAny = true; break; }
    if (crossedAny) {
      out.push({
        title: t('legend.subjacency.title'),
        rows: [{ color: '#C0392B', text: t(localityFramework === 'barriers'
          ? 'legend.subjacency.crossed.barriers' : 'legend.subjacency.crossed') }],
        // THE LEGEND EXPLAINS WHAT RAN, not what the other framework would have
        // done. Under barriers the marked nodes are barriers and the rule counts
        // barriers, and this went on saying bounding node — a caption describing
        // a mechanism that is not the one in force.
        note: t(localityFramework === 'barriers'
          ? 'legend.subjacency.note.barriers' : 'legend.subjacency.note'),
        noteIsViolation: true
      });
    }

    var blockerAny = false, barrierAny = false;
    for (var bk in sets.ecpBlockerIds) { blockerAny = true; break; }
    for (var bx in sets.ecpBarrierIds) { barrierAny = true; break; }
    if (blockerAny || barrierAny) {
      // A ROW PER KIND ACTUALLY PRESENT. Relativized minimality still applies
      // under barriers, so a tree may have an intervener, a barrier, or both,
      // and one caption for the mode described whichever it was not.
      var ecpRows = [];
      if (blockerAny) ecpRows.push({ color: '#8E44AD', text: t('legend.ecp.blocker') });
      if (barrierAny) ecpRows.push({ color: '#8E44AD', text: t('legend.ecp.blocker.barriers') });
      // THE NOTE IS THE RULE, one line, the same shape as the Subjacency
      // section beside it. It used to narrate why each half of the disjunction
      // failed — one sentence per kind of blocker and one more for theta
      // government — which the notice at the top already does at length; a
      // legend that repeats it is twice the text for no more information. Both
      // kinds of blocker still get their own coloured row, so a barrier and an
      // intervener read the same way: what is coloured, and what rule it broke.
      out.push({
        title: t('legend.ecp.title'),
        rows: ecpRows,
        note: t('legend.ecp.note'),
        noteIsViolation: true
      });
    }

    // BECK EFFECTS. One row for the operator that was crossed, and the rule.
    var beckAny = false;
    for (var bk2 in sets.beckBlockerIds) { beckAny = true; break; }
    if (beckAny) {
      out.push({
        title: t('legend.beck.title'),
        rows: [{ color: '#B8860B', text: t('legend.beck.blocker') }],
        note: t('legend.beck.note'),
        noteIsViolation: true
      });
    }

    // CROSSOVER. Two rows, because the verdict is about a pair of positions and
    // the whole difficulty is which of them reaches the other. Strong or weak is
    // said in the note: strong fails both requirements, weak only the second, and
    // that is the difference the two handout examples exist to show.
    var crossVarAny = false, crossPronAny = false;
    for (var xk in sets.crossoverVariableIds) { crossVarAny = true; break; }
    for (var xp in sets.crossoverPronounIds) { crossPronAny = true; break; }
    var crossStrong = sets.crossoverStrongSeen;
    if (crossVarAny || crossPronAny) {
      var crossRows = [];
      if (crossVarAny) crossRows.push({ color: '#1565D8', text: t('legend.crossover.variable') });
      if (crossPronAny) crossRows.push({ color: '#E65100', text: t('legend.crossover.pronoun') });
      out.push({
        title: t('legend.crossover.title'),
        rows: crossRows,
        // Strong is weak plus one: the variable is A-bound as well. So the note
        // is chosen by whether the variable itself was reported, not by counting.
        note: crossStrong
          ? [t('legend.crossover.strong'),
             t('legend.crossover.strong.1'),
             t('legend.crossover.strong.2')]
          : [t('legend.crossover.weak'), t('legend.crossover.weak.1')],
        notesNumbered: true,
        noteIsViolation: true
      });
    }
    return out;
  }

  // Legend for the GC ingredients, bottom-left of the canvas. The roles are
  // conveyed by node colour on the tree; this says what the colours mean.
  // Shown only in GC mode with an active probe — the simple minimal-clause
  // definition has neither a governor nor a subject to point at.
  function updateTreeLegend() {
    var existing = document.querySelector('.tree-legend');
    // Probing PRO asks a different question — is this position governed? — so
    // it is shown even where there is no domain to display, which for a
    // well-formed PRO is precisely the normal case, and in the simple mode,
    // where the answer is that the question cannot be put.
    var probeIsPro = (gcActiveProbeNode !== null) && isProProbe(gcActiveProbeNode);
    var show = probeIsPro
      ? (gcActiveProbeNode !== null)
      : ((bindingDomainMode === 'gc') && gcActiveProbeNode !== null && gcActiveDomainRoot !== null);
    var sections = [];

    var rows = [];
    var note = '', noteIsViolation = false, title;
    if (show) {
    if (probeIsPro) {
      title = t('gc.legend.title.pro');
      if (bindingDomainMode !== 'gc') {
        note = t('gc.legend.pro.notStatable');
      } else {
        rows.push({ color: '#E65100', text: t('gc.legend.alpha.pro') });
        if (gcGovernorId !== null && nodes[gcGovernorId]) {
          rows.push({ color: '#D90B91', text: t('gc.legend.governor') });
          note = t('gc.legend.pro.governed', { gov: governorDisplayName(nodes[gcGovernorId]) });
          noteIsViolation = true;
        } else {
          note = t('gc.legend.pro.ungoverned');
        }
      }
    } else {
      title = t('gc.legend.title');
      var alphaIsSubject = (gcSubjectId !== null && gcSubjectId === gcActiveProbeNode);
      rows.push({ color: '#E65100', text: alphaIsSubject ? t('gc.legend.alphaSubject') : t('gc.legend.alpha') });
      if (gcGovernorId !== null && nodes[gcGovernorId]) {
        rows.push({ color: '#D90B91', text: t('gc.legend.governor') });
      }
      if (!alphaIsSubject && gcSubjectId !== null && nodes[gcSubjectId]) {
        rows.push({ color: '#008000', text: t('gc.legend.subject') });
      }
      }
      sections.push({ title: title, rows: rows, note: note, noteIsViolation: noteIsViolation });
    }

    sections = sections.concat(reportLegendSections(canvasReportSets()));
    if (!sections.length) { if (existing) existing.remove(); return; }

    var html = '';
    for (var si = 0; si < sections.length; si++) {
      var sec = sections[si];
      html += '<div class="tree-legend-section">';
      html += '<div class="tree-legend-title">' + escapeXml(sec.title) + '</div>';
      for (var i = 0; i < sec.rows.length; i++) {
        html += '<div class="tree-legend-row">' +
                  '<span class="tree-legend-dot" style="background:' + sec.rows[i].color + ';"></span>' +
                  '<span>' + escapeXml(sec.rows[i].text) + '</span>' +
                '</div>';
      }
      // A NOTE MAY BE SEVERAL. Where a verdict rests on more than one
      // requirement, running them together as a paragraph flattens the very
      // thing the reader is counting — strong crossover IS two failures, and
      // saying so in prose while printing one block undoes the distinction the
      // section exists to draw. Each gets its own line, numbered, so the count
      // is visible before the sentences are read.
      var notes = sec.note ? (Array.isArray(sec.note) ? sec.note : [sec.note]) : [];
      if (notes.length) {
        html += '<div class="tree-legend-note' + (sec.noteIsViolation ? ' is-violation' : '') + '">';
        for (var ni = 0; ni < notes.length; ni++) {
          var cls = (ni ? 'tree-legend-note-line' : '') +
                    (sec.notesNumbered ? ' tree-legend-note-numbered' : '');
          html += (cls ? '<div class="' + cls.trim() + '">' : '<div>') +
                    escapeXml(notes[ni]) + '</div>';
        }
        html += '</div>';
      }
      html += '</div>';
    }
    if (existing) { existing.innerHTML = html; return; }
    var box = document.createElement('div');
    box.className = 'tree-legend';
    box.innerHTML = html;
    mountOverlay(box, 'bottom-left');
  }

  // Build the human-readable text for one violation (used in tooltip + notice).
  // The name of the locality domain under the current mode, so user-facing
  // messages always match the definition actually being applied.
  function domainTermName() {
    return t(bindingDomainMode === 'simple' ? 'term.domain.simple' : 'term.domain.gc');
  }

  // ONE BUILDER, TWO READINGS. The tooltip on the star wants plain text; the
  // panel wants the variables -- the reader's own words for the nodes --
  // set apart from the sentence. Both come from one substitution, so they
  // cannot drift: `wrap` marks each value, and the plain reading marks
  // nothing. Private-use code points bracket a value in the marked form,
  // which no label or word contains.
  var VAR_OPEN = '\uE000', VAR_CLOSE = '\uE001';
  function bindingViolationText(v) { return violationTextWith(v, function (s) { return s; }); }
  function bindingViolationMarked(v) {
    return violationTextWith(v, function (s) { return s ? VAR_OPEN + s + VAR_CLOSE : s; });
  }
  // THE ROW NAMES THE RULE; THE SENTENCE NEED NOT. Every sentence opens with
  // its term and a colon -- Case Filter: ..., wh-island: ... -- which the
  // tooltip on the star needs, having no row above it, and the panel does
  // not, the tag and the island chip sitting right there. The term is cut
  // for the panel only: a short first segment closed by a colon of either
  // width, never one holding a variable.
  function panelSentence(marked) {
    var whole = String(marked || '');
    var rest = whole.replace(/^[^:\uFF1A\uE000\uE001]{1,40}[:\uFF1A]\s*/, '');
    // What is left once the name is cut off is a sentence of its own, and it
    // was written as the second half of one ("wh-island: an embedded
    // question."), so in English and Spanish it began in lower case. A
    // marked variable or a CJK character has no case and passes unchanged.
    if (rest !== whole) rest = rest.charAt(0).toUpperCase() + rest.slice(1);
    return rest;
  }
  // Append a marked string to an element as text nodes and variable spans.
  function appendMarkedText(el, marked) {
    var re = new RegExp(VAR_OPEN + '([^' + VAR_CLOSE + ']*)' + VAR_CLOSE, 'g'), last = 0, m;
    while ((m = re.exec(marked)) !== null) {
      if (m.index > last) el.appendChild(document.createTextNode(marked.slice(last, m.index)));
      var span = document.createElement('span');
      span.className = 'binding-notice-var';
      span.textContent = m[1];
      el.appendChild(span);
      last = m.index + m[0].length;
    }
    if (last < marked.length) el.appendChild(document.createTextNode(marked.slice(last)));
  }
  function violationTextWith(v, wrap) {
    var n = nodes[v.nodeId];
    var w = '';
    if (n) {
      w = richToPlain(n.word || '') || richToPlain(n.label || '') || '?';
    }
    var gov = '';
    if (v.governorId !== undefined && v.governorId !== null && nodes[v.governorId]) {
      gov = governorDisplayName(nodes[v.governorId]);
    }
    var blk = '';
    if (v.blockerId !== undefined && v.blockerId !== null && nodes[v.blockerId]) {
      var bn = nodes[v.blockerId];
      blk = richToPlain(bn.word || '') || richToPlain(bn.label || '');
    }
    // A row without a reason is a producer that forgot one; the gate below
    // catches that at test time, and this keeps a reader from losing the
    // whole tree to it at run time. The tag says less and is still true.
    if (!v.reason) return violationTagText(v);
    return t(v.reason, {
      word: wrap(w), domain: domainTermName(), gov: wrap(gov),
      n: v.crossedCount === undefined ? '' : v.crossedCount,
      nodes: v.crossedLabels === undefined ? '' : wrap(String(v.crossedLabels)),
      blocker: wrap(blk)
    });
  }

  // Short tag shown after the word in the summary notice. Conditions are named
  // by their letter; the PRO Theorem is not a lettered condition and is named.
  function violationTagText(v) {
    if (v.condition === 'PRO') return t('binding.tag.pro');
    if (v.condition === 'improper') return t('movement.tag.improper');
    if (v.condition === 'dfc') return t('movement.tag.dfc');
    if (v.condition === 'case') return t('binding.tag.caseFilter');
    if (v.condition === 'op') return t('movement.tag.op');
    // Without this the notice fell through to the bare condition field and
    // printed `hmc` in lower case. A constraint is named by its initials, and
    // the field name is an internal identifier, not a label.
    if (v.condition === 'hmc') return t('movement.tag.hmc');
    if (v.condition === 'beck') return t('movement.tag.beck');
    if (v.condition === 'ced') {
      // The name is appended only where Subjacency has not already given one.
      // The two constraints are about one island, and a reader seeing it twice
      // in one line would take it for two.
      // Subjacency runs whether or not it is being listed, so the question is
      // simply whether it found a name — not whether its switch is on.
      var namedBySubjacency = false;
      var sv = checkSubjacency();
      for (var q = 0; q < sv.length; q++) if (sv[q].island) { namedBySubjacency = true; break; }
      return (!namedBySubjacency && v.island)
        ? t('movement.tag.ced') + t('movement.island.sep') + t('movement.island.' + v.island)
        : t('movement.tag.ced');
    }
    if (v.condition === 'ecp') return t('movement.tag.ecp');
    if (v.condition === 'otherIsland') return t('movement.island.' + v.island);
    if (v.condition === 'island') return t('movement.island.' + v.island);
    if (v.condition === 'subjacency') {
      // The kind is appended only when the tree settled it; see islandKindOf.
      return v.island
        ? t('movement.tag.subjacency') + t('movement.island.sep') + t('movement.island.' + v.island)
        : t('movement.tag.subjacency');
    }
    // THE BINDING CONDITIONS FELL THROUGH TO THE CONDITION FIELD, which holds a
    // single letter, so the notice said `(A)` and left the reader to remember
    // what A is. The field is an internal identifier; PRO Theorem beside it has
    // had a proper label all along.
    if (v.condition === 'A' || v.condition === 'B' || v.condition === 'C') {
      return t('binding.tag.condition' + v.condition);
    }
    // ONE CROSSOVER IS ONE PROBLEM, so both entries carry the same tag and the
    // notice merges them into a single row naming both positions — the same
    // reading it already gives Subjacency and the CED when they find one island
    // by two routes. What the tag has to say is WHICH crossover, because strong
    // and weak are the whole distinction; how many requirements failed is the
    // legend, which has the room to say it.
    //
    // It had been falling through to the line below and printing the internal
    // field name, lower case and untranslated.
    if (v.condition === 'crossover') {
      return t(v.kind === 'strong' ? 'crossover.strong' : 'crossover.weak');
    }
    return v.condition;
  }

  // ISLAND AND PRINCIPLE, SEPARATELY. violationTagText joins them into one
  // phrase — `Subjacency: adjunct island` — which is right for a single line
  // and wrong for a row, where each belongs in its own column. Splitting them
  // here rather than taking the joined phrase apart afterwards keeps one
  // source for each: the island comes off the violation, the principle is the
  // constraint that named it.
  //
  // The configurational constraints have no principle to state; their name IS
  // the island, so the principle column is empty rather than repeating it.
  function violationParts(v) {
    var island = v.island ? t('movement.island.' + v.island) : '';
    var principle = '';
    if (v.condition === 'subjacency') principle = t('movement.tag.subjacency');
    else if (v.condition === 'ced') principle = t('movement.tag.ced');
    else if (v.condition === 'ecp') principle = t('movement.tag.ecp');
    else if (v.condition === 'otherIsland') principle = '';
    else if (v.condition === 'island') principle = '';
    else { principle = violationTagText(v); island = ''; }
    return { island: island, principle: principle };
  }

  // ---- Canvas overlays -------------------------------------------------
  // These float ABOVE the canvas and must not move when it scrolls or zooms.
  // They used to be appended to #canvasArea, which is the scroll container —
  // absolutely positioned children of a scroller travel with its content, so
  // the notice drifted off-screen as soon as the tree was panned. They are
  // mounted on #canvasWrap instead, which never scrolls, and positioned to
  // line up with the canvas area (whose left edge moves when the holding-area
  // pane is resized).
  function mountOverlay(el, place) {
    var wrap = document.getElementById('canvasWrap');
    var area = document.getElementById('canvasArea');
    if (!wrap || !area) return;
    if (el.parentNode !== wrap) wrap.appendChild(el);
    el._overlayPlace = place;
    layoutOverlay(el);
  }
  // WHERE THE READER PUT IT. The notice floated at the top center of the canvas,
  // which is where the root of a tree is: it covered the very node a reader had
  // to click to keep building. Clicks passed through it — it takes no pointer
  // events — but a node you cannot SEE is a node you cannot aim at.
  //
  // Every fixed corner is somebody's tree. Rather than choose one, the notice is
  // draggable and remembers where it was left. Offsets are stored relative to
  // the canvas area, not the page, so a resized window does not strand it, and
  // they are clamped on every layout so it can never be dragged out of reach.
  var NOTICE_POS_KEY = 'merge.syntaxtree.noticePos.v1';
  // ONE DIAL FOR THE WHOLE PANEL. The subscript on a trace is a Unicode
  // subscript character — small by construction, and at the old base size small
  // enough that a reader could not tell one index from another, which is the
  // one thing the notice is there to let them do. Every size inside is in em,
  // so this number moves all of them together.
  var NOTICE_SIZE_KEY = 'merge.syntaxtree.noticeSize.v1';
  var NOTICE_SIZE_MIN = 10, NOTICE_SIZE_MAX = 22, NOTICE_SIZE_DEFAULT = 13;
  var noticeSize = NOTICE_SIZE_DEFAULT;
  function loadNoticeSize() {
    try {
      var v = parseFloat(localStorage.getItem(NOTICE_SIZE_KEY));
      if (v >= NOTICE_SIZE_MIN && v <= NOTICE_SIZE_MAX) noticeSize = v;
    } catch (e) {}
    applyNoticeSize();
  }
  function applyNoticeSize() {
    document.documentElement.style.setProperty('--fs-notice', noticeSize + 'px');
  }
  function setNoticeSize(v) {
    noticeSize = Math.min(Math.max(v, NOTICE_SIZE_MIN), NOTICE_SIZE_MAX);
    applyNoticeSize();
    try { localStorage.setItem(NOTICE_SIZE_KEY, String(noticeSize)); } catch (e) {}
    // The panel changed size, so a position stored against its old size may now
    // put an edge off the canvas.
    var el = document.querySelector('.binding-notice');
    if (el) layoutOverlay(el);
  }
  loadNoticeSize();
  var noticePos = null;                    // {dx, dy} from the canvas top-left
  function loadNoticePos() {
    try {
      var v = JSON.parse(localStorage.getItem(NOTICE_POS_KEY));
      if (v && typeof v.dx === 'number' && typeof v.dy === 'number') noticePos = v;
    } catch (e) {}
  }
  function saveNoticePos() {
    try {
      if (noticePos) localStorage.setItem(NOTICE_POS_KEY, JSON.stringify(noticePos));
      else localStorage.removeItem(NOTICE_POS_KEY);
    } catch (e) {}
  }
  loadNoticePos();

  function layoutOverlay(el) {
    var area = document.getElementById('canvasArea');
    if (!area || !el) return;
    var left = area.offsetLeft;
    // A NOTICE THE READER HAS MOVED STAYS MOVED. Clamped to the canvas on every
    // layout, so a window narrowed after the drag brings it back into view
    // rather than leaving it somewhere off the edge with no way to reach it.
    if (el.classList.contains('binding-notice') && noticePos) {
      var w = el.offsetWidth || 0, h = el.offsetHeight || 0;
      var maxX = Math.max(0, area.clientWidth - w);
      var maxY = Math.max(0, area.clientHeight - h);
      el.style.left = (left + Math.min(Math.max(noticePos.dx, 0), maxX)) + 'px';
      el.style.top = Math.min(Math.max(noticePos.dy, 0), maxY) + 'px';
      el.style.transform = '';
      return;
    }
    if (el._overlayPlace === 'bottom-left') {
      el.style.left = (left + 14) + 'px';
      el.style.transform = '';
    } else {                                  // top-center
      el.style.left = (left + area.clientWidth / 2) + 'px';
      el.style.transform = 'translateX(-50%)';
    }
  }
  function layoutAllOverlays() {
    var wrap = document.getElementById('canvasWrap');
    if (!wrap) return;
    var els = wrap.querySelectorAll('.app-notice, .binding-notice, .tree-legend');
    for (var i = 0; i < els.length; i++) layoutOverlay(els[i]);
  }

  // Non-blocking replacement for alert(). Blocking dialogs interrupt the
  // drawing flow and look nothing like the rest of the UI; a message the user
  // only needs to READ does not deserve a modal.
  var _noticeTimer = null;
  function showNotice(msg, ms) {
    if (!msg) return;
    // LOOKED FOR WHERE IT IS MOUNTED. mountOverlay appends to canvasWrap, and
    // this searched canvasArea — which is a child of canvasWrap, so the search
    // never found the notice that was already there. Every call built another
    // one, and since there is a single shared timer, each new call cancelled
    // the removal of the previous element: notices piled up and stayed for
    // good. Asking mountOverlay for the host keeps the two from parting again.
    var host = document.getElementById('canvasWrap') || document.body;
    var el = host.querySelector('.app-notice');
    if (!el) {
      el = document.createElement('div');
      el.className = 'app-notice';
      mountOverlay(el, 'top-center');
    }
    el.textContent = msg;
    void el.offsetWidth;               // restart the transition
    el.classList.add('shown');
    if (_noticeTimer) clearTimeout(_noticeTimer);
    _noticeTimer = setTimeout(function() {
      el.classList.remove('shown');
      setTimeout(function() { if (el.parentNode && !el.classList.contains('shown')) el.parentNode.removeChild(el); }, 250);
    }, ms || 2600);
  }

  // DRAGGED BY ITS HEADING, AND ONLY BY ITS HEADING. The body of the notice
  // takes no pointer events, so a click anywhere over the rows still reaches the
  // tree underneath exactly as it did before — the one thing this must not
  // change is that a notice sitting over a node stops being transparent to
  // clicks. The heading is the handle, which is where a floating panel is
  // normally grabbed anyway.
  //
  // Double-click puts it back. A panel that can be moved needs a way home, or a
  // reader who drags it somewhere useless has to find the storage key.
  function makeNoticeDraggable(notice) {
    // WIRED TO THE PANEL, NOT TO THE HEADING. The heading was the handle at
    // first, on the reasoning that the rows should stay transparent to clicks so
    // a node beneath them is still reachable. On a panel this small that leaves
    // half of it unresponsive to the drag a reader tries first, and the reason
    // for the click-through has gone: the panel is movable now, so a reader who
    // finds it over a node moves it instead of clicking past it.
    //
    // On the panel rather than the heading also means the wiring survives a
    // re-render, since the heading is rebuilt each time and the panel is not.
    if (notice._dragWired) { notice.title = t('binding.notice.drag'); return; }
    notice._dragWired = true;
    notice.title = t('binding.notice.drag');

    notice.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      var area = document.getElementById('canvasArea');
      if (!area) return;
      e.preventDefault();
      var startX = e.clientX, startY = e.clientY;
      var rect = notice.getBoundingClientRect();
      var areaRect = area.getBoundingClientRect();
      var baseX = rect.left - areaRect.left, baseY = rect.top - areaRect.top;
      notice.classList.add('is-dragging');

      function move(ev) {
        noticePos = { dx: baseX + (ev.clientX - startX), dy: baseY + (ev.clientY - startY) };
        layoutOverlay(notice);
      }
      function up() {
        document.removeEventListener('mousemove', move);
        document.removeEventListener('mouseup', up);
        notice.classList.remove('is-dragging');
        // Written from the clamped result, not from the pointer: dropping it
        // past the edge would otherwise store a position off the canvas that
        // every later layout has to correct.
        var a2 = document.getElementById('canvasArea');
        if (a2) {
          var r2 = notice.getBoundingClientRect(), ar2 = a2.getBoundingClientRect();
          noticePos = { dx: r2.left - ar2.left, dy: r2.top - ar2.top };
        }
        saveNoticePos();
      }
      document.addEventListener('mousemove', move);
      document.addEventListener('mouseup', up);
    });

    notice.addEventListener('dblclick', function () {
      noticePos = null;
      saveNoticePos();
      notice.style.top = '';
      layoutOverlay(notice);
    });
  }

  // Show / update / clear the top notice summarizing binding violations.
  // `idle` is the third state: no violations because nothing was looked for.
  function updateBindingNotice(violations, pending, idle) {
    var existing = document.querySelector('.binding-notice');
    if (pending) {
      var pmsg = t('binding.notice.pending', { n: pending });
      var pnotice = existing;
      if (!pnotice) {
        pnotice = document.createElement('div');
        pnotice.className = 'binding-notice';
        mountOverlay(pnotice, 'top-center');
      }
      renderNoticeBody(pnotice, pmsg, [], false);
      makeNoticeDraggable(pnotice);
      return;
    }
    if (idle) {
      if (idleNoticeDismissed) { if (existing) existing.remove(); return; }
      // One line. It named the two menus at first, by their on-screen names;
      // the author cut that as too much to read for a status.
      var imsg = t('binding.notice.none');
      var inotice = existing;
      if (!inotice) {
        inotice = document.createElement('div');
        inotice.className = 'binding-notice';
        mountOverlay(inotice, 'top-center');
      }
      renderNoticeBody(inotice, imsg, [], false);
      // NOT A FAULT, so not in the error colours. renderNoticeBody resets the
      // class list, so the quiet variant is added after it and is dropped by
      // the next real report without anyone having to remember to.
      inotice.classList.add('notice-quiet');
      // A way out for a reader who wants no checks -- a tree drawn for a
      // handout, say. The panel is a drag handle, so the button keeps its
      // mousedown to itself or every close would start a drag.
      var dismiss = document.createElement('span');
      dismiss.className = 'binding-notice-dismiss';
      dismiss.textContent = '\u00d7';
      dismiss.title = t('binding.notice.dismiss');
      dismiss.addEventListener('mousedown', function (e) { e.stopPropagation(); });
      dismiss.addEventListener('click', function (e) {
        e.stopPropagation();
        idleNoticeDismissed = true;
        updateBindingNotice([], 0, true);
      });
      inotice.querySelector('.binding-notice-head').appendChild(dismiss);
      makeNoticeDraggable(inotice);
      return;
    }
    if (!violations || !violations.length) {
      if (existing) existing.remove();
      return;
    }
    // WHAT TO CALL THE NODE A VIOLATION IS REPORTED ON.
    //
    // A trace has no word, so falling back to its label named it `AdvP`, which
    // tells a reader nothing — a tree may hold several. It is also inconsistent
    // with the violation beside it: Subjacency reports on the landing site and
    // says `why`, the ECP reports on the trace and said `AdvP`, though the two
    // are about one and the same movement. A trace is named after its chain.
    function violationSubjectName(n) {
      if (!n) return '?';
      var own = richToPlain(n.word || '');
      if (own) return own;
      // Called what the canvas calls it: `t` with the chain's index as a
      // subscript. Naming it after the moved word instead read fine but did not
      // match anything on screen, and the point of the notice is to send the
      // reader to a node. A subscript with no mapping falls back to `t_j` so
      // nothing comes out blank.
      if (n.isTrace && n.movementGroup) {
        var g = String(n.movementGroup), sub = '';
        for (var c = 0; c < g.length; c++) {
          sub += SUBSCRIPT_MAP[g[c]] || '';
        }
        return sub.length === g.length ? 't' + sub : 't_' + g;
      }
      return richToPlain(n.label || '') || '?';
    }

    // ONE ROW PER PROBLEM: which node, which island, which principle. Every
    // violation carries all three, and every earlier shape of this notice lost
    // one of them — gathered into a heading, joined into a phrase, or dropped
    // so a row would not repeat the heading. In columns each is read where it
    // is looked for, and the pairing between node and principle, which the
    // program has always known, is on screen.
    //
    // A SILENCED VIOLATION STILL NAMES ITS ISLAND. The master switch asks
    // whether islands are checked; the three under it ask which principle to
    // blame. A reader who has turned a principle off has answered the second
    // question, not the first, and still wants to be shown the island. This is
    // the behavior the notice had before the rows existed, and losing it was
    // the whole cost of a build that filtered silenced violations at the door.
    //
    // A ROW MUST SAY SOMETHING, THOUGH. A silenced violation with no island
    // name to give — a bare Subjacency report, say — has neither a reason nor a
    // phenomenon left to state, and a row holding a node and two empty columns
    // is the unexplained line that made the previous shape unreadable. It
    // contributes nothing rather than an empty row, and so is not counted
    // either: the number and the list stay in step because the number IS the
    // list.
    // AN ISLAND IS A PHENOMENON; A VIOLATION IS THE BREACH OF A RULE. The
    // same extraction out of one island is named by Subjacency at the landing
    // site, by the CED at the trace, by the configuration walk on its own,
    // and each row carried the island's description again -- one island,
    // three tellings. The island is now listed once, in a block of its own,
    // with its description; the rows below it are the rules broken, each
    // with its own sentence and the island's name for context, and the count
    // is theirs. Under a framework that breaks no rule on an island the block
    // stands alone, which is exactly what that framework says.
    //
    var rows = [], islands = [];
    for (var k = 0; k < violations.length; k++) {
      var vk = violations[k];
      var pk = violationParts(vk);
      // The three Ross constraints -- coordinate structure, left branch,
      // freezing -- are islands stated as generalizations, phenomena and not
      // rules, and violationParts already gives them an island and no
      // principle: they go to the islands block like the rest.
      var tagk = vk.silent ? '' : pk.principle;
      var islandName = pk.island;
      if (!islandName && !tagk) continue;
      var name = violationSubjectName(nodes[vk.nodeId]);
      if (islandName) {
        mergeIsland(islands, { island: islandName, kind: vk.island, group: vk.group, node: name, nodeId: vk.nodeId,
                               texts: [t('movement.islandDesc.' + vk.island)] });
      }
      // A configuration alone, or a silenced principle, is the island and
      // nothing more: it has been listed, and breaks no rule the reader asked
      // to see.
      if (!tagk) continue;
      mergeRow(rows, {
        node: name,
        nodeId: vk.nodeId,
        island: islandName,
        tag: tagk,
        texts: [bindingViolationMarked(vk)]
      });
    }
    if (!rows.length && !islands.length) { if (existing) existing.remove(); return; }

    // THE HEAD IS THE VIOLATIONS BLOCK'S OWN LABEL: the mark and the count,
    // and nothing when no rule is broken -- the islands block then stands
    // alone under its label, which says all there is to say.
    var headText = rows.length ? t('binding.notice.count', { n: rows.length }) : '';

    var notice = existing;
    if (!notice) {
      notice = document.createElement('div');
      notice.className = 'binding-notice';
      mountOverlay(notice, 'top-center');
    }
    renderNoticeBody(notice, headText, rows, rows.length > 0, islands);
    makeNoticeDraggable(notice);
  }

  // A ROW IS A PROBLEM, AND THE NODE IS ONLY WHERE IT IS REPORTED. Two checks
  // may name the same island from different positions — Subjacency reports at
  // the landing site, the CED at the trace — and that is one extraction out of
  // one island, described twice. While both principles are listed the two rows
  // differ and both are worth reading; with the principles switched off they
  // collapse to the same sentence and the notice says the same thing twice.
  //
  // So the identity of a row is WHAT IT SAYS: the island and the principle.
  // Where they match, the positions are merged into the row that already exists
  // rather than the second one being dropped, since both are places a reader
  // may want to look.
  //
  // A CONFIGURATION ROW SAYS ONLY THE ISLAND. A principled row naming the same
  // island says that and more, so the two are one row: whichever arrives
  // second folds into the first, and the tag is the principle if either had
  // one. Only configuration rows fold this way. A silenced principle keeps the
  // row it always had, since silencing was the reader asking for the island
  // without the reason, not for one row fewer.
  function mergeRow(rows, r) {
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].island !== r.island || rows[i].tag !== r.tag) continue;
      if (rows[i].nodes.indexOf(r.node) < 0) rows[i].nodes.push(r.node);
      if (r.nodeId !== undefined && rows[i].nodeIds.indexOf(r.nodeId) < 0) rows[i].nodeIds.push(r.nodeId);
      for (var tx = 0; tx < (r.texts || []).length; tx++) {
        if (r.texts[tx] && rows[i].texts.indexOf(r.texts[tx]) < 0) rows[i].texts.push(r.texts[tx]);
      }
      return;
    }
    rows.push({ nodes: [r.node], nodeIds: r.nodeId !== undefined ? [r.nodeId] : [], texts: (r.texts || []).filter(function (x) { return !!x; }),
                island: r.island, tag: r.tag });
  }

  // ONE ISLAND, ONE ENTRY: the identity of an island is its kind and the
  // chain that crossed it, whichever route named it and from whichever
  // position. The positions it was reported at are gathered on the entry.
  function mergeIsland(islands, r) {
    for (var i = 0; i < islands.length; i++) {
      if (islands[i].kind !== r.kind || islands[i].group !== r.group) continue;
      if (islands[i].nodes.indexOf(r.node) < 0) islands[i].nodes.push(r.node);
      if (r.nodeId !== undefined && islands[i].nodeIds.indexOf(r.nodeId) < 0) islands[i].nodeIds.push(r.nodeId);
      return;
    }
    islands.push({ nodes: [r.node], nodeIds: r.nodeId !== undefined ? [r.nodeId] : [], texts: r.texts.slice(),
                   island: r.island, kind: r.kind, group: r.group, tag: '' });
  }


  // WRITTEN AS ELEMENTS, NOT AS MARKUP. The node names come from user text, so
  // they are set with textContent; building an innerHTML string here would put
  // whatever a reader typed into a label straight into the DOM.
  //
  // The single-row case stays on one line — a heading above one item repeats
  // itself — and only a list gets the stacked form.
  function renderNoticeBody(notice, headText, rows, marked, islands) {
    islands = islands || [];
    var total = rows.length + islands.length;
    while (notice.firstChild) notice.removeChild(notice.firstChild);
    notice.className = 'binding-notice' + (total ? ' notice-stacked' : ' notice-inline');

    function chip(cls, text) {
      var s = document.createElement('span');
      s.className = cls;
      s.textContent = text;
      return s;
    }

    var head = document.createElement('div');
    head.className = 'binding-notice-head';
    // A DRAWN MARK, NOT A GLYPH. U+26A0 renders as a color emoji on most
    // platforms — unstyleable by any skin and wrong in a tool of this kind —
    // and an icon font is a dependency this single file does not have. An
    // inline SVG stroked in currentColor is neither: it takes the skin's ink
    // like the text beside it, at any size, in every skin.
    //
    // Not on the suspended-checks message, which is not a violation. It says
    // the program cannot judge yet, and marking it would assert a fault where
    // the program has found none.
    if (marked) {
      var NS = 'http://www.w3.org/2000/svg';
      var mark = document.createElementNS(NS, 'svg');
      mark.setAttribute('class', 'binding-notice-mark');
      mark.setAttribute('viewBox', '0 0 16 16');
      mark.setAttribute('aria-hidden', 'true');
      var tri = document.createElementNS(NS, 'path');
      tri.setAttribute('d', 'M8 1.8 L15 14.2 H1 Z');
      tri.setAttribute('fill', 'none');
      tri.setAttribute('stroke', 'currentColor');
      tri.setAttribute('stroke-width', '1.4');
      tri.setAttribute('stroke-linejoin', 'round');
      mark.appendChild(tri);
      var bang = document.createElementNS(NS, 'path');
      bang.setAttribute('d', 'M8 6 V9.6 M8 11.6 V11.7');
      bang.setAttribute('fill', 'none');
      bang.setAttribute('stroke', 'currentColor');
      bang.setAttribute('stroke-width', '1.4');
      bang.setAttribute('stroke-linecap', 'round');
      mark.appendChild(bang);
      head.appendChild(mark);
    }
    if (headText) head.appendChild(chip('binding-notice-text', headText));
    if (headText || marked) notice.appendChild(head);
    if (!total) return;

    // THE COUNT, A RULE, THEN ONE PROBLEM PER LINE. Three columns, each read
    // where it is looked for: where it is, what island it is, which principle
    // it breaks. Every earlier shape put two of the three in one place and lost
    // the third.
    // A ROW OPENS. The explanation lived on the star's hover tooltip alone,
    // and a student who does not know the tooltip exists never reads it. A
    // row that has one carries a caret, opens on a click to the same sentence
    // the star shows, and selects the node on the tree so the eye is sent to
    // it. A single entry on the whole panel is open from the start: one
    // thing, one sentence, nothing to choose between. The reader's choice
    // outlives the render, since the click itself re-renders.
    var lone = (total === 1);
    function rowKey(r) { return r.island + '|' + r.tag + '|' + r.nodes.join(','); }
    // DRAWN, LIKE THE WARNING MARK ABOVE IT. A text triangle sits on the
    // baseline at glyph size, which beside a bordered chip is small and low;
    // an inline SVG is sized and centered against the chip and turns as one
    // shape when the row opens.
    function caretMark() {
      var NS = 'http://www.w3.org/2000/svg';
      var c = document.createElementNS(NS, 'svg');
      c.setAttribute('class', 'binding-notice-caret');
      c.setAttribute('viewBox', '0 0 16 16');
      c.setAttribute('aria-hidden', 'true');
      var tri = document.createElementNS(NS, 'path');
      tri.setAttribute('d', 'M5.5 3 L12 8 L5.5 13 Z');
      tri.setAttribute('fill', 'currentColor');
      c.appendChild(tri);
      return c;
    }
    // EVERY ROW SENDS THE EYE TO THE NODE. A row with an explanation also
    // opens; a row without one has nothing to open and still names a node
    // to look at.
    function wireRow(row, key, open, ids, expandable) {
      row.addEventListener('click', function (e) {
        e.stopPropagation();
        if (expandable) noticeOpenRows[key] = !open;
        selectedIds = ids.filter(function (id) { return !!nodes[id]; }).slice(0, 2);
        render();
      });
      // The panel resets its position on a double click; two clicks on a
      // row are two toggles, not a request to move the panel.
      row.addEventListener('dblclick', function (e) { e.stopPropagation(); });
    }
    // A small label over a block, only where there are two blocks to tell
    // apart.
    function sectionLabel(text) {
      var s = document.createElement('div');
      s.className = 'binding-notice-section';
      s.textContent = text;
      return s;
    }
    // The same row for an island and for a violation: the caret, the
    // positions, the island's name, the rule's name where there is one.
    function buildList(items) {
      var list = document.createElement('div');
      list.className = 'binding-notice-rows';
      for (var i = 0; i < items.length; i++) {
        var item = document.createElement('div');
        item.className = 'binding-notice-item';
        var row = document.createElement('div');
        row.className = 'binding-notice-row';
        var texts = items[i].texts || [];
        var key = rowKey(items[i]);
        var open = (key in noticeOpenRows) ? noticeOpenRows[key] : lone;
        // The caret keeps its column on every row so the chips line up; on a
        // row with nothing to open it is blank, not absent.
        var caret = caretMark();
        if (texts.length) {
          row.classList.add('is-expandable');
          if (open) row.classList.add('is-open');
          row.title = t('binding.notice.rowHint');
        } else {
          caret.setAttribute('class', 'binding-notice-caret is-blank');
          row.title = t('binding.notice.rowHint.select');
        }
        row.appendChild(caret);
        // Every position the problem was reported at, then what it is.
        for (var q = 0; q < items[i].nodes.length; q++) {
          row.appendChild(chip('binding-notice-node', items[i].nodes[q]));
        }
        // THE ISLAND IS NAMED ONCE, on its own entry. A violation row keeps
        // the island in its identity, so two rules on two islands stay two
        // rows, but does not print it again beside the rule.
        if (items[i].kind && items[i].island) row.appendChild(chip('binding-notice-island', items[i].island));
        if (items[i].tag) row.appendChild(chip('binding-notice-tag', items[i].tag));
        item.appendChild(row);
        if (texts.length) {
          // Written with textContent like the chips: the sentence names the
          // reader's own words for the nodes.
          var detail = document.createElement('div');
          detail.className = 'binding-notice-detail';
          for (var d = 0; d < texts.length; d++) {
            var line = document.createElement('div');
            appendMarkedText(line, panelSentence(texts[d]));
            detail.appendChild(line);
          }
          detail.hidden = !open;
          item.appendChild(detail);
        }
        wireRow(row, key, open, items[i].nodeIds || [], texts.length > 0);
        list.appendChild(item);
      }
      return list;
    }
    // MODULAR: the rules broken under the head that counts them, then the
    // islands crossed under their own label; a block with nothing in it is
    // not drawn.
    if (rows.length) notice.appendChild(buildList(rows));
    if (islands.length) {
      notice.appendChild(sectionLabel(t('binding.notice.section.islands')));
      notice.appendChild(buildList(islands));
    }
  }


  // Pick the next available subscript index. Uses i, j, k, l, m, n, ...,
  // skipping any already in use.
  //
  // Binding (referential index) and movement (chain index) SHARE one letter
  // pool: within a single tree an index letter belongs to at most one of the
  // two systems, so `i` is never ambiguous. Both `nextMovementIndex` and
  // `nextRefIndex` therefore scan BOTH `movementGroup` and `refIndex`.
  var MOVEMENT_LETTERS = ['i', 'j', 'k', 'l', 'm', 'n', 'p', 'q', 'r', 's'];
  // Collect every index letter currently in use by EITHER system.
  function collectUsedIndices() {
    var used = {};
    var keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var n = nodes[keys[i]];
      if (n.movementGroup) used[n.movementGroup] = true;
      if (n.refIndex) used[n.refIndex] = true;
    }
    return used;
  }
  function pickFreeIndex(used) {
    for (var li = 0; li < MOVEMENT_LETTERS.length; li++) {
      if (!used[MOVEMENT_LETTERS[li]]) return MOVEMENT_LETTERS[li];
    }
    // Fall back to numbers if we run out of letters.
    var num = 1;
    while (used['' + num]) num++;
    return '' + num;
  }
  function nextMovementIndex() {
    return pickFreeIndex(collectUsedIndices());
  }
  // Next free referential (binding) index — same shared pool.
  function nextRefIndex() {
    return pickFreeIndex(collectUsedIndices());
  }


