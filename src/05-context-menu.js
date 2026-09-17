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
    // The argument position, shown and not judged -- see argumentPositionOf.
    // A hint row rather than an item: it is a fact about this node, not a
    // toggle, and the head named in it is user text and escaped as such.
    var argPos = argumentPositionOf(id);
    if (argPos) {
      menuHtml += '<div class="menu-dropdown-hint">' +
        t('nodemenu.argpos.' + argPos.kind, { head: escapeXml(argPos.head) }) + '</div>';
    }
    // WHAT THIS MENU IS FOR. Every entry here SHOWS a relation the tree already
    // determines — what this node c-commands, what its governing category is —
    // or changes how it looks. Nothing here says what a node IS: a mark the
    // checks read is an annotation, and annotations are made in the node popup,
    // where the nominal type and the referential index are. The scope-bearing
    // mark sat here for one version and read as the odd one out, which it was.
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

