  // Special-lexicon editor dialog. Lets the user view/add/remove the word
  // lists that drive theory-sensitive judgements (currently: non-finite T).
  // Reuses the dialog-box visual shell.
  // Help dialog. Reuses the master-detail shell of Theory settings so the two
  // read as one family. Content is data, not markup: each section is an i18n
  // key pair, and the shortcut table is generated from a list, so keeping it
  // truthful means editing one array rather than hunting through prose.
  // Shortcut display adapts to the platform. The handlers accept
  // e.metaKey || e.ctrlKey, so Cmd and Ctrl both work everywhere; only the
  // LABEL differs, and showing the wrong one is what misleads people.
  function isMacPlatform() {
    var p = (navigator.userAgentData && navigator.userAgentData.platform) ||
            navigator.platform || navigator.userAgent || '';
    return /Mac|iPhone|iPad|iPod/i.test(p);
  }
  // Spec syntax: 'Mod+N', 'Mod+Shift+P', or a literal like 'Esc'. A key whose
  // own name is a plus is written 'Plus', since the separator is also '+'.
  //
  // Returns the KEYS as a list rather than a joined string. Joining them with
  // '+' made 'Mod++' — zoom in — read as Ctrl followed by two mystery
  // characters, when what it means is Ctrl and the plus key. Rendering each
  // key in its own box and putting the separator between boxes says that
  // without relying on a character that is doing two jobs at once.
  function shortcutKeys(spec) {
    var mac = isMacPlatform();
    var parts = String(spec).split('+');
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var k = parts[i];
      if (k === '') continue;                       // from a literal '+' in the spec
      if (k === 'Mod') out.push(mac ? '\u2318' : 'Ctrl');
      // Shift is spelled out on Windows and Linux, where the arrow glyph is
      // not a convention people read; on a Mac it is.
      else if (k === 'Shift') out.push(mac ? '\u21e7' : 'Shift');
      // Alt is Option on a Mac and is written with its glyph there; elsewhere
      // the word is what the keyboard says.
      else if (k === 'Alt') out.push(mac ? '\u2325' : 'Alt');
      else if (k === 'Plus') out.push('+');
      else if (k === 'Minus') out.push('\u2212');
      else out.push(k);
    }
    return out;
  }

  // The same shortcut as a compact string, for the menu rows, where a line of
  // boxes would be heavier than the item it annotates. Menus never show a key
  // whose name is a plus, so joining on '+' is unambiguous there.
  function fmtShortcut(spec) {
    var keys = shortcutKeys(spec);
    return isMacPlatform() ? keys.join('') : keys.join('+');
  }

  var HELP_SECTIONS = [
    { key: 'start',  title: 'help.start.title',  body: 'help.start.body', accordion: true },
    { key: 'keys',   title: 'help.keys.title',   shortcuts: true          },
    { key: 'about',  title: 'help.about.title',  body: 'help.about.body'  }
  ];
  // Only shortcuts that are actually bound. Grouped: [group i18n key, rows]
  var HELP_SHORTCUTS = [
    ['help.keys.build', [
      ['N', 'help.k.node'], ['M', 'help.k.merge'], ['Shift+M', 'help.k.quickmerge'],
      ['P', 'help.k.project'], ['Mod+Shift+P', 'help.k.project'],
      ['1 – 9', 'help.k.stashpick']
    ]],
    ['help.keys.view', [
      ['Mod+Plus', 'help.k.zin'], ['Mod+Minus', 'help.k.zout'],
      ['Mod+1', 'help.k.zfit'], ['Mod+0', 'help.k.zreset'],
      ['Mod+Wheel', 'help.k.zwheel'], ['Space+Drag', 'help.k.pan']
    ]],
    ['help.keys.file', [
      ['Mod+Alt+N', 'help.k.new'], ['Mod+O', 'help.k.open'], ['Mod+S', 'help.k.save'],
      ['Mod+\u2190', 'help.k.prevFile'], ['Mod+\u2192', 'help.k.nextFile']
    ]],
    ['help.keys.edit', [
      ['Mod+Z', 'help.k.undo'], ['Mod+Y', 'help.k.redo'],
      ['Mod+C', 'help.k.copy'], ['Mod+V', 'help.k.paste'],
      ['Delete', 'help.k.delete'], ['Alt+T', 'help.k.triangle'],
      ['Tab', 'help.k.tabFields'], ['Tab', 'help.k.tabCandidates']
    ]],
    ['help.keys.present', [
      ['Mod+P', 'help.k.present'], ['Esc', 'help.k.exit'],
      ['\u2192', 'help.k.next'], ['\u2190', 'help.k.prev'],
      ['Space', 'help.k.autoplay'], ['P', 'help.k.autoplay'],
      ['R', 'help.k.restart'], ['M', 'help.k.replay']
    ]]
  ];

  function showHelpDialog() {
    var selectedKey = HELP_SECTIONS[0].key;
    function esc(x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

    var overlay = document.createElement('div');
    overlay.className = 'dialog-overlay';
    overlay.innerHTML =
      '<div class="dialog-box" style="max-width:780px;width:min(780px,94vw);">' +
        '<div class="dialog-head">' +
          '<span class="dialog-title">' + t('help.title') + '</span>' +
          '<button type="button" class="dialog-close" data-role="close">\u00d7</button>' +
        '</div>' +
        '<div style="display:flex;height:min(460px,64vh);border-top:1px solid var(--line,#e6e1d8);">' +
          '<div style="width:190px;flex:none;border-right:1px solid var(--line,#e6e1d8);overflow:auto;padding:10px 8px;" data-role="nav"></div>' +
          '<div data-role="detail" style="flex:1;overflow:auto;padding:18px 20px;font-family:var(--doc-face);line-height:var(--doc-leading);font-size:var(--doc-size);"></div>' +
        '</div>' +
        '<div class="dialog-foot" style="justify-content:space-between;">' +
          // A reader on the website has no other way of telling which build
          // they are on, and a bug report without it cannot be placed.
          '<span style="font-size:12px;color:var(--ink-faint);">' +
            'Syntax Builder ' + RELEASE_VERSION + ' (build ' + BUILD_VERSION.replace(/^v/, '') + ')' +
          '</span>' +
          '<button type="button" class="dialog-btn" data-role="close2">' + t('lexicon.close') + '</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);

    var navBox = overlay.querySelector('[data-role="nav"]');
    var detailBox = overlay.querySelector('[data-role="detail"]');

    function renderNav() {
      navBox.innerHTML = HELP_SECTIONS.map(function(sec) {
        var on = (sec.key === selectedKey);
        return '<button type="button" data-navkey="' + sec.key + '" ' +
          'style="display:block;width:100%;text-align:left;border:none;cursor:pointer;font-family:inherit;' +
          'border-radius:6px;padding:8px 10px;font-size:13px;margin-bottom:2px;' +
          'background:' + (on ? 'var(--ink,#2c2a26)' : 'transparent') + ';' +
          'color:' + (on ? '#fff' : 'var(--ink,#2c2a26)') + ';">' +
          esc(t(sec.title)) + '</button>';
      }).join('');
    }
    function shortcutTable() {
      return HELP_SHORTCUTS.map(function(grp, gi) {
        // Group heading: bold + ink, with a hairline under it. The muted
        // small-caps style used elsewhere relies on text-transform:uppercase,
        // which does nothing to Chinese — there it left the heading looking
        // WEAKER than the rows beneath it.
        return '<div style="font-weight:700;font-size:12.5px;color:var(--ink,#2c2a26);' +
               'margin:' + (gi === 0 ? '2px' : '18px') + ' 0 7px;padding-bottom:4px;letter-spacing:.03em;' +
               'border-bottom:1px solid var(--line,#e6e1d8);">' + esc(t(grp[0])) + '</div>' +
          grp[1].map(function(r) {
            return '<div style="display:flex;gap:14px;padding:3px 0;">' +
              '<span style="flex:none;min-width:118px;display:flex;align-items:center;gap:3px;">' +
                shortcutKeys(r[0]).map(function(k, ki) {
                  return (ki ? '<span style="color:var(--ink-faint,#a9a294);font-size:11px;">+</span>' : '') +
                    '<span style="display:inline-block;padding:1px 5px;border:1px solid var(--line,#e6e1d8);' +
                    'border-radius:3px;background:var(--bg-canvas,#fefdfb);font-family:ui-monospace,Menlo,monospace;' +
                    'font-size:11.5px;line-height:1.5;">' + esc(k) + '</span>';
                }).join('') +
              '</span>' +
              '<span>' + esc(t(r[1])) + '</span>' +
            '</div>';
          }).join('');
      }).join('');
    }
  // GETTING STARTED IS A LIST OF TOPICS, and a reader who wants one of them
  // should not have to read the other eight. It grew from five paragraphs to
  // nine when the checks, the importer and the theory settings were finally
  // written up, and at nine it reads as a wall.
  //
  // The sections are taken from the body itself: every paragraph already opens
  // with its topic in bold, in all four languages, so that bold run is the
  // drawer title and the rest is what the drawer holds. The alternative was a
  // second set of i18n keys, a title and a body per section, which at four
  // languages would have meant rewriting three more Getting started texts to
  // add a piece of UI. A paragraph that does NOT open with a bold run is
  // rendered plainly and uncollapsed, so a translation that stops following
  // the convention loses the drawer rather than the text.
  //
  // Every drawer starts shut. The reason for having them is that nine topics
  // at once is what the reader complained about, and a list of nine headings
  // is the thing that fixes it.
    var openHelpStep = {};
    // Shared by every section that declares itself an accordion; the drawer
    // state is keyed by section so the third drawer of one does not open the
    // third drawer of another.
    function startAccordion(bodyKey, sectionKey) {
      var wrap = document.createElement('div');
      wrap.innerHTML = t(bodyKey);
      var ps = wrap.querySelectorAll('p');
      var html = '';
      for (var i = 0; i < ps.length; i++) {
        var para = ps[i];
        var lead = para.firstElementChild;
        if (!lead || lead.tagName !== 'B' || para.firstChild !== lead) {
          html += '<div style="margin:6px 0;">' + para.innerHTML + '</div>';
          continue;
        }
        // The title reads as a heading, so it sheds the full stop it carried
        // as the opening words of a sentence.
        var title = lead.textContent.replace(/[\u3002.]\s*$/, '');
        lead.parentNode.removeChild(lead);
        var stepKey = sectionKey + ':' + i;
        var open = !!openHelpStep[stepKey];
        html +=
          '<div style="border-bottom:1px solid var(--line,#e6e1d8);">' +
            '<button type="button" data-helpstep="' + stepKey + '" ' +
              'style="display:flex;align-items:center;gap:7px;width:100%;text-align:left;' +
              'border:none;background:transparent;cursor:pointer;font-family:inherit;' +
              'font-size:13px;font-weight:700;color:var(--ink,#2c2a26);padding:9px 2px;">' +
              '<span style="display:inline-block;font-size:9px;color:var(--ink-faint,#a9a294);' +
              'transition:transform var(--ease-control,0.12s ease);' +
              'transform:rotate(' + (open ? 90 : 0) + 'deg);">\u25b8</span>' +
              esc(title) +
            '</button>' +
            '<div style="padding:0 2px 11px 20px;' + (open ? '' : 'display:none;') + '">' +
              para.innerHTML +
            '</div>' +
          '</div>';
      }
      return html;
    }
    function renderDetail() {
      var sec = null;
      for (var i = 0; i < HELP_SECTIONS.length; i++) if (HELP_SECTIONS[i].key === selectedKey) sec = HELP_SECTIONS[i];
      if (!sec) { detailBox.innerHTML = ''; return; }
      var html = '<div style="font-weight:600;font-size:15px;margin-bottom:10px;">' + esc(t(sec.title)) + '</div>';
      html += sec.shortcuts ? shortcutTable()
            : sec.accordion ? startAccordion(sec.body, sec.key)
            : t(sec.body);
      detailBox.innerHTML = html;
      detailBox.scrollTop = 0;
    }
    overlay.addEventListener('click', function(ev) {
      var step = ev.target.closest('[data-helpstep]');
      if (step) {
        var sk = step.getAttribute('data-helpstep');
        var keep = detailBox.scrollTop;   // opening a drawer is not navigation
        openHelpStep[sk] = !openHelpStep[sk];
        renderDetail();
        detailBox.scrollTop = keep;
        return;
      }
      var nav = ev.target.closest('[data-navkey]');
      if (nav) { selectedKey = nav.getAttribute('data-navkey'); renderNav(); renderDetail(); }
    });
    function closeDlg() { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }
    overlay.querySelector('[data-role="close"]').addEventListener('click', closeDlg);
    overlay.querySelector('[data-role="close2"]').addEventListener('click', closeDlg);
    overlay.addEventListener('mousedown', function(e) { if (e.target === overlay) closeDlg(); });
    renderNav(); renderDetail();
  }

  // Theory-settings dialog: master-detail. Left = searchable, grouped nav
  // built from LEXICON_CATEGORIES; right = the selected category's editor.
  // Scales to many categories without the dialog turning into a long scroll.
  // PREFERENCES — settings about the PROGRAM, kept apart from Theory settings,
  // which are settings about the GRAMMAR. The line between them is that
  // nothing reachable from here can change what a tree is judged to violate.
  //
  // What is NOT here: the trace style, the spacing, the arrow defaults, and
  // the rest of the View and Tree menus. Those are adjusted while drawing a
  // particular tree, and a setting reached ten times an hour does not belong
  // behind a dialog. The test is whether a reader sets it once and forgets it.
  // Reusable swatch row, shared by this dialog and Preferences so the two
  // cannot drift on which colours exist or how clearing one is offered.
  // Shared by Preferences and by the per-tree defaults, so the two cannot drift
  // on which colours exist, how the default is cleared, or whether a colour
  // outside the presets can be chosen at all.
  function colorSwatchRow(field, current, captionKey) {
    var cur = normalizeHexColor(current);
    var isPreset = cur !== null && NODE_COLORS.indexOf(cur) >= 0;
    var html = '<div class="node-color-row" data-field="' + field + '" style="padding:4px 0;">' +
      '<span class="node-color-caption" style="width:56px;">' + t(captionKey) + '</span>' +
      '<span class="node-color-chip is-default' + (cur ? '' : ' is-on') +
        '" data-color="" title="' + t('nodemenu.color.default') + '"></span>';
    for (var ci = 0; ci < NODE_COLORS.length; ci++) {
      html += '<span class="node-color-chip' + (cur === NODE_COLORS[ci] ? ' is-on' : '') +
              '" data-color="' + NODE_COLORS[ci] + '" style="background:' + NODE_COLORS[ci] + ';"></span>';
    }
    // The wheel sits at the end of the row and doubles as the indicator for a
    // colour that is not one of the presets: it shows that colour and carries
    // the selected outline, so the row can always say what is currently set.
    html += '<span class="node-color-wheel' + (cur && !isPreset ? ' is-on' : '') +
            '" title="' + t('fmt.color.custom') + '">' +
              '<input type="color" data-role="wheel" value="' + (cur || '#2c2a26') + '">' +
            '</span>';
    return html + '</div>';
  }

  // MOVES THE SELECTED MARK WITHOUT REDRAWING THE ROW. The row cannot be
  // rebuilt while the wheel is in use — that destroys the input being dragged —
  // but leaving the mark where it was told the reader they had chosen nothing.
  // Classes are moved instead, which touches no element the pointer is inside.
  function markRowSelection(row, value) {
    if (!row) return;
    var v = normalizeHexColor(value);
    var chips = row.querySelectorAll('.node-color-chip');
    for (var i = 0; i < chips.length; i++) {
      // Normalised on both sides: a colour written by an older build, or typed
      // into a file by hand, can be in either case.
      var c = normalizeHexColor(chips[i].getAttribute('data-color'));
      chips[i].classList.toggle('is-on', c === v);
    }
    var wheel = row.querySelector('.node-color-wheel');
    if (wheel) {
      // The wheel is the mark for anything that is not one of the presets, so
      // a reader can always see that a colour is set and which one.
      wheel.classList.toggle('is-on', !!v && NODE_COLORS.indexOf(v) < 0);
    }
  }

  // WHICH ANNOTATIONS TO CLEAR. A checklist rather than one sweep: a teacher
  // making an exercise wants the indices gone and the colors kept, or the
  // other way round. Movement chains are not offered, see
  // clearAnnotationsAcrossTree.
  function showClearAnnotationsDialog() {
    var kinds = ['refIndex', 'nominalType', 'scopeBearing', 'colors', 'notes'];
    var overlay = document.createElement('div');
    overlay.className = 'dialog-overlay';
    overlay.innerHTML =
      '<div class="dialog-box dialog-ui" style="max-width:420px;width:min(420px,94vw);">' +
        '<div class="dialog-head">' +
          '<span class="dialog-title">' + t('edit.clear.title') + '</span>' +
          '<button type="button" class="dialog-close" data-role="close">\u00d7</button>' +
        '</div>' +
        '<div class="dialog-body" style="padding:var(--sp-4) var(--sp-6);display:flex;flex-direction:column;gap:var(--sp-3);">' +
          kinds.map(function (k) {
            return '<label style="display:flex;align-items:center;gap:var(--sp-3);cursor:pointer;">' +
              '<input type="checkbox" data-kind="' + k + '" checked>' +
              '<span>' + t('edit.clear.' + k) + '</span></label>';
          }).join('') +
        '</div>' +
        '<div class="dialog-foot">' +
          '<button type="button" class="dialog-btn" data-role="cancel">' + t('edit.clear.cancel') + '</button>' +
          '<button type="button" class="dialog-btn primary" data-role="apply">' + t('edit.clear.apply') + '</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);
    function closeDlg() { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }
    overlay.querySelector('[data-role="close"]').addEventListener('click', closeDlg);
    overlay.querySelector('[data-role="cancel"]').addEventListener('click', closeDlg);
    overlay.addEventListener('mousedown', function (e) { if (e.target === overlay) closeDlg(); });
    overlay.querySelector('[data-role="apply"]').addEventListener('click', function () {
      var chosen = {};
      var boxes = overlay.querySelectorAll('input[data-kind]');
      for (var i = 0; i < boxes.length; i++) if (boxes[i].checked) chosen[boxes[i].getAttribute('data-kind')] = true;
      closeDlg();
      var n = clearAnnotationsAcrossTree(chosen);
      showNotice(t('edit.clear.done', { n: n }));
    });
  }

  function showPreferencesDialog() {
    function esc(x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
    var resetArmed = null;   // which group is armed, if any

    var PREF_PANES = [
      { key: 'appearance', name: 'prefs.appearance' },
      { key: 'newdoc',     name: 'prefs.newDocColors' },
      { key: 'interface',  name: 'prefs.interface' },
      { key: 'features',   name: 'prefs.features' },
      { key: 'reset',      name: 'prefs.reset' }
    ];
    var selectedPane = PREF_PANES[0].key;

    var overlay = document.createElement('div');
    overlay.className = 'dialog-overlay';
    overlay.innerHTML =
      '<div class="dialog-box" style="max-width:640px;width:min(640px,94vw);">' +
        '<div class="dialog-head">' +
          '<span class="dialog-title">' + t('prefs.title') + '</span>' +
          '<button type="button" class="dialog-close" data-role="close">\u00d7</button>' +
        '</div>' +
        '<div style="display:flex;height:min(360px,58vh);border-top:1px solid var(--line);">' +
          '<div data-role="nav" style="width:176px;flex:none;border-right:1px solid var(--line);' +
            'overflow:auto;padding:10px 8px;"></div>' +
          '<div data-role="detail" style="flex:1;overflow:auto;padding:16px 18px;"></div>' +
        '</div>' +
        '<div class="dialog-foot">' +
          '<button type="button" class="dialog-btn" data-role="close2">' + t('lexicon.close') + '</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);

    var navBox = overlay.querySelector('[data-role="nav"]');
    var detail = overlay.querySelector('[data-role="detail"]');

    function note(text) {
      return '<div style="font-size:12px;line-height:1.55;color:var(--ink-soft);margin:0 0 12px;">' +
             esc(text) + '</div>';
    }
    // One row per choice, the same shape the menus use for a single choice.
    // The optional fifth argument is a quiet aside beside the label. Only the
    // minimal skin uses one, and only while it is the skin in force: a joke
    // that is always on the screen stops being one, and a row that carries it
    // when unselected reads as part of the name.
    function choiceRow(group, value, label, active, aside) {
      return '<div data-choice="' + group + '" data-value="' + value + '" ' +
             'style="display:flex;align-items:center;gap:8px;padding:7px 8px;border-radius:5px;' +
             'cursor:pointer;font-size:13px;' + (active ? 'background:var(--accent-tint);' : '') + '">' +
               '<span style="width:14px;display:inline-block;color:var(--accent);">' +
                 (active ? '\u2713' : '') +
               '</span>' + esc(label) +
               (aside ? '<span style="color:var(--ink-faint);font-size:11.5px;' +
                        'margin-left:6px;">' + esc(aside) + '</span>' : '') +
             '</div>';
    }

    function renderNav() {
      var html = '';
      PREF_PANES.forEach(function(pane) {
        var on = (pane.key === selectedPane);
        html += '<button type="button" data-navkey="' + pane.key + '" ' +
          'style="display:block;width:100%;text-align:left;border:none;cursor:pointer;' +
          'border-radius:6px;padding:7px 8px;font-size:13px;font-family:inherit;margin-bottom:2px;' +
          'background:' + (on ? 'var(--ink)' : 'transparent') + ';' +
          'color:' + (on ? 'var(--ink-inverse)' : 'var(--ink)') + ';">' +
          esc(t(pane.name)) + '</button>';
      });
      navBox.innerHTML = html;
    }

    function renderDetail() {
      var html = '';
      if (selectedPane === 'appearance') {
        for (var i = 0; i < THEMES.length; i++) {
          var isOn = currentTheme === THEMES[i].key;
          html += choiceRow('theme', THEMES[i].key, t('view.theme.' + THEMES[i].key),
                            isOn,
                            (THEMES[i].key === 'plain' && isOn) ? t('view.theme.plain.aside') : '');
        }
      } else if (selectedPane === 'newdoc') {
        html += note(t('prefs.newDocColors.note'));
        // Shows what THIS tree has, which is what the reader can see, rather
        // than the stored default, which they cannot.
        html += colorSwatchRow('newlabel', docLabelColor, 'nodemenu.color.label');
        html += colorSwatchRow('newword', docWordColor, 'nodemenu.color.word');
      } else if (selectedPane === 'interface') {
        // FROM THE LANGUAGE LIST, not written out. Two rows were typed here by
        // hand, so a language added to the dictionary appeared in the cycling
        // button and nowhere else — the one place a reader goes to CHOOSE a
        // language rather than cycle past it.
        for (var li = 0; li < LANG_ORDER.length; li++) {
          var lc = LANG_ORDER[li];
          if (!I18N[lc]) continue;
          html += choiceRow('lang', lc, LANG_NAMES[lc] || lc, currentLang === lc);
        }
      } else if (selectedPane === 'features') {
        html += note(t('prefs.features.note'));
        // The file buttons first, under the note: at the foot of thirty rows
        // they were not seen without scrolling.
        html += '<div style="display:flex;gap:8px;margin:0 0 12px;">' +
                  '<button type="button" class="dialog-btn" data-features-export="1">' + esc(t('prefs.features.export')) + '</button>' +
                  '<button type="button" class="dialog-btn" data-features-import="1">' + esc(t('prefs.features.import')) + '</button>' +
                  '<input type="file" accept=".json,application/json" data-role="featuresFile" style="display:none;">' +
                '</div>';
        // One row per menu, its items indented under it; a menu row unticked
        // takes its items with it and greys them.
        for (var fi = 0; fi < FEATURES.length; fi++) {
          var f = FEATURES[fi];
          var shown = !hiddenFeatures[f.key];
          var parentHidden = !!(f.parent && hiddenFeatures[f.parent]);
          html += '<div data-feature="' + esc(f.key) + '" style="display:flex;align-items:center;gap:8px;padding:5px 8px;' +
                  'border-radius:5px;cursor:pointer;font-size:13px;' +
                  (f.parent ? 'margin-left:22px;' : 'margin-top:6px;font-weight:600;') +
                  (parentHidden ? 'opacity:0.42;' : '') + '">' +
                    '<span style="width:14px;display:inline-block;color:var(--accent);">' + (shown ? '✓' : '') + '</span>' +
                    esc(t(f.label)) +
                  '</div>';
        }
      } else {
        // Two groups, two buttons. Each arms separately, so confirming one
        // cannot be mistaken for confirming the other.
        ['appearance', 'menu'].forEach(function(g) {
          html += '<div style="margin-bottom:14px;">' +
            '<button type="button" class="dialog-btn" data-reset="' + g + '"' +
              (resetArmed === g ? ' style="border-color:var(--accent);color:var(--accent);"' : '') +
              '>' + esc(resetArmed === g ? t('prefs.reset.confirm') : t('prefs.reset.' + g)) +
            '</button>' +
            '<div style="font-size:11.5px;color:var(--ink-soft);margin-top:5px;">' +
              esc(t('prefs.reset.' + g + '.what')) +
            '</div>' +
          '</div>';
        });
      }
      detail.innerHTML = html;
    }

    function draw() { renderNav(); renderDetail(); }
    draw();

    function close() {
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      document.removeEventListener('keydown', onKey);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);

    // The wheel reports through input, not click, and fires on every movement
    // of the pointer inside the picker. The row is NOT redrawn on each one:
    // redrawing would destroy the input being dragged.
    // SETS BOTH: the tree in front of the reader, and what a new tree will
    // start with. Two controls for one idea — one for this tree and one for the
    // next — read as a bug, because setting a default and seeing nothing happen
    // is indistinguishable from a control that does not work.
    function applyDefaultColor(field, value) {
      var isLabel = (field === 'newlabel' || field === 'label');
      setNewDocColor(isLabel ? NEW_LABEL_COLOR_KEY : NEW_WORD_COLOR_KEY, value);
      if (isLabel) docLabelColor = value; else docWordColor = value;
      snapshot();
      render();
    }

    overlay.addEventListener('input', function(ev) {
      var wheel = ev.target.closest('[data-role="wheel"]');
      if (!wheel) return;
      var row = wheel.closest('[data-field]');
      var v = normalizeHexColor(wheel.value);
      applyDefaultColor(row.getAttribute('data-field'), v);
      markRowSelection(row, v);
    });

    // A setup file chosen for import: read, applied, reported.
    overlay.addEventListener('change', function(ev) {
      var fin = ev.target.closest('[data-role="featuresFile"]');
      if (!fin || !fin.files || !fin.files[0]) return;
      var reader = new FileReader();
      reader.onload = function(e) {
        var n = importFeaturesSetup(String(e.target.result || ''));
        if (n < 0) showNotice(t('prefs.features.badFile'));
        else showNotice(t('prefs.features.imported', { n: n }));
        renderDetail();
      };
      reader.readAsText(fin.files[0]);
      fin.value = '';
    });
    overlay.addEventListener('click', function(ev) {
      // NOT closed by a click on the backdrop, which is how every other dialog
      // here behaves. Preferences was the only one that did, so a stray click
      // beside it threw away whichever pane the reader had open. Escape and the
      // two close buttons remain.
      if (ev.target.closest('[data-role="close"]') ||
          ev.target.closest('[data-role="close2"]')) {
        close();
        return;
      }
      var nav = ev.target.closest('[data-navkey]');
      if (nav) {
        selectedPane = nav.getAttribute('data-navkey');
        resetArmed = null;
        draw();
        return;
      }
      var chip = ev.target.closest('.node-color-chip');
      if (chip) {
        var f = chip.closest('[data-field]').getAttribute('data-field');
        var v = chip.getAttribute('data-color') || null;
        applyDefaultColor(f, v);
        renderDetail();
        return;
      }
      var row = ev.target.closest('[data-choice]');
      if (row) {
        var group = row.getAttribute('data-choice');
        var value = row.getAttribute('data-value');
        // BOTH ENTRANCES DRIVE THE SAME SETTER. The language also has a button
        // in the menubar, and two entrances that each kept their own state
        // would be worse than one awkward entrance.
        if (group === 'theme') setTheme(value);
        else if (group === 'lang') setLang(value);
        resetArmed = null;
        draw();
        return;
      }
      var featRow = ev.target.closest('[data-feature]');
      if (featRow) {
        var fk = featRow.getAttribute('data-feature');
        setFeatureHidden(fk, !hiddenFeatures[fk]);
        renderDetail();
        return;
      }
      if (ev.target.closest('[data-features-export]')) {
        downloadBlob(new Blob([featuresSetupJSON()], { type: 'application/json' }), 'syntax-builder-modules.json');
        return;
      }
      if (ev.target.closest('[data-features-import]')) {
        var fin = overlay.querySelector('[data-role="featuresFile"]');
        if (fin) fin.click();
        return;
      }
      var resetBtn = ev.target.closest('[data-reset]');
      if (resetBtn) {
        // Two steps, in place. A reset is recoverable but tedious to undo by
        // hand, and the buttons sit a few pixels apart.
        var g = resetBtn.getAttribute('data-reset');
        if (resetArmed !== g) { resetArmed = g; renderDetail(); return; }
        resetStoredPreferences(g);
      }
    });
  }

  function showSpecialLexiconDialog() {
    var selectedKey = LEXICON_CATEGORIES.length ? LEXICON_CATEGORIES[0].key : null;
    var query = '';
    function esc(x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

    // Categories matching the current search (name, description, or an item).
    function matches(cfg) {
      if (!query) return true;
      var q = query.toLowerCase();
      if (t(cfg.name).toLowerCase().indexOf(q) >= 0) return true;
      if (cfg.desc && t(cfg.desc).toLowerCase().indexOf(q) >= 0) return true;
      if (cfg.affects && t(cfg.affects).toLowerCase().indexOf(q) >= 0) return true;
      return (specialLexicon[cfg.key] || []).some(function(w) {
        return String(w).toLowerCase().indexOf(q) >= 0;
      });
    }

    var overlay = document.createElement('div');
    overlay.className = 'dialog-overlay';
    overlay.innerHTML =
      '<div class="dialog-box" style="max-width:780px;width:min(780px,94vw);">' +
        '<div class="dialog-head">' +
          '<span class="dialog-title">' + t('theory.title') + '</span>' +
          '<button type="button" class="dialog-close" data-role="close">\u00d7</button>' +
        '</div>' +
        '<div style="display:flex;height:min(440px,60vh);border-top:1px solid var(--line,#e6e1d8);">' +
          '<div style="width:236px;flex:none;border-right:1px solid var(--line,#e6e1d8);display:flex;flex-direction:column;">' +
            '<div style="padding:10px 10px 8px;">' +
              '<input type="text" data-role="search" placeholder="' + t('theory.search') + '" ' +
                'style="width:100%;box-sizing:border-box;border:1px solid var(--line,#d5d0c8);border-radius:6px;' +
                'padding:6px 10px;font-size:13px;background:var(--bg-canvas,#fff);" />' +
            '</div>' +
            '<div data-role="nav" style="flex:1;overflow:auto;padding:0 8px 12px;"></div>' +
          '</div>' +
          '<div data-role="detail" style="flex:1;overflow:auto;padding:16px 18px;"></div>' +
        '</div>' +
        '<div class="dialog-foot">' +
          '<span style="margin-right:auto;display:flex;gap:8px;">' +
            '<button type="button" class="dialog-btn" data-role="export">' + t('theory.export') + '</button>' +
            '<button type="button" class="dialog-btn" data-role="import">' + t('theory.import') + '</button>' +
          '</span>' +
          '<button type="button" class="dialog-btn" data-role="close2">' + t('lexicon.close') + '</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);

    var navBox = overlay.querySelector('[data-role="nav"]');
    var detailBox = overlay.querySelector('[data-role="detail"]');
    var searchInput = overlay.querySelector('[data-role="search"]');

    function renderNav() {
      var html = '';
      var any = false;
      LEXICON_GROUPS.forEach(function(g) {
        var cats = LEXICON_CATEGORIES.filter(function(c) { return c.group === g.key && matches(c); });
        if (!cats.length) return;
        any = true;
        // Inline styles cannot be reached by the data-lang rules, so the
        // Chinese variant is chosen here: no uppercase cue, no letter-spacing,
        // and enough weight to read as a group heading.
        var zh = (currentLang === 'zh');
        html += '<div style="' +
                (zh ? 'font-size:11.5px;font-weight:600;'
                    : 'font-size:11px;letter-spacing:.08em;text-transform:uppercase;') +
                'color:var(--ink-soft,#8a857c);margin:12px 6px 4px;">' + esc(t(g.name)) + '</div>';
        cats.forEach(function(c) {
          var on = (c.key === selectedKey);
          // No item count in the list. It answers `how many`, and the question
          // a reader has is `which` — one click shows the whole list. The dot
          // stays: whether a setting has been changed from its default is not
          // visible from the entries themselves.
          var mod = lexiconCategoryModified(c);
          html += '<button type="button" data-navkey="' + c.key + '" ' +
            'style="display:flex;align-items:center;gap:6px;width:100%;text-align:left;border:none;cursor:pointer;' +
            'border-radius:6px;padding:7px 8px;font-size:13px;font-family:inherit;' +
            'background:' + (on ? 'var(--ink,#2c2a26)' : 'transparent') + ';' +
            'color:' + (on ? '#fff' : 'var(--ink,#2c2a26)') + ';">' +
              '<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(t(c.name)) + '</span>' +
              (mod ? '<span title="' + t('theory.modified') + '" style="width:6px;height:6px;border-radius:50%;flex:none;' +
                     'background:' + (on ? '#fff' : 'var(--accent,#b06a5a)') + ';"></span>' : '') +
            '</button>';
        });
      });
      if (!any) {
        html = '<div style="padding:16px 8px;font-size:13px;color:var(--ink-soft,#8a857c);">' +
               esc(t('theory.noMatch')) + '</div>';
      }
      navBox.innerHTML = html;
    }

    function renderDetail() {
      var cfg = lexiconCategory(selectedKey);
      if (!cfg) { detailBox.innerHTML = ''; return; }
      var items = specialLexicon[cfg.key] || [];
      var descText = cfg.desc ? t(cfg.desc) : '';
      var chips = items.map(function(w, idx) {
        var isDef = lexiconItemIsDefault(cfg, w);
        return '<span style="display:inline-flex;align-items:center;gap:6px;border-radius:6px;margin:3px;' +
          'padding:4px 8px;font-size:14px;' +
          'border:1px solid ' + (isDef ? 'var(--line,#d5d0c8)' : 'var(--accent,#b06a5a)') + ';' +
          'background:' + (isDef ? 'var(--bg-soft,#faf8f5)' : 'transparent') + ';" ' +
          'title="' + (isDef ? t('theory.default') : t('theory.custom')) + '">' +
          '<span>' + esc(w) + '</span>' +
          '<button type="button" data-lexdel="' + idx + '" style="border:none;background:none;cursor:pointer;' +
            'color:var(--ink-soft,#8a857c);font-size:14px;padding:0;line-height:1;" ' +
            'title="' + t('lexicon.remove') + '">\u00d7</button>' +
        '</span>';
      }).join('');
      detailBox.innerHTML =
        '<div style="display:flex;align-items:baseline;gap:10px;margin-bottom:6px;">' +
          '<div style="font-weight:600;font-size:15px;flex:1;">' + esc(t(cfg.name)) + '</div>' +
          (lexiconCategoryModified(cfg)
            ? '<button type="button" class="dialog-btn" data-role="reset" style="padding:4px 10px;font-size:12px;">' +
              t('theory.reset') + '</button>'
            : '') +
        '</div>' +
        (descText
          ? '<div style="font-size:12px;line-height:1.6;color:var(--ink-soft,#8a857c);margin-bottom:6px;">' +
            esc(descText) + '</div>'
          : '') +
        (cfg.affects
          ? '<div style="font-size:12px;line-height:1.6;color:var(--ink-soft,#8a857c);margin-bottom:12px;">' +
            '<span style="font-weight:600;">' + esc(t('theory.affects')) + '</span>' +
            esc(t(cfg.affects)) + '</div>'
          : '') +
        '<div data-role="chips" style="min-height:40px;margin-bottom:10px;">' + chips + '</div>' +
        '<div style="display:flex;gap:8px;">' +
          '<input type="text" data-role="lexinput" placeholder="' + t(cfg.ph) + '" ' +
            'style="flex:1;border:1px solid var(--line,#d5d0c8);border-radius:6px;padding:6px 10px;font-size:14px;' +
            'background:var(--bg-canvas,#fff);" />' +
          '<button type="button" class="dialog-btn" data-role="lexadd">' + t('lexicon.add') + '</button>' +
        '</div>';
    }

    function refreshAll() { renderNav(); renderDetail(); }
    function afterChange() {
      saveSpecialLexicon();
      if (typeof render === 'function') render();
      refreshAll();
    }
    function addItem() {
      var cfg = lexiconCategory(selectedKey); if (!cfg) return;
      var inp = detailBox.querySelector('[data-role="lexinput"]'); if (!inp) return;
      var v = (inp.value || '').trim();
      if (!v) return;
      if (cfg.itemKind === 'word') v = v.toLowerCase();
      if (!specialLexicon[cfg.key]) specialLexicon[cfg.key] = [];
      var dup = specialLexicon[cfg.key].some(function(x) { return String(x).toLowerCase() === v.toLowerCase(); });
      if (!dup) { specialLexicon[cfg.key].push(v); afterChange(); }
      var again = detailBox.querySelector('[data-role="lexinput"]');
      if (again) { again.value = ''; again.focus(); }
    }

    overlay.addEventListener('click', function(ev) {
      var nav = ev.target.closest('[data-navkey]');
      if (nav) { selectedKey = nav.getAttribute('data-navkey'); refreshAll(); return; }
      if (ev.target.closest('[data-role="lexadd"]')) { addItem(); return; }
      var del = ev.target.closest('[data-lexdel]');
      if (del) {
        var idx = parseInt(del.getAttribute('data-lexdel'), 10);
        var cfg = lexiconCategory(selectedKey);
        if (cfg && !isNaN(idx) && specialLexicon[cfg.key]) {
          specialLexicon[cfg.key].splice(idx, 1);
          afterChange();
        }
        return;
      }
      if (ev.target.closest('[data-role="reset"]')) {
        var c2 = lexiconCategory(selectedKey);
        if (c2) { specialLexicon[c2.key] = c2.defaults.slice(); afterChange(); }
        return;
      }
      if (ev.target.closest('[data-role="export"]')) { exportSettings(); return; }
      if (ev.target.closest('[data-role="import"]')) { importSettings(); return; }
    });
    overlay.addEventListener('keydown', function(ev) {
      if (ev.key === 'Enter' && ev.target.closest('[data-role="lexinput"]')) {
        ev.preventDefault(); addItem();
      }
    });
    searchInput.addEventListener('input', function() {
      query = searchInput.value || '';
      // Keep the selection valid: jump to the first visible category.
      var visible = LEXICON_CATEGORIES.filter(matches);
      if (visible.length && !visible.some(function(c) { return c.key === selectedKey; })) {
        selectedKey = visible[0].key;
      }
      refreshAll();
    });

    // Export the whole configuration so it can be shared (e.g. a teacher hands
    // students a setup for a particular language or framework).
    function exportSettings() {
      var payload = { format: 'merge.theorySettings', version: 1, data: specialLexicon };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      // saveBlob prefers the File System Access API, so the user gets a native
      // dialog and can choose the folder — same as the other export actions.
      saveBlob(blob, {
        suggestedName: 'theory-settings',
        extension: 'json',
        mimeType: 'application/json',
        description: t('theory.title'),
        rememberAs: 'sbSettings'
      });
    }
    function importSettings() {
      var inp = document.createElement('input');
      inp.type = 'file';
      inp.accept = 'application/json,.json';
      inp.addEventListener('change', function() {
        var f = inp.files && inp.files[0];
        if (!f) return;
        var rd = new FileReader();
        rd.onload = function() {
          try {
            var parsed = JSON.parse(String(rd.result));
            var data = (parsed && parsed.data) ? parsed.data : parsed;
            if (!data || typeof data !== 'object') throw new Error('bad');
            var applied = 0;
            LEXICON_CATEGORIES.forEach(function(c) {
              if (Array.isArray(data[c.key])) { specialLexicon[c.key] = data[c.key].slice(); applied++; }
            });
            if (!applied) throw new Error('bad');
            afterChange();
          } catch (e) {
            showNotice(t('theory.importFail'));
          }
        };
        rd.readAsText(f);
      });
      inp.click();
    }

    function closeDlg() { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }
    overlay.querySelector('[data-role="close"]').addEventListener('click', closeDlg);
    overlay.querySelector('[data-role="close2"]').addEventListener('click', closeDlg);
    // Not dismissed by a click outside either: the lists here are edited in
    // place and a stray click on the backdrop would take the work away. The
    // help dialog keeps that behaviour, having nothing to lose.


    refreshAll();
    setTimeout(function() { searchInput.focus(); }, 30);
  }

