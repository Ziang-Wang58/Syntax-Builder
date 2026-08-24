  function buildAnnotationToolbarDom(ann) {
    var tb = document.createElement('div');
    tb.className = 'annotation-toolbar';
    // For endpoint-model annotations (arrow/line) we anchor the toolbar
    // near the midpoint of the line, not below the giant bbox — the bbox
    // can be very tall/wide and pushes the toolbar way off-screen.
    if (ann.type === 'arrow' || ann.type === 'line') {
      var lineMidX = (ann.x1 + ann.x2) / 2;
      var lineMaxY = Math.max(ann.y1, ann.y2);
      tb.style.left = lineMidX + 'px';
      tb.style.top = (lineMaxY + 24) + 'px';
    } else {
      // BBox-model: position below the (unrotated) bounding box.
      tb.style.left = (ann.x + ann.w / 2) + 'px';
      tb.style.top = (ann.y + ann.h + 18) + 'px';
    }
    tb.style.transform = 'translateX(-50%)';

    // Stop mousedown propagation so clicking the toolbar doesn't deselect
    tb.addEventListener('mousedown', function(e) { e.stopPropagation(); });

    if (ann.type === 'text') {
      addBoldItalicControls(tb, ann);
      addToolbarDivider(tb);
      addColorControl(tb, ann, 'color', null);  // text color
    } else if (ann.type === 'brace') {
      addBraceDirectionControls(tb, ann);
      addToolbarDivider(tb);
      addStrokeWidthControl(tb, ann);
      addToolbarDivider(tb);
      addColorControl(tb, ann, 'color', null);
    } else if (ann.type === 'ellipse' || ann.type === 'rectangle') {
      addStrokeWidthControl(tb, ann);
      addToolbarDivider(tb);
      addColorControl(tb, ann, 'color', null);        // stroke color
      addToolbarDivider(tb);
      addOptionalFillControl(tb, ann);                 // fill (collapsed by default)
    } else if (ann.type === 'arrow') {
      addArrowHeadControls(tb, ann);
      addToolbarDivider(tb);
      addPathStyleControls(tb, ann);
      addToolbarDivider(tb);
      addStrokeWidthControl(tb, ann);
      addToolbarDivider(tb);
      addColorControl(tb, ann, 'color', null);
    } else if (ann.type === 'line') {
      addLineStyleControls(tb, ann);
      addToolbarDivider(tb);
      addPathStyleControls(tb, ann);
      addToolbarDivider(tb);
      addStrokeWidthControl(tb, ann);
      addToolbarDivider(tb);
      addColorControl(tb, ann, 'color', null);
    }
    return tb;
  }

  // Arrowhead toggles (left/right). Path-shape selection is in
  // addPathStyleControls below.
  function addArrowHeadControls(tb, ann) {
    function makeToggle(field, glyph, title) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ann-tb-btn' + (ann[field] ? ' active' : '');
      b.title = title;
      b.textContent = glyph;
      b.addEventListener('mousedown', function(e) { e.preventDefault(); e.stopPropagation(); });
      b.addEventListener('click', function(e) {
        e.stopPropagation();
        ann[field] = !ann[field];
        snapshot();
        renderAnnotations();
      });
      tb.appendChild(b);
    }
    makeToggle('arrowStart', '←•', 'Arrowhead at start');
    makeToggle('arrowEnd',   '•→', 'Arrowhead at end');
  }

  // Path-shape selection: straight / curved / stepped. Applies to both
  // arrow and line. When switching INTO curved from straight/stepped,
  // seed a small default curvature so the user immediately sees a bend
  // they can grab. When switching OUT of curved, leave the value alone
  // so they can toggle back without losing their bend.
  function addPathStyleControls(tb, ann) {
    var styles = [
      { key: 'straight', glyph: '╱', title: 'Straight' },
      { key: 'curved',   glyph: '⌒', title: 'Curved (drag the middle handle to adjust)' },
      { key: 'stepped',  glyph: '⌐', title: 'Stepped (right-angle elbow)' }
    ];
    var current = ann.pathStyle || 'straight';
    for (var i = 0; i < styles.length; i++) {
      (function(s) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'ann-tb-btn' + (current === s.key ? ' active' : '');
        b.title = s.title;
        b.textContent = s.glyph;
        b.addEventListener('mousedown', function(e) { e.preventDefault(); e.stopPropagation(); });
        b.addEventListener('click', function(e) {
          e.stopPropagation();
          if (ann.pathStyle === s.key) return;
          ann.pathStyle = s.key;
          if (s.key === 'curved' && Math.abs(ann.curvature || 0) < 0.1) {
            var dx = ann.x2 - ann.x1, dy = ann.y2 - ann.y1;
            var len = Math.sqrt(dx*dx + dy*dy) || 1;
            ann.curvature = Math.max(20, len * 0.18);
          }
          syncEndpointBBox(ann);
          snapshot();
          renderAnnotations();
        });
        tb.appendChild(b);
      })(styles[i]);
    }
    // Only show the swap button when stepped is active — flips between
    // "horizontal-first" and "vertical-first" L-shapes.
    if (current === 'stepped') {
      var swap = document.createElement('button');
      swap.type = 'button';
      swap.className = 'ann-tb-btn';
      swap.title = 'Flip elbow direction (horizontal-first ↔ vertical-first)';
      swap.textContent = '⇄';
      swap.addEventListener('mousedown', function(e) { e.preventDefault(); e.stopPropagation(); });
      swap.addEventListener('click', function(e) {
        e.stopPropagation();
        // Resolve the current effective direction, then flip it.
        var dx = ann.x2 - ann.x1, dy = ann.y2 - ann.y1;
        var cur = decideStepDirection(ann.stepDirection || 'auto', dx, dy);
        ann.stepDirection = (cur === 'h') ? 'v-first' : 'h-first';
        snapshot();
        renderAnnotations();
      });
      tb.appendChild(swap);
    }
  }

  function addLineStyleControls(tb, ann) {
    var styles = [
      { key: 'solid',   glyph: '━', title: 'Solid' },
      { key: 'dashed',  glyph: '╌', title: 'Dashed' },
      { key: 'dotted',  glyph: '┄', title: 'Dotted' },
      { key: 'dashdot', glyph: '┅', title: 'Dash-dot' }
    ];
    for (var i = 0; i < styles.length; i++) {
      (function(s) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'ann-tb-btn' + ((ann.lineStyle || 'solid') === s.key ? ' active' : '');
        b.title = s.title;
        b.textContent = s.glyph;
        b.addEventListener('mousedown', function(e) { e.preventDefault(); e.stopPropagation(); });
        b.addEventListener('click', function(e) {
          e.stopPropagation();
          ann.lineStyle = s.key;
          snapshot();
          renderAnnotations();
        });
        tb.appendChild(b);
      })(styles[i]);
    }
  }

  // Generic "optional fill" control — renamed from addEllipseFillControl
  // since it now works for both ellipses and rectangles.
  function addOptionalFillControl(tb, ann) {
    var label = document.createElement('span');
    label.className = 'ann-tb-label';
    label.textContent = 'Fill';
    tb.appendChild(label);

    var fill = ann.fill || 'none';
    if (fill === 'none') {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ann-tb-btn';
      btn.title = 'Add a fill';
      btn.textContent = '+';
      btn.addEventListener('click', function(e) {
        e.stopPropagation();
        ann.fill = '#B5471F';   // default accent fill
        snapshot();
        renderAnnotations();
      });
      tb.appendChild(btn);
    } else {
      // Inline the full color palette for fill (includes "no fill")
      addColorControl(tb, ann, 'fill', 'none');
    }
  }

  function addToolbarDivider(tb) {
    var d = document.createElement('div');
    d.className = 'ann-tb-divider';
    tb.appendChild(d);
  }

  // ----- Brace direction (4 buttons) -----
  function addBraceDirectionControls(tb, ann) {
    var dirs = [
      { key: 'left',  glyph: '{', title: 'Opens right (groups items on the right)' },
      { key: 'right', glyph: '}', title: 'Opens left (groups items on the left)' },
      { key: 'up',    glyph: '⏞', title: 'Overbrace (groups items below)' },
      { key: 'down',  glyph: '⏟', title: 'Underbrace (groups items above)' }
    ];
    for (var i = 0; i < dirs.length; i++) {
      (function(d) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ann-tb-btn' + (ann.direction === d.key ? ' active' : '');
        btn.title = d.title;
        btn.textContent = d.glyph;
        btn.addEventListener('click', function() {
          if (ann.direction === d.key) return;
          var wasVertical = (ann.direction === 'left' || ann.direction === 'right');
          var willVertical = (d.key === 'left' || d.key === 'right');
          if (wasVertical !== willVertical) {
            var oldW = ann.w, oldH = ann.h;
            var cx = ann.x + oldW / 2, cy = ann.y + oldH / 2;
            ann.w = oldH;
            ann.h = oldW;
            ann.x = cx - ann.w / 2;
            ann.y = cy - ann.h / 2;
          }
          ann.direction = d.key;
          snapshot();
          renderAnnotations();
        });
        tb.appendChild(btn);
      })(dirs[i]);
    }
  }

  // ----- Font size (for text) -----
  function addFontSizeControl(tb, ann) {
    var sel = document.createElement('select');
    sel.className = 'ann-tb-select';
    sel.title = 'Font size';
    var sizes = [10, 11, 12, 13, 14, 16, 18, 20, 24, 28, 32, 40, 48];
    var current = ann.fontSize || 12;
    var foundExact = false;
    for (var i = 0; i < sizes.length; i++) {
      var opt = document.createElement('option');
      opt.value = sizes[i];
      opt.textContent = sizes[i];
      if (sizes[i] === current) { opt.selected = true; foundExact = true; }
      sel.appendChild(opt);
    }
    if (!foundExact) {
      var opt2 = document.createElement('option');
      opt2.value = current;
      opt2.textContent = current;
      opt2.selected = true;
      sel.insertBefore(opt2, sel.firstChild);
    }
    sel.addEventListener('change', function() {
      ann.fontSize = parseInt(sel.value, 10) || 12;
      snapshot();
      renderAnnotations();
    });
    tb.appendChild(sel);
  }

  // ----- Bold / italic toggles (for text) -----
  function addBoldItalicControls(tb, ann) {
    var bold = document.createElement('button');
    bold.type = 'button';
    bold.className = 'ann-tb-btn bold-btn' + ((ann.fontWeight === 'bold') ? ' active' : '');
    bold.title = 'Bold';
    bold.textContent = 'B';
    bold.addEventListener('mousedown', function(e) {
      // Don't blur the editable so we keep editing focus
      e.preventDefault();
      e.stopPropagation();
    });
    bold.addEventListener('click', function(e) {
      e.stopPropagation();
      ann.fontWeight = (ann.fontWeight === 'bold') ? 'normal' : 'bold';
      snapshot();
      applyTextStyleLive(ann);
      bold.classList.toggle('active');
    });
    tb.appendChild(bold);

    var italic = document.createElement('button');
    italic.type = 'button';
    italic.className = 'ann-tb-btn italic-btn' + ((ann.fontStyle === 'italic') ? ' active' : '');
    italic.title = 'Italic';
    italic.textContent = 'I';
    italic.addEventListener('mousedown', function(e) {
      e.preventDefault();
      e.stopPropagation();
    });
    italic.addEventListener('click', function(e) {
      e.stopPropagation();
      ann.fontStyle = (ann.fontStyle === 'italic') ? 'normal' : 'italic';
      snapshot();
      applyTextStyleLive(ann);
      italic.classList.toggle('active');
    });
    tb.appendChild(italic);
  }

  // Update a text annotation's visual style in place — directly tweaks
  // the live DOM element's inline style instead of tearing down the
  // annotation. Used by the toolbar buttons so they don't destroy the
  // contenteditable focus / caret while the user is typing.
  function applyTextStyleLive(ann) {
    if (ann.type !== 'text') { renderAnnotations(); return; }
    var item = document.querySelector('.annotation-item[data-ann-id="' + ann.id + '"]');
    if (!item) { renderAnnotations(); return; }
    var styledEl = item.querySelector('[contenteditable], span');
    if (!styledEl) { renderAnnotations(); return; }
    styledEl.style.fontSize = (ann.fontSize || 12) + 'px';
    styledEl.style.fontWeight = ann.fontWeight || 'normal';
    styledEl.style.fontStyle = ann.fontStyle || 'normal';
    styledEl.style.color = ann.color || '#2C2A26';
    // Re-fit box to the (possibly newly-measured) content
    fitTextAnnotationBoxToContent(ann, styledEl);
  }

  // Resize a text annotation's bounding box to fit its content, keeping
  // the visual center fixed (like Photoshop's point-type tool). Reads
  // the rendered size from the live element via scrollWidth/scrollHeight.
  function fitTextAnnotationBoxToContent(ann, el) {
    if (!el) return;
    // Measure the actual rendered content. Use a temporary span when the
    // element is contenteditable (which may include caret-only states
    // that throw off scrollWidth).
    var measuredW, measuredH;
    try {
      // Wait for layout to settle by reading scroll size directly.
      measuredW = el.scrollWidth;
      measuredH = el.scrollHeight;
    } catch (err) {
      return;
    }
    var padX = 12;  // horizontal breathing room
    var padY = 4;   // vertical breathing room
    var newW = Math.max(20, measuredW + padX);
    var newH = Math.max(16, measuredH + padY);
    // Keep visual center fixed
    var cx = ann.x + ann.w / 2;
    var cy = ann.y + ann.h / 2;
    ann.w = newW;
    ann.h = newH;
    ann.x = cx - newW / 2;
    ann.y = cy - newH / 2;
    // Update the actual item & selection overlay positions in place
    var item = document.querySelector('.annotation-item[data-ann-id="' + ann.id + '"]');
    if (item) {
      item.style.left = ann.x + 'px';
      item.style.top = ann.y + 'px';
      item.style.width = ann.w + 'px';
      item.style.height = ann.h + 'px';
    }
    var sel = document.querySelector('.annotation-selection[data-ann-id="' + ann.id + '"]');
    if (sel) {
      sel.style.left = ann.x + 'px';
      sel.style.top = ann.y + 'px';
      sel.style.width = ann.w + 'px';
      sel.style.height = ann.h + 'px';
    }
    // Reposition toolbar to follow the new bottom edge
    var layer = document.getElementById('annotationLayer');
    var tb = layer && layer.querySelector('.annotation-toolbar');
    if (tb) {
      tb.style.left = (ann.x + ann.w / 2) + 'px';
      tb.style.top = (ann.y + ann.h + 18) + 'px';
    }
  }

  // ----- Stroke width (for brace, ellipse) -----
  function addStrokeWidthControl(tb, ann) {
    var label = document.createElement('span');
    label.className = 'ann-tb-label';
    label.textContent = t('ann.stroke');
    tb.appendChild(label);

    var sel = document.createElement('select');
    sel.className = 'ann-tb-select';
    sel.title = 'Stroke width';
    var widths = [0.5, 0.8, 1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6];
    var current = ann.strokeWidth || 1.2;
    for (var i = 0; i < widths.length; i++) {
      var opt = document.createElement('option');
      opt.value = widths[i];
      opt.textContent = widths[i] + 'px';
      if (Math.abs(widths[i] - current) < 0.05) opt.selected = true;
      sel.appendChild(opt);
    }
    sel.addEventListener('change', function() {
      ann.strokeWidth = parseFloat(sel.value) || 1.2;
      snapshot();
      renderAnnotations();
    });
    tb.appendChild(sel);
  }

  // ----- Color picker (for stroke / fill / text color) -----
  // field: which property on `ann` to set ('color' for stroke/text,
  //        'fill' for ellipse fill).
  // allowNone: a string sentinel value when "no color" is allowed
  //            (currently only 'none' for fill); pass null otherwise.
  function addColorControl(tb, ann, field, allowNone) {
    var label = document.createElement('span');
    label.className = 'ann-tb-label';
    label.textContent = (field === 'fill') ? 'Fill' : 'Color';
    tb.appendChild(label);

    // Preset swatches
    var presets = ['#2C2A26', '#B5471F', '#3C6E47', '#205070', '#7B377F', '#8A6800'];
    if (allowNone === 'none') presets.unshift('none');

    for (var i = 0; i < presets.length; i++) {
      (function(color) {
        var sw = document.createElement('div');
        sw.className = 'ann-tb-color' + (color === 'none' ? ' no-fill' : '');
        sw.title = (color === 'none') ? 'No fill' : color;
        var inner = document.createElement('div');
        inner.className = 'swatch';
        if (color !== 'none') inner.style.background = color;
        sw.appendChild(inner);
        // Highlight current
        if ((ann[field] || (field === 'fill' ? 'none' : '#2C2A26')) === color) {
          sw.style.borderColor = 'var(--accent)';
          sw.style.borderWidth = '2px';
        }
        sw.addEventListener('mousedown', function(e) {
          // Don't blur the editable while toolbar is being clicked
          e.preventDefault();
          e.stopPropagation();
        });
        sw.addEventListener('click', function(e) {
          e.stopPropagation();
          ann[field] = color;
          snapshot();
          if (ann.type === 'text' && field === 'color') {
            applyTextStyleLive(ann);
            // also update which swatch is highlighted
            renderToolbarOnly(ann.id);
          } else {
            renderAnnotations();
          }
        });
        tb.appendChild(sw);
      })(presets[i]);
    }

    // Custom-color picker (native <input type="color">). The picker
    // opens a system-level popup; while it's open, the user clicks
    // around in the picker and we need to update the annotation live
    // WITHOUT rebuilding the toolbar (which would destroy the <input>
    // element and abort the picker).
    var custom = document.createElement('div');
    custom.className = 'ann-tb-color';
    custom.title = 'Custom color';
    custom.style.background =
      'conic-gradient(from 0deg, red, yellow, lime, cyan, blue, magenta, red)';
    var pickerInput = document.createElement('input');
    pickerInput.type = 'color';
    var cur = ann[field];
    if (cur && cur !== 'none' && /^#[0-9a-f]{6}$/i.test(cur)) pickerInput.value = cur;
    else pickerInput.value = '#2c2a26';
    // input event fires continuously as the user drags in the picker.
    // We must update the annotation visually but NOT rebuild the toolbar
    // (which would tear down this very <input>). So instead of calling
    // renderAnnotations(), patch just the annotation item in place.
    pickerInput.addEventListener('input', function() {
      ann[field] = pickerInput.value;
      if (ann.type === 'text' && field === 'color') {
        applyTextStyleLive(ann);
      } else {
        patchAnnotationItem(ann.id);
      }
    });
    pickerInput.addEventListener('change', function() {
      ann[field] = pickerInput.value;
      snapshot();
      if (ann.type === 'text' && field === 'color') {
        applyTextStyleLive(ann);
        renderToolbarOnly(ann.id);
      } else {
        // Final commit — now safe to rebuild
        renderAnnotations();
      }
    });
    custom.appendChild(pickerInput);
    custom.addEventListener('mousedown', function(e) { e.stopPropagation(); });
    custom.addEventListener('click', function(e) {
      e.stopPropagation();
      pickerInput.click();
    });
    tb.appendChild(custom);
  }

  // Re-render just one annotation item's visuals (not the whole layer).
  // Used during live updates (e.g. color picker drag) so we don't tear
  // down the toolbar / its open <input type="color"> popup.
  function patchAnnotationItem(id) {
    var ann = getAnnotation(id);
    if (!ann) return;
    var item = document.querySelector('.annotation-item[data-ann-id="' + id + '"]');
    if (!item) return;
    // Replace the .ann-content child
    var newItem = buildAnnotationDom(ann);
    item.parentNode.replaceChild(newItem, item);
  }

  // Rebuild just the toolbar (e.g. to update which swatch is highlighted)
  // without touching the annotation item itself. Safe to call while the
  // user is editing a text annotation — the contenteditable element is
  // separate from the toolbar.
  function renderToolbarOnly(id) {
    var ann = getAnnotation(id);
    if (!ann) return;
    var layer = document.getElementById('annotationLayer');
    if (!layer) return;
    var oldTb = layer.querySelector('.annotation-toolbar');
    if (oldTb) oldTb.remove();
    var tb = buildAnnotationToolbarDom(ann);
    if (tb) layer.appendChild(tb);
  }

  function buildAnnotationDom(ann) {
    var item = document.createElement('div');
    item.className = 'annotation-item type-' + ann.type;
    if (editingAnnotationId === ann.id) item.classList.add('editing');
    item.setAttribute('data-ann-id', ann.id);
    item.style.left = ann.x + 'px';
    item.style.top = ann.y + 'px';
    item.style.width = ann.w + 'px';
    item.style.height = ann.h + 'px';
    item.style.transform = 'rotate(' + (ann.rotation || 0) + 'deg)';

    var content = document.createElement('div');
    content.className = 'ann-content';

    if (ann.type === 'text') {
      if (editingAnnotationId === ann.id) {
        var editable = document.createElement('div');
        editable.contentEditable = 'true';
        editable.innerHTML = ann.text || '';
        editable.style.fontSize = (ann.fontSize || 12) + 'px';
        editable.style.fontWeight = ann.fontWeight || 'normal';
        editable.style.fontStyle = ann.fontStyle || 'normal';
        editable.style.color = ann.color || '#2C2A26';
        editable.addEventListener('keydown', function(e) {
          if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); stopEditingAnnotation(true); }
          else if (e.key === 'Escape') { e.preventDefault(); stopEditingAnnotation(false); }
        });
        // Sync the live text to ann.text on every input so that any code
        // path that re-reads ann.text (e.g. toolbar buttons calling
        // renderAnnotations) sees the latest content. Without this, typing
        // then clicking a toolbar button would lose the typed text.
        // Also resize the bounding box to fit the text — like Photoshop's
        // point-type tool, the box hugs the content as you type.
        editable.addEventListener('input', function() {
          ann.text = sanitizeRichHtml(editable.innerHTML) || '';
          fitTextAnnotationBoxToContent(ann, editable);
        });
        editable.addEventListener('blur', function() {
          // delay so click on selection handle doesn't blur first
          setTimeout(function() {
            if (editingAnnotationId === ann.id) stopEditingAnnotation(true);
          }, 50);
        });
        content.appendChild(editable);
      } else {
        var span = document.createElement('span');
        span.innerHTML = ann.text || '';
        span.style.fontSize = (ann.fontSize || 12) + 'px';
        span.style.fontWeight = ann.fontWeight || 'normal';
        span.style.fontStyle = ann.fontStyle || 'normal';
        span.style.color = ann.color || '#2C2A26';
        content.appendChild(span);
      }
    } else if (ann.type === 'brace') {
      // Render a curly brace as an SVG that fills the box
      content.innerHTML = svgBraceMarkup(ann.w, ann.h, ann.color || '#2C2A26',
                                          ann.strokeWidth || 1.2,
                                          ann.direction || 'left');
    } else if (ann.type === 'ellipse') {
      content.innerHTML = svgEllipseMarkup(ann.w, ann.h, ann.color || '#2C2A26',
                                            ann.strokeWidth || 1.2, ann.fill || 'none');
    } else if (ann.type === 'rectangle') {
      content.innerHTML = svgRectangleMarkup(ann.w, ann.h, ann.color || '#2C2A26',
                                              ann.strokeWidth || 1.2, ann.fill || 'none');
    } else if (ann.type === 'arrow' || ann.type === 'line') {
      // Endpoint-model. The wrapper div is the bbox. We re-derive the bbox
      // each render from the endpoints so the bbox always tightly bounds
      // the line. Then we draw the SVG inside that bbox in local coords.
      syncEndpointBBox(ann);
      item.style.left = ann.x + 'px';
      item.style.top = ann.y + 'px';
      item.style.width = ann.w + 'px';
      item.style.height = ann.h + 'px';
      item.style.transform = '';   // no rotation field for endpoint types
      // local-space endpoints (relative to bbox top-left)
      var lx1 = ann.x1 - ann.x, ly1 = ann.y1 - ann.y;
      var lx2 = ann.x2 - ann.x, ly2 = ann.y2 - ann.y;
      content.innerHTML = (ann.type === 'arrow')
        ? svgArrowMarkup(ann.w, ann.h, lx1, ly1, lx2, ly2,
                          ann.color || '#2C2A26', ann.strokeWidth || 1.2,
                          !!ann.arrowStart, !!ann.arrowEnd,
                          ann.curvature || 0, ann.pathStyle || 'straight',
                          ann.stepDirection || 'auto')
        : svgLineMarkup(ann.w, ann.h, lx1, ly1, lx2, ly2,
                         ann.color || '#2C2A26', ann.strokeWidth || 1.2,
                         ann.lineStyle || 'solid',
                         ann.curvature || 0, ann.pathStyle || 'straight',
                         ann.stepDirection || 'auto');
    }

    item.appendChild(content);
    return item;
  }

  // Recompute the bounding box (x, y, w, h) for an endpoint-model
  // annotation from its endpoints. Adds a small margin so arrowheads /
  // strokes don't get clipped at the edge.
  function syncEndpointBBox(ann) {
    var margin = Math.max(12, (ann.strokeWidth || 1.2) * 6);
    // For curved arrows the bulge extends perpendicular to the line, so
    // give extra margin there.
    if (ann.type === 'arrow' && Math.abs(ann.curvature || 0) > 0) {
      margin = Math.max(margin, Math.abs(ann.curvature) + 12);
    }
    var minX = Math.min(ann.x1, ann.x2) - margin;
    var minY = Math.min(ann.y1, ann.y2) - margin;
    var maxX = Math.max(ann.x1, ann.x2) + margin;
    var maxY = Math.max(ann.y1, ann.y2) + margin;
    ann.x = minX;
    ann.y = minY;
    ann.w = maxX - minX;
    ann.h = maxY - minY;
  }

