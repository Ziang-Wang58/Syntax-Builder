  // Build a curly-brace SVG that fills the bounding box (0,0)-(w,h).
  // direction: 'left' (`{` — opens to the right), 'right' (`}` — opens left),
  //            'up' (`⏞` — overbrace, opens down), 'down' (`⏟` — underbrace,
  //            opens up). The "opens to" side is the side the brace embraces.
  function svgBraceMarkup(w, h, color, sw, direction) {
    direction = direction || 'left';
    var d;
    // We always draw a brace from one end to the other along the "long axis".
    // The "spike" of the brace points outward from the embraced side.
    if (direction === 'left' || direction === 'right') {
      // Vertical brace, long axis = h
      var spikeX;
      var bodyX;
      if (direction === 'left') {
        // { — opens right, spike points left
        spikeX = 0;
        bodyX = w * 0.6;
      } else {
        // } — opens left, spike points right
        spikeX = w;
        bodyX = w * 0.4;
      }
      var topY = 0, botY = h;
      var midY = h / 2;
      var arc = Math.min(Math.abs(bodyX - spikeX) * 0.8, h * 0.18);
      // The body has two halves meeting at the middle spike.
      d = 'M ' + bodyX + ' ' + topY +
          ' Q ' + bodyX + ' ' + (topY + arc) + ', ' + bodyX + ' ' + (midY - arc * 1.2) +
          ' Q ' + bodyX + ' ' + midY + ', ' + spikeX + ' ' + midY +
          ' Q ' + bodyX + ' ' + midY + ', ' + bodyX + ' ' + (midY + arc * 1.2) +
          ' Q ' + bodyX + ' ' + (botY - arc) + ', ' + bodyX + ' ' + botY;
    } else {
      // Horizontal brace (up = overbrace ⏞, down = underbrace ⏟)
      var spikeY;
      var bodyY;
      if (direction === 'up') {
        spikeY = 0;
        bodyY = h * 0.6;
      } else {
        spikeY = h;
        bodyY = h * 0.4;
      }
      var leftX = 0, rightX = w;
      var midX = w / 2;
      var arcH = Math.min(Math.abs(bodyY - spikeY) * 0.8, w * 0.18);
      d = 'M ' + leftX + ' ' + bodyY +
          ' Q ' + (leftX + arcH) + ' ' + bodyY + ', ' + (midX - arcH * 1.2) + ' ' + bodyY +
          ' Q ' + midX + ' ' + bodyY + ', ' + midX + ' ' + spikeY +
          ' Q ' + midX + ' ' + bodyY + ', ' + (midX + arcH * 1.2) + ' ' + bodyY +
          ' Q ' + (rightX - arcH) + ' ' + bodyY + ', ' + rightX + ' ' + bodyY;
    }
    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" ' +
           'style="display:block;overflow:visible;">' +
             '<path d="' + d + '" stroke="' + color + '" stroke-width="' + sw +
             '" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
           '</svg>';
  }

  // Decide which axis the stepped (L-shape) path goes along first.
  // Returns 'h' (horizontal first → corner at (x2,y1)) or 'v' (vertical
  // first → corner at (x1,y2)). When stepDirection is 'auto' (default),
  // we use the major axis. Otherwise the user has overridden it.
  function decideStepDirection(stepDirection, dx, dy) {
    if (stepDirection === 'h-first') return 'h';
    if (stepDirection === 'v-first') return 'v';
    return (Math.abs(dx) >= Math.abs(dy)) ? 'h' : 'v';
  }


  function svgEllipseMarkup(w, h, color, sw, fill) {
    var cx = w / 2, cy = h / 2;
    var rx = (w - sw) / 2, ry = (h - sw) / 2;
    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" ' +
           'style="display:block;overflow:visible;">' +
             '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry +
             '" stroke="' + color + '" stroke-width="' + sw +
             '" fill="' + (fill || 'none') + '"/>' +
           '</svg>';
  }

  function svgRectangleMarkup(w, h, color, sw, fill) {
    // Inset stroke by half its width so the rectangle fits inside the bbox
    var rx = sw / 2, ry = sw / 2;
    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" ' +
           'style="display:block;overflow:visible;">' +
             '<rect x="' + rx + '" y="' + ry + '" ' +
             'width="' + (w - sw) + '" height="' + (h - sw) + '" ' +
             'stroke="' + color + '" stroke-width="' + sw +
             '" fill="' + (fill || 'none') + '"/>' +
           '</svg>';
  }

  // Build a line (with optional dash pattern) inside the bbox. Coords are
  // local to the bbox (i.e. the wrapper div has already been positioned).
  // pathStyle: 'straight' | 'curved' | 'stepped' (L-shape with one right angle).
  // stepDirection: 'auto' | 'h-first' | 'v-first' (only used for stepped).
  function svgLineMarkup(w, h, x1, y1, x2, y2, color, sw, lineStyle, curvature, pathStyle, stepDirection) {
    pathStyle = pathStyle || 'straight';
    stepDirection = stepDirection || 'auto';
    var dash = '';
    if (lineStyle === 'dashed') dash = ' stroke-dasharray="' + (sw * 4) + ' ' + (sw * 3) + '"';
    else if (lineStyle === 'dotted') dash = ' stroke-dasharray="' + (sw * 1) + ' ' + (sw * 2) + '"';
    else if (lineStyle === 'dashdot') dash = ' stroke-dasharray="' + (sw * 4) + ' ' + (sw * 2) + ' ' + (sw * 1) + ' ' + (sw * 2) + '"';

    var d;
    if (pathStyle === 'curved' && Math.abs(curvature || 0) > 0.1) {
      var dxL = x2 - x1, dyL = y2 - y1;
      var lenL = Math.sqrt(dxL*dxL + dyL*dyL) || 1;
      var mxL = (x1 + x2) / 2, myL = (y1 + y2) / 2;
      var pxL = -dyL / lenL, pyL = dxL / lenL;
      var cpx = mxL + pxL * curvature, cpy = myL + pyL * curvature;
      d = 'M ' + x1 + ' ' + y1 + ' Q ' + cpx + ' ' + cpy + ' ' + x2 + ' ' + y2;
    } else if (pathStyle === 'stepped') {
      // L-shape: one right angle. Direction chosen by `stepDirection`
      // (or by major-axis when 'auto').
      var stepDir = decideStepDirection(stepDirection, x2 - x1, y2 - y1);
      if (stepDir === 'h') {
        // p1 → (x2, y1) → p2 (horizontal then vertical)
        d = 'M ' + x1 + ' ' + y1 + ' L ' + x2 + ' ' + y1 + ' L ' + x2 + ' ' + y2;
      } else {
        // p1 → (x1, y2) → p2 (vertical then horizontal)
        d = 'M ' + x1 + ' ' + y1 + ' L ' + x1 + ' ' + y2 + ' L ' + x2 + ' ' + y2;
      }
    } else {
      d = 'M ' + x1 + ' ' + y1 + ' L ' + x2 + ' ' + y2;
    }

    // Big transparent hit-area stroke so the line is easy to click even
    // when its visible stroke is thin. The actual visible stroke is
    // drawn on top.
    var hitWidth = Math.max(sw, 14);

    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" ' +
           'style="display:block;overflow:visible;">' +
             '<path d="' + d + '" stroke="transparent" stroke-width="' + hitWidth +
             '" fill="none" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:stroke;"/>' +
             '<path d="' + d + '" stroke="' + color + '" stroke-width="' + sw + '"' + dash +
             ' fill="none" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none;"/>' +
           '</svg>';
  }

  // Build an arrow inside the bbox. `pathStyle` controls the line shape:
  //   'straight' — direct line p1→p2
  //   'curved'   — quadratic curve, perpendicular bulge by `curvature` px
  //   'stepped'  — L-shape with one right angle
  // stepDirection: 'auto' | 'h-first' | 'v-first' (only used for stepped).
  // The arrowheads are simple triangles aligned to the line direction at each endpoint.
  function svgArrowMarkup(w, h, x1, y1, x2, y2, color, sw, headStart, headEnd, curvature, pathStyle, stepDirection) {
    pathStyle = pathStyle || 'straight';
    stepDirection = stepDirection || 'auto';
    var headLen = Math.max(8, sw * 5);
    var headWid = Math.max(6, sw * 4);

    var dx = x2 - x1, dy = y2 - y1;
    var len = Math.sqrt(dx*dx + dy*dy) || 1;
    var midX = (x1 + x2) / 2, midY = (y1 + y2) / 2;
    var perpX = -dy / len, perpY = dx / len;
    var linePath = '';
    var tan1X, tan1Y, tan2X, tan2Y;

    if (pathStyle === 'curved' && Math.abs(curvature || 0) > 0.1) {
      var cpX = midX + perpX * curvature;
      var cpY = midY + perpY * curvature;
      linePath = 'M ' + x1 + ' ' + y1 + ' Q ' + cpX + ' ' + cpY + ' ' + x2 + ' ' + y2;
      var t1dx = cpX - x1, t1dy = cpY - y1;
      var t1len = Math.sqrt(t1dx*t1dx + t1dy*t1dy) || 1;
      tan1X = t1dx / t1len; tan1Y = t1dy / t1len;
      var t2dx = cpX - x2, t2dy = cpY - y2;
      var t2len = Math.sqrt(t2dx*t2dx + t2dy*t2dy) || 1;
      tan2X = t2dx / t2len; tan2Y = t2dy / t2len;
    } else if (pathStyle === 'stepped') {
      // L-shape: one right angle. Direction chosen by `stepDirection`
      // (or by major-axis when 'auto').
      var stepDirA = decideStepDirection(stepDirection, dx, dy);
      if (stepDirA === 'h') {
        // p1 → (x2, y1) → p2 (horizontal then vertical)
        linePath = 'M ' + x1 + ' ' + y1 +
                   ' L ' + x2 + ' ' + y1 +
                   ' L ' + x2 + ' ' + y2;
        // Tangent at p1: along the first segment, toward x2
        tan1X = (x2 >= x1) ? 1 : -1; tan1Y = 0;
        // Tangent at p2: along the last segment reversed (toward the corner)
        tan2X = 0; tan2Y = (y1 >= y2) ? 1 : -1;
      } else {
        // p1 → (x1, y2) → p2 (vertical then horizontal)
        linePath = 'M ' + x1 + ' ' + y1 +
                   ' L ' + x1 + ' ' + y2 +
                   ' L ' + x2 + ' ' + y2;
        tan1X = 0; tan1Y = (y2 >= y1) ? 1 : -1;
        tan2X = (x1 >= x2) ? 1 : -1; tan2Y = 0;
      }
    } else {
      // straight
      linePath = 'M ' + x1 + ' ' + y1 + ' L ' + x2 + ' ' + y2;
      tan1X = dx / len; tan1Y = dy / len;
      tan2X = -dx / len; tan2Y = -dy / len;
    }

    function arrowheadPath(px, py, tanX, tanY) {
      var tipX = px, tipY = py;
      var baseX = px + tanX * headLen;
      var baseY = py + tanY * headLen;
      var perpX2 = -tanY, perpY2 = tanX;
      var pAx = baseX + perpX2 * headWid / 2;
      var pAy = baseY + perpY2 * headWid / 2;
      var pBx = baseX - perpX2 * headWid / 2;
      var pBy = baseY - perpY2 * headWid / 2;
      return 'M ' + tipX + ' ' + tipY + ' L ' + pAx + ' ' + pAy + ' L ' + pBx + ' ' + pBy + ' Z';
    }

    var heads = '';
    if (headEnd) {
      heads += '<path d="' + arrowheadPath(x2, y2, tan2X, tan2Y) +
               '" fill="' + color + '" stroke="none"/>';
    }
    if (headStart) {
      heads += '<path d="' + arrowheadPath(x1, y1, tan1X, tan1Y) +
               '" fill="' + color + '" stroke="none"/>';
    }

    // Big transparent hit-area stroke (over the path only — arrowheads
    // are small triangles, they get pointer-events naturally).
    var hitWidth = Math.max(sw, 14);

    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" ' +
           'style="display:block;overflow:visible;">' +
             '<path d="' + linePath + '" stroke="transparent" stroke-width="' + hitWidth +
             '" fill="none" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:stroke;"/>' +
             '<path d="' + linePath + '" stroke="' + color + '" stroke-width="' + sw +
             '" fill="none" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none;"/>' +
             heads +
           '</svg>';
  }

  function buildAnnotationSelectionDom(ann, multi) {
    var ov = document.createElement('div');
    ov.className = 'annotation-selection';
    if (multi) ov.classList.add('multi-mode');
    ov.setAttribute('data-ann-id', ann.id);

    if (ann.type === 'arrow' || ann.type === 'line') {
      // Endpoint-model: selection is just two endpoint handles, no
      // bounding box border or rotate handle.
      ov.classList.add('endpoint-mode');
      ov.style.left = '0';
      ov.style.top = '0';
      ov.style.width = '100%';
      ov.style.height = '100%';
      ov.style.transform = '';
      if (multi) return ov;
      var ep1 = document.createElement('div');
      ep1.className = 'annotation-endpoint-handle';
      ep1.setAttribute('data-handle', 'ep1');
      ep1.style.left = ann.x1 + 'px';
      ep1.style.top = ann.y1 + 'px';
      ov.appendChild(ep1);
      var ep2 = document.createElement('div');
      ep2.className = 'annotation-endpoint-handle';
      ep2.setAttribute('data-handle', 'ep2');
      ep2.style.left = ann.x2 + 'px';
      ep2.style.top = ann.y2 + 'px';
      ov.appendChild(ep2);
      if ((ann.type === 'arrow' || ann.type === 'line') && ann.pathStyle === 'curved') {
        var midX = (ann.x1 + ann.x2) / 2;
        var midY = (ann.y1 + ann.y2) / 2;
        var dx = ann.x2 - ann.x1, dy = ann.y2 - ann.y1;
        var len = Math.sqrt(dx*dx + dy*dy) || 1;
        var perpX = -dy / len, perpY = dx / len;
        var curveHandleX = midX + perpX * (ann.curvature || 0);
        var curveHandleY = midY + perpY * (ann.curvature || 0);
        var cv = document.createElement('div');
        cv.className = 'annotation-curve-handle';
        cv.setAttribute('data-handle', 'curve');
        cv.style.left = curveHandleX + 'px';
        cv.style.top = curveHandleY + 'px';
        ov.appendChild(cv);
      }
      return ov;
    }

    // BBox-model: standard 8 resize handles + 1 rotate handle (unless multi)
    ov.style.left = ann.x + 'px';
    ov.style.top = ann.y + 'px';
    ov.style.width = ann.w + 'px';
    ov.style.height = ann.h + 'px';
    ov.style.transform = 'rotate(' + (ann.rotation || 0) + 'deg)';
    if (multi) return ov;

    var handles = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
    for (var i = 0; i < handles.length; i++) {
      var h = document.createElement('div');
      h.className = 'annotation-handle h-' + handles[i];
      h.setAttribute('data-handle', handles[i]);
      ov.appendChild(h);
    }
    var rot = document.createElement('div');
    rot.className = 'annotation-rotate-handle';
    rot.setAttribute('data-handle', 'rotate');
    ov.appendChild(rot);
    return ov;
  }

