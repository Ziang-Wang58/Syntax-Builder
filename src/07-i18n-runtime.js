  function loadStoredLang() {
    try {
      var v = localStorage.getItem(LANG_KEY);
      if (v && I18N[v]) return v;
    } catch (e) {}
    return 'en';  // default per user's preference
  }

  // Translate a key, with optional placeholder substitution: t('foo.bar', {x:1})
  // replaces {x} with 1 in the result.
  function t(key, params) {
    var dict = I18N[currentLang] || I18N.en;
    var str = dict[key];
    if (str === undefined) {
      // Fallback to English if key missing in current language
      str = (I18N.en && I18N.en[key]) || key;
    }
    if (params) {
      str = str.replace(/\{(\w+)\}/g, function(_, k) {
        return params[k] !== undefined ? params[k] : '{' + k + '}';
      });
    }
    return str;
  }

  // Apply translations to all DOM elements with data-i18n / data-i18n-title.
  function applyI18nToDOM() {
    var els = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < els.length; i++) {
      els[i].textContent = t(els[i].getAttribute('data-i18n'));
    }
    // The empty-state card is rich markup, not a plain string, so it is
    // written with innerHTML rather than through the textContent loop above.
    var hintEl = document.getElementById('canvasHint');
    if (hintEl) hintEl.innerHTML = t('canvas.hint');

    var tels = document.querySelectorAll('[data-i18n-title]');
    for (var j = 0; j < tels.length; j++) {
      tels[j].setAttribute('title', t(tels[j].getAttribute('data-i18n-title')));
    }
    // Update the language button label
    var langBtn = document.getElementById('btnLang');
    // FROM THE TABLE, not from each dictionary. The label was a translated
    // string, so a language that had not yet reached that key fell back to
    // English and the button read EN while the interface was in Japanese.
    if (langBtn) langBtn.textContent = LANG_SHORT[currentLang] || currentLang.toUpperCase();
    // Re-render to update merge hint, etc.
    if (typeof render === 'function') render();
  }

  // ANY LANGUAGE THE DICTIONARY HAS. The two names were written in by hand
  // here and in loadStoredLang, so adding a third meant finding both; asking
  // I18N is the same test and cannot fall out of step with the dictionary it
  // is testing against.
  function setLang(lang) {
    if (!I18N[lang]) return;
    currentLang = lang;
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
    applyLangToRoot();
    applyI18nToDOM();
  }

  // Expose the language on <html> so CSS can adapt typography per script.
  // The small-caps label style throughout this UI (9-10px, faint, uppercase)
  // is tuned for Latin: capitals stay legible that small. Chinese gets none of
  // the uppercase cue and 9px glyphs are simply too small and too pale to read,
  // so those labels are given a larger size and more contrast below.
  function applyLangToRoot() {
    try { document.documentElement.setAttribute('data-lang', currentLang); } catch (e) {}
  }

  // CYCLES THROUGH WHATEVER IS AVAILABLE. With two languages a toggle was the
  // whole story; with four it would strand the others. The order is fixed by
  // LANG_ORDER rather than by object key order, which is not guaranteed and
  // would put the languages in whatever sequence the dictionary happened to be
  // written in.
  function toggleLang() {
    var avail = LANG_ORDER.filter(function (k) { return !!I18N[k]; });
    var i = avail.indexOf(currentLang);
    setLang(avail[(i + 1) % avail.length]);
  }

  // Initialize from stored preference (default 'en')
  currentLang = loadStoredLang();
  applyLangToRoot();
  currentTraceStyle = loadStoredTraceStyle();
  loadArrowDefaults();

  // ============================================================
  // SKINS
  // ------------------------------------------------------------
  // A skin sets surfaces, chrome and the ink the tree is drawn in ON SCREEN.
  // It does NOT set the analytic colours — the probe, the governor, the
  // subject, a crossed bounding node, an intervener. Those are what the legend
  // explains, their separation from one another was arrived at by measurement,
  // and a reader comparing two screenshots must be able to rely on them
  // meaning the same thing under either skin. They stay literals at the point
  // of use. checkWiring enforces both halves of this.
  //
  // AN EXPORT NEVER READS A SKIN. A figure goes into a paper, so it is drawn
  // in paper ink on a transparent ground whatever the screen is showing, which
  // also means the canvas is a preview of the export under the paper skin and
  // deliberately not under the others. The seam this rides on already existed:
  // renderSubtreeSVG and renderMovementArrows both take forExport, and every
  // analytic colour was already behind it.
  //
  // Adding a skin means adding one entry here. The variable names are the ones
  // the stylesheet asks for, so nothing else has to change.
  // THE BUILD NUMBER, in one place. It used to exist only inside the newest
  // console.log line, where a reader cannot see it and CITATION.cff could not
  // be checked against it — that file sat at 210e for thirty builds while
  // GitHub offered it to anyone clicking Cite this repository. Shown in Help
  // and asserted against both the newest build note and CITATION.cff.
  var BUILD_VERSION = 'v297d';
  // THE RELEASE NUMBER, for readers outside the project: GitHub Releases,
  // the citation, an archived DOI. The build number above counts deliveries
  // and moves several times a week; this one moves when a release is made,
  // by semantic versioning (a new check or module raises the minor number,
  // a fix alone the patch number). Shown in Help beside the build, and
  // asserted against CITATION.cff, which carries both as RELEASE+BUILD.
  var RELEASE_VERSION = '0.9.1';

  // NODE COLOUR
  // ------------------------------------------------------------
  // A teacher highlighting the constituent under discussion, a handout that
  // wants the labels in one colour and the words in another. Three layers,
  // and which layer a value lives in is not a detail:
  //
  //   per node   n.labelColor / n.wordColor — set on one node, overrides below
  //   document   docLabelColor / docWordColor — this tree's defaults
  //   preference NEW_*_COLOR_KEY — what a NEW document starts with
  //
  // THE FIRST TWO ARE DOCUMENT DATA AND THEY DO EXPORT, which is the opposite
  // of a skin and is the whole reason they are not kept with one. A skin is how
  // this reader likes to look at trees; a colour on a node is part of what the
  // tree says, so it has to survive being sent to someone else and being put in
  // a paper. Annotation colours already work this way.
  //
  // Only the third is a preference, and it is deliberately narrow: it seeds a
  // new document and never reaches an existing one. A preference that restyled
  // trees on opening would mean the same file looked different to two people,
  // which is the failure this arrangement exists to avoid.
  //
  // THE BRANCH LINES ARE NOT INCLUDED, on purpose. Labels and words are
  // content; the lines are structure, and structure follows the skin. Fixing
  // them in the document at black — which is what a single-background tool can
  // afford to do — would make the tree invisible under the dark skin.
  var NEW_LABEL_COLOR_KEY = 'merge.syntaxtree.newLabelColor.v1';
  var NEW_WORD_COLOR_KEY = 'merge.syntaxtree.newWordColor.v1';
  // THE SAME SIX THE ANNOTATION TOOLBAR OFFERS, and the same order. Text and a
  // drawn shape are marked for the same reasons and often in the same figure,
  // so two palettes meant a highlight on a word and a box around it could not
  // be made to match. Kept lower case because every comparison against them
  // goes through normalizeHexColor, which lower-cases; written in upper case
  // they matched only the entry with no letters in it.
  var NODE_COLORS_LIGHT = ['#2c2a26', '#b5471f', '#3c6e47', '#205070', '#7b377f', '#8a6800'];
  // THE SAME SIX HUES LIGHTENED FOR A DARK GROUND. The palette was one fixed
  // set of dark inks, which is right on paper and unreadable on the four dark
  // skins: five of the six sat between 1.2 and 3.6 against those canvases, so a
  // reader who coloured a node and then switched skin found it had vanished.
  // The hues are the same, so a figure keeps its meaning across skins even
  // though the ink changes.
  var NODE_COLORS_DARK  = ['#E8E4DC', '#E8734A', '#5FB073', '#6FA8D0', '#B87ABC', '#D9AE3A'];
  var NODE_COLORS = NODE_COLORS_LIGHT;
  var docLabelColor = null;   // null = follow the skin's ink
  var docWordColor = null;

  var THEME_KEY = 'merge.syntaxtree.theme.v1';
  var PAPER_INK = '#2C2A26';         // tree strokes and words in an export
  var PAPER_INK_STRONG = '#1B1A17';  // arrowheads and selection in an export
  // The greyed trace style. Faded RELATIVE TO THE INK, so it has to move with
  // the skin: on a dark ground #888 is darker than the surrounding text and the
  // word faded means the opposite of what it looks like. Measured to sit where
  // the paper value sits — 3.79 against the dark ground where #888 gives 3.49
  // against paper.
  var PAPER_TRACE_GREY = '#888888';

