  // Right-click context menu for a tree node. Currently offers toggling the
  // c-command domain display (locks/unlocks this node as the probe). Built on
  // the same .menu-dropdown machinery as the menubar menus.
  function showNodeContextMenu(id, clientX, clientY) {
    if (typeof closeActiveMenu === 'function') closeActiveMenu();
    var dropdown = document.createElement('div');
    dropdown.className = 'menu-dropdown';
    dropdown.style.minWidth = '200px';
    var isProbe = (ccommandProbeId === id);
    var menuHtml =
      '<div class="menu-dropdown-item" data-action="toggle-ccommand">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (isProbe ? '✓' : '') + '</span>' +
          (isProbe ? t('nodemenu.ccommand.hide') : t('nodemenu.ccommand.show')) +
        '</span>' +
      '</div>';
    // Offered only where the notion is settled — a head or a bar level — the
    // same way the binding-domain entry is offered only for nodes that have one.
    var isMProbe = (mcommandProbeId === id);
    if (mcommandProbeEligible(id)) {
      menuHtml +=
        '<div class="menu-dropdown-item" data-action="toggle-mcommand">' +
          '<span class="label-with-check">' +
            '<span class="check">' + (isMProbe ? '✓' : '') + '</span>' +
            (isMProbe ? t('nodemenu.mcommand.hide') : t('nodemenu.mcommand.show')) +
          '</span>' +
        '</div>';
    }
    // Binding-domain option only for anaphors / pronouns (the nodes for which
    // a governing category is a meaningful notion).
    if (gcEligible(id)) {
      var isGcProbe = (gcProbeId === id);
      menuHtml +=
        '<div class="menu-dropdown-item" data-action="toggle-gcdomain">' +
          '<span class="label-with-check">' +
            '<span class="check">' + (isGcProbe ? '✓' : '') + '</span>' +
            (isGcProbe ? t('nodemenu.gcdomain.hide')
                       : (isProProbe(id)
                            ? t('nodemenu.gcdomain.show.pro')
                            : t(bindingDomainMode === 'simple' ? 'nodemenu.gcdomain.show.simple'
                                                               : 'nodemenu.gcdomain.show.gc'))) +
          '</span>' +
        '</div>';
    }
    // A SCOPE-BEARING OPERATOR — a quantifier, a negation, a focus particle —
    // is a fact about the word, not about the shape, so it is marked the way a
    // nominal is typed: by the reader. The Beck-effect check reads the mark.
    var isOp = !!(nodes[id] && nodes[id].scopeBearing);
    menuHtml +=
      '<div class="menu-dropdown-item" data-action="toggle-operator">' +
        '<span class="label-with-check">' +
          '<span class="check">' + (isOp ? '\u2713' : '') + '</span>' +
          t(isOp ? 'nodemenu.operator.unmark' : 'nodemenu.operator.mark') +
        '</span>' +
      '</div>';
    // Colour applies to the whole selection when this node is part of it, so a
    // teacher can mark a constituent in one action rather than node by node.
    var colorTargets = (selectedIds.indexOf(id) >= 0 && selectedIds.length > 1)
      ? selectedIds.slice() : [id];
    function swatchRow(field) {
      var row = '<div class="node-color-row" data-field="' + field + '">' +
        '<span class="node-color-caption">' +
          t(field === 'label' ? 'nodemenu.color.label' : 'nodemenu.color.word') +
        '</span>';
      row += '<span class="node-color-chip is-default" data-color="" title="' +
             t('nodemenu.color.default') + '"></span>';
      for (var ci = 0; ci < NODE_COLORS.length; ci++) {
        row += '<span class="node-color-chip" data-color="' + NODE_COLORS[ci] +
               '" style="background:' + NODE_COLORS[ci] + ';"></span>';
      }
      return row + '</div>';
    }
    menuHtml += '<div class="menu-dropdown-divider"></div>' +
                swatchRow('label') + swatchRow('word');

    dropdown.innerHTML = menuHtml;
    document.body.appendChild(dropdown);
    activeMenu = dropdown;
    // Position at the cursor, clamped to the viewport.
    var mw = dropdown.offsetWidth || 200;
    var mh = dropdown.offsetHeight || 40;
    var left = clientX;
    var top = clientY;
    if (left + mw > window.innerWidth - 8) left = window.innerWidth - mw - 8;
    if (top + mh > window.innerHeight - 8) top = window.innerHeight - mh - 8;
    dropdown.style.left = Math.max(8, left) + 'px';
    dropdown.style.top = Math.max(8, top) + 'px';

    dropdown.addEventListener('click', function(ev) {
      var act = ev.target.closest('[data-action="toggle-ccommand"]');
      if (act) {
        closeActiveMenu();
        setCcommandProbe(isProbe ? null : id);
        return;
      }
      var actM = ev.target.closest('[data-action="toggle-mcommand"]');
      if (actM) {
        closeActiveMenu();
        setMcommandProbe(isMProbe ? null : id);
        return;
      }
      var chip = ev.target.closest('.node-color-chip');
      if (chip) {
        var field = chip.closest('[data-field]').getAttribute('data-field');
        var value = chip.getAttribute('data-color') || null;
        setNodeColor(colorTargets, field, value);
        closeActiveMenu();
        return;
      }
      var actOp = ev.target.closest('[data-action="toggle-operator"]');
      if (actOp) {
        closeActiveMenu();
        if (nodes[id]) {
          if (nodes[id].scopeBearing) delete nodes[id].scopeBearing;
          else nodes[id].scopeBearing = true;
          snapshot();
          render();
        }
        return;
      }
      var actGc = ev.target.closest('[data-action="toggle-gcdomain"]');
      if (actGc) {
        closeActiveMenu();
        setGcProbe(gcProbeId === id ? null : id);
        return;
      }
    });
    dropdown.addEventListener('mousedown', function(ev) { ev.stopPropagation(); });
    dropdown.addEventListener('contextmenu', function(ev) { ev.preventDefault(); });
  }

