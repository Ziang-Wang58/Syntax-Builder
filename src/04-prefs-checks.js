  function setBindingCheckEnabled(v) {
    bindingCheckEnabled = !!v;
    try { localStorage.setItem(BINDING_CHECK_KEY, v ? '1' : '0'); } catch (e) {}
    if (typeof render === 'function') render();
  }

  // The PRO Theorem is switched separately from Conditions A/B/C. They are
  // different claims: A/B/C say where an anaphor, a pronoun and an R-expression
  // may be bound, whereas the theorem says where PRO may OCCUR, and a course
  // reaches the two at different points. Either may be on without the other.
  var PRO_CHECK_KEY = 'merge.syntaxtree.proTheoremCheck.v1';
  var proTheoremCheckEnabled = (function() {
    var v = null;
    try { v = localStorage.getItem(PRO_CHECK_KEY); } catch (e) {}
    return v === '1' ? true : false;   // default OFF
  })();
  function setProTheoremCheckEnabled(v) {
    proTheoremCheckEnabled = !!v;
    try { localStorage.setItem(PRO_CHECK_KEY, v ? '1' : '0'); } catch (e) {}
    if (typeof render === 'function') render();
  }

  // Crossover is switched separately again, and defaults OFF like the rest. It
  // is not a fourth binding condition: it is what Condition C and the bound
  // variable requirement produce TOGETHER when a phrase moves across a pronoun
  // it is coindexed with, and a course reaches it well after A/B/C.
  //
  // Switching it on brings A-bar traces under Condition C, which they had been
  // exempt from. Trees drawn before it existed may therefore start reporting a
  // violation they did not report — correctly, since that is strong crossover —
  // which is why it is a switch of its own and starts off.
  var CROSSOVER_CHECK_KEY = 'merge.syntaxtree.crossoverCheck.v1';
  var crossoverCheckEnabled = (function() {
    var v = null;
    try { v = localStorage.getItem(CROSSOVER_CHECK_KEY); } catch (e) {}
    return v === '1' ? true : false;   // default OFF
  })();
  function setCrossoverCheckEnabled(v) {
    crossoverCheckEnabled = !!v;
    try { localStorage.setItem(CROSSOVER_CHECK_KEY, v ? '1' : '0'); } catch (e) {}
    if (typeof render === 'function') render();
  }

  // RECONSTRUCTION is a switch, not a fact of Condition A. With it on, an
  // anaphor or NP-trace inside a moved phrase is read at every position of
  // the chain and one satisfying site is enough; with it off, only the
  // surface position counts and `Which picture of himself will John sell`
  // is starred. Both readings are worth having: the star is what the binding
  // lecture predicts before reconstruction is introduced, and the difference
  // between the two settings on the same tree is the lesson the LF lecture
  // draws from these sentences. Off by default like every judgement switch.
  var RECONSTRUCTION_CHECK_KEY = 'merge.syntaxtree.reconstructionCheck.v1';
  var reconstructionEnabled = (function() {
    var v = null;
    try { v = localStorage.getItem(RECONSTRUCTION_CHECK_KEY); } catch (e) {}
    return v === '1' ? true : false;   // default OFF
  })();
  function setReconstructionEnabled(v) {
    reconstructionEnabled = !!v;
    try { localStorage.setItem(RECONSTRUCTION_CHECK_KEY, v ? '1' : '0'); } catch (e) {}
    if (typeof render === 'function') render();
  }

  // Improper movement is switched separately again. It constrains the SHAPE OF
  // A CHAIN rather than where a nominal may be bound, and a course reaches it
  // with A-bar movement rather than with the binding conditions.
  var IMPROPER_CHECK_KEY = 'merge.syntaxtree.improperCheck.v1';
  var improperCheckEnabled = (function() {
    var v = null;
    try { v = localStorage.getItem(IMPROPER_CHECK_KEY); } catch (e) {}
    return v === '1' ? true : false;   // default OFF
  })();
  function setImproperCheckEnabled(v) {
    improperCheckEnabled = !!v;
    try { localStorage.setItem(IMPROPER_CHECK_KEY, v ? '1' : '0'); } catch (e) {}
    if (typeof render === 'function') render();
  }

  // The doubly filled COMP filter is a parameter of English rather than a
  // universal: Dutch, Flemish and Bavarian German all front a wh-phrase over
  // an overt complementiser. Off means the language being described allows it.
  var DFC_CHECK_KEY = 'merge.syntaxtree.dfcCheck.v1';
  var dfcCheckEnabled = (function() {
    var v = null;
    try { v = localStorage.getItem(DFC_CHECK_KEY); } catch (e) {}
    return v === '1' ? true : false;   // default OFF
  })();
  function setDfcCheckEnabled(v) {
    dfcCheckEnabled = !!v;
    try { localStorage.setItem(DFC_CHECK_KEY, v ? '1' : '0'); } catch (e) {}
    if (typeof render === 'function') render();
  }

  // Subjacency. Separate from the other movement checks because it is the
  // first LOCALITY constraint: the others ask what shape a chain may have,
  // this one asks how far a single step may reach.
  var SUBJACENCY_CHECK_KEY = 'merge.syntaxtree.subjacencyCheck.v1';
  var subjacencyCheckEnabled = (function() {
    var v = null;
    try { v = localStorage.getItem(SUBJACENCY_CHECK_KEY); } catch (e) {}
    return v === '1' ? true : false;   // default OFF
  })();
  function setSubjacencyCheckEnabled(v) {
    subjacencyCheckEnabled = !!v;
    try { localStorage.setItem(SUBJACENCY_CHECK_KEY, v ? '1' : '0'); } catch (e) {}
    if (typeof render === 'function') render();
  }

  // AN ISLAND IS A PHENOMENON; SUBJACENCY, THE CED AND THE ECP ARE EXPLANATIONS
  // OF IT. Four switches side by side put the two on one level, and made the
  // fourth of them a residue — `other island constraints` named by exclusion
  // from its neighbours, though all four are about islands. The island check is
  // the master switch; the three principles sit under it and say why.
  //
  // The Left Branch Condition, the Coordinate Structure Constraint and freezing
  // belong to the phenomenon rather than to any of the three: the handout does
  // not derive them from a principle, it states them as configurations. They
  // come on with the island check and have no switch of their own, which is
  // what dissolves the residual category.
  var ISLAND_CHECK_KEY = 'merge.syntaxtree.islandCheck.v1';
  var islandCheckEnabled = (function() {
    var v = null;
    try { v = localStorage.getItem(ISLAND_CHECK_KEY); } catch (e) {}
    return v === '1' ? true : false;   // default OFF
  })();
  function setIslandCheckEnabled(v) {
    islandCheckEnabled = !!v;
    try { localStorage.setItem(ISLAND_CHECK_KEY, v ? '1' : '0'); } catch (e) {}
    if (typeof render === 'function') render();
  }

  var CED_CHECK_KEY = 'merge.syntaxtree.cedCheck.v1';
  var cedCheckEnabled = (function() {
    var v = null;
    try { v = localStorage.getItem(CED_CHECK_KEY); } catch (e) {}
    return v === '1' ? true : false;   // default OFF
  })();
  function setCedCheckEnabled(v) {
    cedCheckEnabled = !!v;
    try { localStorage.setItem(CED_CHECK_KEY, v ? '1' : '0'); } catch (e) {}
    if (typeof render === 'function') render();
  }

  // THE HEAD MOVEMENT CONSTRAINT HAS ITS OWN SWITCH, beside the island one
  // rather than beneath it. It derives from the ECP, which was the argument for
  // listing it with the ECP at first — but the ECP entry is a SUB-ITEM of the
  // island master switch, and the handout opens section 6 by dividing locality
  // into impenetrable domains, which islands are, and intervening categories,
  // which this is. Under the island switch a reader who turned islands off saw
  // the ECP entry grey out and went on being told about head movement, which is
  // the menu saying one thing and the program doing another.
  var HMC_CHECK_KEY = 'merge.syntaxtree.hmcCheck.v1';
  var hmcCheckEnabled = (function() {
    var v = null;
    try { v = localStorage.getItem(HMC_CHECK_KEY); } catch (e) {}
    return v === '1' ? true : false;   // default OFF
  })();
  function setHmcCheckEnabled(v) {
    hmcCheckEnabled = !!v;
    try { localStorage.setItem(HMC_CHECK_KEY, v ? '1' : '0'); } catch (e) {}
    if (typeof render === 'function') render();
  }

  // BECK EFFECTS sit with the HMC: an intervener, not a domain. Off by default
  // like every judgement switch. The check itself runs whatever this says;
  // the switch decides whether the verdict is listed and the intervener
  // coloured, the same division the HMC keeps.
  var BECK_CHECK_KEY = 'merge.syntaxtree.beckCheck.v1';
  var beckCheckEnabled = (function() {
    var v = null;
    try { v = localStorage.getItem(BECK_CHECK_KEY); } catch (e) {}
    return v === '1' ? true : false;   // default OFF
  })();
  function setBeckCheckEnabled(v) {
    beckCheckEnabled = !!v;
    try { localStorage.setItem(BECK_CHECK_KEY, v ? '1' : '0'); } catch (e) {}
    if (typeof render === 'function') render();
  }

  var ECP_CHECK_KEY = 'merge.syntaxtree.ecpCheck.v1';
  var ecpCheckEnabled = (function() {
    var v = null;
    try { v = localStorage.getItem(ECP_CHECK_KEY); } catch (e) {}
    return v === '1' ? true : false;   // default OFF
  })();
  function setEcpCheckEnabled(v) {
    ecpCheckEnabled = !!v;
    try { localStorage.setItem(ECP_CHECK_KEY, v ? '1' : '0'); } catch (e) {}
    if (typeof render === 'function') render();
  }

  var OP_CHECK_KEY = 'merge.syntaxtree.opCheck.v1';
  var opCheckEnabled = (function() {
    var v = null;
    try { v = localStorage.getItem(OP_CHECK_KEY); } catch (e) {}
    return v === '1' ? true : false;   // default OFF
  })();
  function setOpCheckEnabled(v) {
    opCheckEnabled = !!v;
    try { localStorage.setItem(OP_CHECK_KEY, v ? '1' : '0'); } catch (e) {}
    if (typeof render === 'function') render();
  }

  // c-command visualization (Analysis menu). A general structural tool — not
  // binding-specific (probe/Agree, scope, NPI licensing all rely on c-command).
  // Default OFF; persisted. When ON, RIGHT-CLICKING a node sets it as the
  // "probe" and highlights every node it c-commands (its sister and the whole
  // sister subtree — the accurate c-command domain). ccommandProbeId holds the
  // currently locked probe node (session-only; cleared on structural changes).
  var CCOMMAND_SHOW_KEY = 'merge.syntaxtree.ccommandShow.v1';
  var ccommandShowEnabled = (function() {
    var v = null;
    try { v = localStorage.getItem(CCOMMAND_SHOW_KEY); } catch (e) {}
    return v === '1' ? true : false;   // default OFF
  })();
  var ccommandProbeId = null;
  // Hover-driven probe (only when the Analysis "hover to show" toggle is on).
  // Session-only; set on mouseover, cleared on mouseout.
  var ccommandHoverId = null;
  // Computed each render(): the active probe and the set of ids it c-commands,
  // consumed by renderSubtreeSVG for text coloring.
  var ccommandActiveProbe = null;
  var ccommandDomainSet = {};

  // --- M-COMMAND ---
  // Same machinery as c-command, one clause different: the domain is the
  // MAXIMAL PROJECTION of the probe rather than its first branching node. The
  // difference is not decorative — it is where government lives. A head does
  // not c-command its own specifier, only its complement; it does m-command it,
  // which is why the governing-category engine is stated over m-command and why
  // an ECM subject can be governed from outside its clause.
  //
  // The two displays are MUTUALLY EXCLUSIVE. They colour the same nodes from
  // the same probe by different definitions, so showing both at once would put
  // two answers on one node and the reader could not tell which was which.
  var MCOMMAND_SHOW_KEY = 'merge.syntaxtree.mcommandShow.v1';
  var mcommandShowEnabled = (function() {
    var v = null;
    try { v = localStorage.getItem(MCOMMAND_SHOW_KEY); } catch (e) {}
    return v === '1' ? true : false;   // default OFF
  })();
  var mcommandProbeId = null;
  var mcommandHoverId = null;
  var mcommandActiveProbe = null;
  var mcommandDomainSet = {};

  // --- Governing-category (binding domain) highlight ---
  // Parallel to the c-command machinery but for the "binding domain" of an
  // anaphor/pronoun: the smallest TP containing it. Only nodes typed as
  // anaphor/pronoun are eligible. gcProbeId = right-click-locked node;
  // gcHoverId = hovered node (needs the Analysis binding-domain hover toggle);
  // WHICH BOUNDING NODES A REPORTED STEP CROSSED. Recomputed every render and
  // read while the labels are drawn, so a node that a violation crossed is
  // shown in the violation colour. The handout marks these nodes too — it bolds
  // the label and puts an arrow beside it — and a reader who has seen that
  // should be able to find the same nodes here.
  //
  // Only the colour of an existing <text> changes. No arrow, no box, no ring:
  // any of those would need positions, and positions cannot be checked without
  // a browser (§5.3). The arrow can follow once this much is confirmed by eye.
  var subjacencyCrossedIds = {};

  // WHICH ELEMENT BLOCKS AN ANTECEDENT-GOVERNMENT, for the same reason the
  // crossed bounding nodes are marked: the message names it, and a reader
  // should not have to hunt for it on a tree of thirty nodes.
  var ecpBlockerIds = {};
  // Projections the government could not cross, kept apart from interveners:
  // the same colour, a different sentence.
  var ecpBarrierIds = {};
  // The scope-bearing operator a covert hop crossed — the Beck intervener.
  var beckBlockerIds = {};

  // THE TWO POSITIONS A CROSSOVER VERDICT IS ABOUT. Weak crossover is hard to
  // read off a tree because what fails is a REACH — an object trace does not
  // c-command into the subject — and a reach is spatial. Marking both ends says
  // it without a sentence: here is the variable, here is the pronoun that was
  // supposed to be bound by it, look at where they are.
  //
  // NO NEW COLORS. The eight analytic colors were measured over several builds
  // for separation from the ink and from one another, and their hues now cover
  // the wheel: ten candidates were checked and one cleared both a hue distance
  // of 25 from all eight and a contrast of 3 on light and dark canvases. A ninth
  // and tenth would collide, and a collision means two screenshots disagree
  // about what a color means. These reuse two whose existing sense carries over
  // — the deep orange already marks the element under examination, and the blue
  // already belongs to c-command.
  var crossoverVariableIds = {};   // the trace: blue, the c-command color
  var crossoverPronounIds = {};    // the pronoun: deep orange, the examined one
  var crossoverStrongSeen = false; // a variable reported A-bound: strong, not weak

  // gcActiveDomainRoot = the TP subtree id to shade, computed each render.
  var gcProbeId = null;
  var gcHoverId = null;
  var gcActiveDomainRoot = null;
  var gcActiveProbeNode = null;
  // Nodes INSIDE the binding domain that c-command the probe — i.e. the
  // positions from which the probe could be bound (domain ∩ c-command).
  // Computed each render when a binding-domain probe is active.
  // The three ingredients of the Governing Category, exposed for the overlay:
  // alpha (the probe), its GOVERNOR, and the closest SUBJECT. Only meaningful
  // in 'gc' mode — the simple minimal-clause definition has neither notion.
  var gcGovernorId = null;
  var gcSubjectId = null;
  // PRO is probeable too, but what it shows is different: PRO has no governing
  // category to display when it is well-formed — the point of probing it is to
  // see WHETHER it is governed at all (see updateTreeLegend).
  function gcEligible(id) {
    var n = nodes[id];
    if (!n) return false;
    // PRO follows its own switch. What the probe reports for PRO is whether it
    // is governed, and that IS the theorem's verdict, so with the theorem
    // turned off PRO must be inert: no hover, no legend, no menu entry. An
    // anaphor or a pronoun is a different case — its governing category is a
    // fact about the tree rather than a verdict on it, so the probe stays
    // available there whatever Conditions A/B/C are set to.
    if (isProNode(n)) return !!proTheoremCheckEnabled;
    return (n.nominalType === 'anaphor' || n.nominalType === 'pronoun');
  }
  function isProProbe(id) {
    return isProNode(nodes[id]);
  }
  function setGcProbe(id) {
    gcProbeId = (id !== undefined && id !== null && nodes[id] && gcEligible(id)) ? id : null;
    if (typeof render === 'function') render();
  }
  function setCcommandShowEnabled(v) {
    ccommandShowEnabled = !!v;
    try { localStorage.setItem(CCOMMAND_SHOW_KEY, v ? '1' : '0'); } catch (e) {}
    if (ccommandShowEnabled && mcommandShowEnabled) setMcommandShowEnabled(false);
    if (!ccommandShowEnabled) ccommandHoverId = null;   // stop hover previews
    if (typeof render === 'function') render();
  }

  // Analysis toggle: hover an anaphor/pronoun to preview its binding domain.
  var GCDOMAIN_SHOW_KEY = 'merge.syntaxtree.gcDomainShow.v1';
  var gcDomainShowEnabled = (function() {
    var v = null;
    try { v = localStorage.getItem(GCDOMAIN_SHOW_KEY); } catch (e) {}
    return v === '1' ? true : false;   // default OFF
  })();
  function setGcDomainShowEnabled(v) {
    gcDomainShowEnabled = !!v;
    try { localStorage.setItem(GCDOMAIN_SHOW_KEY, v ? '1' : '0'); } catch (e) {}
    if (!gcDomainShowEnabled) gcHoverId = null;
    if (typeof render === 'function') render();
  }
  function setCcommandProbe(id) {
    ccommandProbeId = (id !== undefined && id !== null && nodes[id]) ? id : null;
    if (typeof render === 'function') render();
  }
  function setMcommandShowEnabled(v) {
    mcommandShowEnabled = !!v;
    try { localStorage.setItem(MCOMMAND_SHOW_KEY, v ? '1' : '0'); } catch (e) {}
    if (!mcommandShowEnabled) mcommandHoverId = null;
    // Only one command relation on screen at a time: see the note by the state.
    if (mcommandShowEnabled && ccommandShowEnabled) setCcommandShowEnabled(false);
    if (typeof render === 'function') render();
  }
  function setMcommandProbe(id) {
    mcommandProbeId = (id !== undefined && id !== null && nodes[id]) ? id : null;
    if (typeof render === 'function') render();
  }

  // THE CASE FILTER, off by default like every check. Its adjacency condition
  // is a parameter -- English has it, German does not -- and a switch of its
  // own, ON by default: a reader who turns the Case Filter on gets the grammar
  // the course describes, and a language without adjacency turns one thing
  // off. It is not named *CheckEnabled on purpose: it produces no verdict of
  // its own and so does not belong in the predicate that opens the report.
  var CASE_CHECK_KEY = 'merge.syntaxtree.caseCheck.v1';
  var caseCheckEnabled = (function() {
    var v = null;
    try { v = localStorage.getItem(CASE_CHECK_KEY); } catch (e) {}
    return v === '1' ? true : false;   // default OFF
  })();
  function setCaseCheckEnabled(v) {
    caseCheckEnabled = !!v;
    try { localStorage.setItem(CASE_CHECK_KEY, v ? '1' : '0'); } catch (e) {}
    if (typeof render === 'function') render();
  }
  var CASE_ADJACENCY_KEY = 'merge.syntaxtree.caseAdjacency.v1';
  var caseAdjacencyEnabled = (function() {
    var v = null;
    try { v = localStorage.getItem(CASE_ADJACENCY_KEY); } catch (e) {}
    return v === '0' ? false : true;   // default ON
  })();
  function setCaseAdjacencyEnabled(v) {
    caseAdjacencyEnabled = !!v;
    try { localStorage.setItem(CASE_ADJACENCY_KEY, v ? '1' : '0'); } catch (e) {}
    if (typeof render === 'function') render();
  }

