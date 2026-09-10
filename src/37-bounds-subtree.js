  function computeBounds(rootId) {
    var bounds = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
    function walk(id) {
      var n = nodes[id];
      var halfW = n.nodeFootprint / 2;
      if (n.x - halfW < bounds.minX) bounds.minX = n.x - halfW;
      if (n.x + halfW > bounds.maxX) bounds.maxX = n.x + halfW;
      if (n.y < bounds.minY) bounds.minY = n.y;
      var bottomY = n.y + getLeafTotalHeight(n);
      if (bottomY > bounds.maxY) bounds.maxY = bottomY;
      if (n.children && !isCollapsed(n)) for (var j = 0; j < n.children.length; j++) walk(n.children[j]);
    }
    walk(rootId);
    return bounds;
  }

  function applyOffset(rootId, dx, dy) {
    function walk(id) {
      var n = nodes[id];
      n.x += dx;
      n.y += dy;
      if (n.children && !isCollapsed(n)) for (var j = 0; j < n.children.length; j++) walk(n.children[j]);
    }
    walk(rootId);
  }

  function renderSubtreeSVG(rootId, forExport) {
    var lines = '';
    var nodeMarkup = '';

    function walk(id) {
      var n = nodes[id];
      if (isCollapsed(n)) {
        // collapsed: no branch lines to (hidden) children
      } else if (n.children && n.children.length === 1) {
        var c = nodes[n.children[0]];
        var topY = n.y + labelHeightOf(n) + LINE_GAP_BELOW;
        var botY = c.y - LINE_GAP_ABOVE;
        // Line color: c-command domain → blue; binding "can-bind" positions →
        // indigo (styles A/B only; style C uses separate relation lines).
        var lc1 = treeInk(forExport), lw1 = '0.8';
        if (!forExport && ccommandDomainSet[n.id] && ccommandDomainSet[c.id]) {
          lc1 = '#1565D8'; lw1 = '1.3';
        }
        // A branch under a node that exists only at LF is dashed.
        var dsh1 = n.lfBorn ? ' stroke-dasharray="4 3"' : '';
        lines += '<line x1="' + n.x + '" y1="' + topY + '" x2="' + n.x + '" y2="' + botY + '" stroke="' + lc1 + '" stroke-width="' + lw1 + '"' + dsh1 + '/>';
      } else if (n.children && n.children.length >= 2) {
        var topY2 = n.y + labelHeightOf(n) + LINE_GAP_BELOW;
        for (var i = 0; i < n.children.length; i++) {
          var c2 = nodes[n.children[i]];
          var botY2 = c2.y - LINE_GAP_ABOVE;
          var lc2 = treeInk(forExport), lw2 = '0.8';
          if (!forExport && ccommandDomainSet[n.id] && ccommandDomainSet[c2.id]) {
            lc2 = '#1565D8'; lw2 = '1.3';
          }
          var dsh2 = n.lfBorn ? ' stroke-dasharray="4 3"' : '';
          lines += '<line x1="' + n.x + '" y1="' + topY2 + '" x2="' + c2.x + '" y2="' + botY2 + '" stroke="' + lc2 + '" stroke-width="' + lw2 + '"' + dsh2 + '/>';
        }
      }

      var selected = !forExport && selectedIds.indexOf(n.id) >= 0;

      // c-command text coloring (screen only). The probe node is amber; every
      // node it c-commands is blue; everything else keeps the default ink.
      // THE DIAGNOSTIC COLOUR IS DECIDED FIRST AND WINS. A reader may paint any
      // node, but when the engine has something to say about that node it says
      // it in the colour the legend explains. Otherwise a highlight could
      // impersonate a verdict, and two trees could not be compared.
      var diag = null;
      if (!forExport) {
        if (ccommandActiveProbe !== null && n.id === ccommandActiveProbe) {
          diag = '#E8730C';           // c-command probe — vivid orange
        } else if (mcommandActiveProbe !== null && n.id === mcommandActiveProbe) {
          diag = '#E8730C';           // m-command probe — same orange as the other probe
        } else if (mcommandDomainSet[n.id]) {
          diag = '#0F8A7E';           // m-commanded — teal, so a screenshot says which relation
        } else if (ccommandDomainSet[n.id]) {
          diag = '#1565D8';           // c-commanded — vivid blue
        } else if (gcActiveProbeNode !== null && n.id === gcActiveProbeNode) {
          diag = '#E65100';           // alpha (the probe/bindee) — deep orange
        } else if (gcGovernorId !== null && n.id === gcGovernorId) {
          diag = '#D90B91';           // GOVERNOR of alpha — vivid magenta
        } else if (gcSubjectId !== null && n.id === gcSubjectId) {
          diag = '#008000';  // SUBJECT (the specifier the definition requires) — vivid green
        } else if (beckBlockerIds[n.id]) {
          diag = '#B8860B';  // the operator a covert hop crossed — dark gold, its own colour
        } else if (ecpBlockerIds[n.id] || ecpBarrierIds[n.id]) {
          diag = '#8E44AD';  // blocks an antecedent-government — its own colour
        } else if (subjacencyCrossedIds[n.id]) {
          diag = '#C0392B';  // a bounding node the reported step crossed
        } else if (crossoverPronounIds[n.id]) {
          diag = '#E65100';  // the pronoun that was to be read as a variable
        } else if (crossoverVariableIds[n.id]) {
          diag = '#1565D8';  // the variable, and the reach that failed
        }
      }
      var inkColor = diag || labelColorOf(n, forExport);
      var wordInk = diag || wordColorOf(n, forExport);
      if (!forExport) {
        var halfW = Math.max(n.nodeFootprint / 2, 14);
        var hitX = n.x - halfW - 4;
        var hitY = n.y - 4;
        var hitW = halfW * 2 + 8;
        var hitH = getLeafTotalHeight(n) + 4;
        nodeMarkup += '<rect class="node-hit" data-id="' + n.id + '" x="' + hitX + '" y="' + hitY + '" width="' + hitW + '" height="' + hitH + '" rx="4" ' +
          'fill="' + (selected ? 'rgba(27,26,23,0.05)' : 'transparent') + '" ' +
          'stroke="' + (selected ? treeInkStrong(forExport) : 'transparent') + '" ' +
          'stroke-width="1" style="cursor:pointer;"/>';
      }

      var labelY = n.y + LABEL_FONT_SIZE - 2;
      var labelTspans;
      // If this is a trace AND it has no word, decorate the label instead
      // (e.g. ⟨XP⟩_i for a moved phrase)
      if (n.isTrace) {
        labelTspans = labelTspansForTraceNode(n, LABEL_FONT_SIZE, forExport);
      } else {
        var labelRuns = richToRuns(n.label);
        labelTspans = runsToSvgTspans(labelRuns, LABEL_FONT_SIZE, false, !!diag);
        // When a node has NO main word, any index subscripts must go on the
        // LABEL instead (otherwise wordTspansForNode never runs and they'd be
        // lost). This covers:
        //   - a copy node whose word is empty (e.g. empty head "v" → vᵢ)
        //   - a wordless node carrying a referential index (e.g. a DP
        //     projection coindexed for binding → DPᵢ)
        if (!hasMainWord(n)) {
          var idxPartsL = [];
          if (n.isCopy && n.movementGroup) idxPartsL.push(String(n.movementGroup));
          else if (n.movementGroup) idxPartsL.push(String(n.movementGroup));
          if (n.refIndex) idxPartsL.push(String(n.refIndex));
          if (idxPartsL.length) {
            var subFs_lbl = LABEL_FONT_SIZE * 0.7;
            var dy_lbl = LABEL_FONT_SIZE * 0.18;
            labelTspans += '<tspan font-size="' + subFs_lbl + '" dy="' + dy_lbl + '">' +
                             escapeXml(idxPartsL.join(',')) +
                           '</tspan>' +
                           '<tspan dy="' + (-dy_lbl) + '"></tspan>';
          }
        }
      }
      nodeMarkup += '<text x="' + n.x + '" y="' + labelY + '" text-anchor="middle" ' +
        'font-family="Georgia, Times New Roman, serif" font-size="' + LABEL_FONT_SIZE + '" fill="' + inkColor + '" ' +
        // Every label stays click-through, crossed or not. The tooltip lives on
        // the hit rectangle above; a label that takes pointer events covers that
        // rectangle and the node stops being clickable where its own text is.
        'style="pointer-events:none;user-select:none;">' + labelTspans + '</text>';

      if (effLeaf(n)) {
        var aboveCount = getAboveCount(n);
        var belowCount = getBelowCount(n);
        var aboveLines = aboveCount > 0 ? n.aboveWords : [];
        var belowLines = belowCount > 0 ? n.belowWords : [];

        if (hasWordContent(n)) {
          // Render above lines (upright)
          for (var ai = 0; ai < aboveLines.length; ai++) {
            var aY = n.y + getAboveTopOffset(n) + ai * WORD_LINE_HEIGHT + WORD_FONT_SIZE - 4;
            var aRuns = richToRuns(aboveLines[ai]);
            var aTspans = runsToSvgTspans(aRuns, WORD_FONT_SIZE, false, !!diag);
            nodeMarkup += '<text x="' + n.x + '" y="' + aY + '" text-anchor="middle" ' +
              'font-family="Georgia, Times New Roman, serif" font-size="' + WORD_FONT_SIZE + '" fill="' + wordColorOf(n, forExport) + '" ' +
              'style="pointer-events:none;user-select:none;">' + aTspans + '</text>';
          }

          // Triangle (sits between above lines and main word)
          if (showsTriangle(n)) {
            var geom = getTriangleGeom(n);
            var triPoints = n.x + ',' + geom.apexY + ' ' +
                            (n.x - geom.halfBase) + ',' + geom.baseY + ' ' +
                            (n.x + geom.halfBase) + ',' + geom.baseY;
            nodeMarkup += '<polygon points="' + triPoints + '" fill="none" stroke="' + inkColor + '" stroke-width="0.8" stroke-linejoin="miter"/>';

            // resize handles when this node is selected (not when exporting)
            if (selected && !forExport) {
              var handleR = 5;
              nodeMarkup += '<circle class="triangle-handle" data-id="' + n.id + '" cx="' + (n.x - geom.halfBase) + '" cy="' + geom.baseY + '" r="' + handleR + '" fill="' + screenSurface + '" stroke="' + screenInkStrong + '" stroke-width="1.2" style="cursor:ew-resize;"/>';
              nodeMarkup += '<circle class="triangle-handle" data-id="' + n.id + '" cx="' + (n.x + geom.halfBase) + '" cy="' + geom.baseY + '" r="' + handleR + '" fill="' + screenSurface + '" stroke="' + screenInkStrong + '" stroke-width="1.2" style="cursor:ew-resize;"/>';
            }
          }

          var mainTopOff = getMainWordTopOffset(n);

          // Main word — italic by default, but per-run italic can override
          // (so the user can toggle it off via Cmd+I)
          if (hasMainWord(n)) {
            var mY = n.y + mainTopOff + WORD_FONT_SIZE - 4;
            var mTspans = wordTspansForNode(n, WORD_FONT_SIZE, false, !!diag);
            nodeMarkup += '<text x="' + n.x + '" y="' + mY + '" text-anchor="middle" ' +
              'font-family="Georgia, Times New Roman, serif" font-size="' + WORD_FONT_SIZE + '" fill="' + wordInk + '" ' +
              'style="pointer-events:none;user-select:none;">' + mTspans + '</text>';
          }

          // Below lines (upright)
          var belowStart = mainTopOff + (hasMainWord(n) ? WORD_LINE_HEIGHT : 0);
          for (var bi = 0; bi < belowLines.length; bi++) {
            var bY = n.y + belowStart + bi * WORD_LINE_HEIGHT + WORD_FONT_SIZE - 4;
            var bRuns = richToRuns(belowLines[bi]);
            var bTspans = runsToSvgTspans(bRuns, WORD_FONT_SIZE, false, !!diag);
            nodeMarkup += '<text x="' + n.x + '" y="' + bY + '" text-anchor="middle" ' +
              'font-family="Georgia, Times New Roman, serif" font-size="' + WORD_FONT_SIZE + '" fill="' + wordColorOf(n, forExport) + '" ' +
              'style="pointer-events:none;user-select:none;">' + bTspans + '</text>';
          }
        }
      }

      if (n.children && !isCollapsed(n)) for (var j = 0; j < n.children.length; j++) walk(n.children[j]);
    }
    walk(rootId);
    return lines + nodeMarkup;
  }

