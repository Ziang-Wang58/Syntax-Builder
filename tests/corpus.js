// Lecture 6 as a CORPUS. Each entry is the example written as fully labelled
// brackets, parsed by the program's own importer, then judged by the program's
// own checker. Nominal types are supplied here because the importer does not
// assign them: deciding that a word is an anaphor is an analysis, not a fact of
// the notation.
const fs = require('fs');
const FILE = process.argv[2] || '../index.html';
const SRC = require('./srcprep.js').loadSource(FILE);
// The theory settings, read from the program rather than restated here.
const DEFAULTS = require('./srcprep.js').lexiconDefaults(SRC);
const LINES = SRC.split('\n');

function grab(name) {
  const s = LINES.findIndex(l => new RegExp('^  function ' + name + '\\s*\\(').test(l));
  if (s < 0) throw new Error('missing ' + name);
  for (let i = s + 1; i < LINES.length; i++) if (LINES[i] === '  }') return LINES.slice(s, i + 1).join('\n');
}
function region(startMark, endMark) {
  const a = SRC.indexOf(startMark), b = SRC.indexOf(endMark);
  if (a < 0 || b < 0) throw new Error('region not found');
  return SRC.slice(a, b);
}
function mapBlock(name) {
  const a = SRC.indexOf('  var ' + name + ' = {');
  const b = SRC.indexOf('\n  };', a);
  return SRC.slice(a, b + 5);
}

const IMPORTER = ['plainLabelOf', 'stripZeroMarks', 'categoryLetterOf', 'escapeXml', 'bareSymbolOf'].map(grab).join('\n') + '\n' +
  mapBlock('SMALLCAPS_MAP') + '\n' + mapBlock('SUBSCRIPT_MAP') + '\n' +
  region('  // Uppercase letters written as Unicode small caps', '  // Merge a parsed tree into the document');
const ENGINE_NAMES = ['isAncestor','getRoot','plainLabelOf','stripZeroMarks','categoryLetterOf','sameCategory','plainWordOf',
'maxProjectionOf','mcommandProbeEligible','mCommands','isSyntacticHead','isContentfulGovernor','cpBlocksGovernment','lowestCommonNode',
'governorOf','governorDisplayName','bareSymbolOf','isProNode','isSpecifierSubject','specifierSubjectOf',
'domainContainsSubject','isGCDomainCandidate','closestSubjectInDomain','governingCategoryId','domainRootFallbackAllowed','isClauseNode',
'simpleBindingDomainId','bindingDomainId','cCommands','findCoindexedCCommander','findChainAntecedent',
'landingKindOf','depthOf','barrierLMarked','barrierIsBC','barrierExemptLabel','barrierIsBarrierFor','crossedBarriers','bindingIndexOf', 'chainOrderCompare', 'chainLandingKinds','isNullOperatorNode','hasOvertContent','headHoldsMovedElement','isComplementiserWord','movementKindOf', 'isNominalChain', 'checkBeckEffects', 'isCovertHop', 'conjunctsOf', 'acrossTheBoard', 'chainLinkTargets', 'reconstructionSitesFor', 'withReconstruction', 'conditionAHoldsUnderReconstruction','checkBindingConditions','effectiveLabelOf','isBoundingNode',
'interventionTypeOf','isPotentialAntecedentFor','rodeOnChain','typedInterveners','commandingPositionOf','antecedentGoverns','barrierLMarked','barrierIsBC','barrierExemptLabel','barrierIsBarrierFor','crossedBarriers','crossedBoundingNodes','isLexicalCategoryLetter','collapseExtendedProjections','pathNodesBetween','clauseAttachment','islandKindOf','freeIntermediateSpec','blockingSpecId','barLevelOfLabel','isLeftBranchNode','leftBranchContaining','isCoordinationNode','conjunctContaining','frozenHostOf','checkOtherIslands','isComplementOfHead','isNominalLetter','insideCoordination','unjudgedPosition','underClause','isCaseBearer','chainMoverOf','headOfProjection','isFiniteTHead','isSpecOfFiniteTP','assigningHeadOf','caseAssignerKind','overtLeavesInOrder','adjacencyBlockerOf','chainTracePositions','caseStatusAt','checkCaseFilter','argumentPositionOf','contentWordsOf','properGovernmentOf','extractionDomainsOn','specifierHoldsClause','cedIslandKindOf','domainIslandKindOf','checkCED','isHeadTrace','checkECP','checkSubjacency'];
const ENGINE = ENGINE_NAMES.map(grab).join('\n');

const parser = new Function(IMPORTER + '\nreturn parseLabelledBrackets;')();
const rewriteBars = new Function(IMPORTER + '\nreturn rewriteElidedBarLevels;')();
const cutTraces = new Function(IMPORTER + '\nreturn rewriteInWordTraces;')();
// The in-word anchor arithmetic. No DOM here, so measureTextReal falls back to
// the estimate; the formula is what is under test, not the font metrics.
const anchors = new Function('WORD_FONT_SIZE', 'var _measureCtx;' +
  ['estimateTextWidth', 'measureTextReal', 'measureRunsReal', 'traceAnchorsFromRuns']
    .map(grab).join('\n') + '\nreturn { measureRunsReal, traceAnchorsFromRuns };')(16);
const applyFixes = new Function(
  region('  function applySubscriptFixes', '  // The import dialog.') +
  '\nreturn applySubscriptFixes;')();

let pass = 0, fail = 0; const bad = [];
function eq(label, got, want) {
  if (String(got) === String(want)) pass++;
  else { fail++; bad.push('  FAIL  ' + label + '\n           got ' + got + ', expected ' + want); }
}

// types: { word: 'anaphor' | 'pronoun' | 'r-expression' }
function judge(brackets, types, mode, bounding) {
  const p = parser(brackets);
  if (p.errors.length) return { parseError: p.errors.map(e => e.key).join(', ') };
  const store = {};
  Object.keys(p.nodes).forEach(k => { store[k] = p.nodes[k]; });
  if (types) Object.keys(types).forEach(w => {
    const n = Object.values(store).find(x => x.word === w);
    if (!n) throw new Error('no node with word ' + w + ' in: ' + brackets);
    n.nominalType = types[w];
  });
  const api = new Function('nodes','specialLexicon','LEXICAL_CATEGORIES','bindingDomainMode',
    'bindingCheckEnabled','proTheoremCheckEnabled','improperCheckEnabled','subjacencyCheckEnabled','reconstructionEnabled','localityFramework','caseCheckEnabled','caseAdjacencyEnabled',
    ENGINE + '\nreturn {checkBindingConditions,checkSubjacency,checkCaseFilter};')(store,
      Object.assign({}, DEFAULTS, bounding ? { boundingNodes: bounding } : {}),
      ['V','N','A','Adj','P','Adv'], mode || 'gc', true, true, true, true, true, 'bounding', false, true);
  return { violations: api.checkBindingConditions().concat(api.checkSubjacency()), nodes: store, api: api };
}

// The Case Filter judged on its own, with the adjacency parameter as given:
// the Lecture 6 entries above keep it off so their counts do not move.
function judgeCase(brackets, adjacency) {
  const p = parser(brackets);
  if (p.errors.length) return { parseError: p.errors.map(e => e.key).join(', ') };
  const store = {};
  Object.keys(p.nodes).forEach(k => { store[k] = p.nodes[k]; });
  const api = new Function('nodes','specialLexicon','LEXICAL_CATEGORIES','bindingDomainMode',
    'bindingCheckEnabled','proTheoremCheckEnabled','improperCheckEnabled','subjacencyCheckEnabled','reconstructionEnabled','localityFramework','caseCheckEnabled','caseAdjacencyEnabled',
    ENGINE + '\nreturn {checkCaseFilter};')(store, Object.assign({}, DEFAULTS),
      ['V','N','A','Adj','P','Adv'], 'gc', true, true, true, true, true, 'bounding', true, adjacency !== false);
  return { violations: api.checkCaseFilter(), nodes: store };
}
function corpusCase(name, brackets, n, adjacency) {
  const r = judgeCase(brackets, adjacency);
  if (r.parseError) { fail++; bad.push('  FAIL  ' + name + '\n           parse error: ' + r.parseError); return; }
  eq(name, r.violations.length, n);
}

// Relativized Minimality has no verdict of its own yet — it is the machinery the
// ECP will rest on — so it gets its own entry point exposing just those pieces.
function judgeECP(brackets) {
  const r = judgeRM(brackets);
  return r.parseError ? r : r;
}

function judgeRM(brackets) {
  const p = parser(brackets);
  if (p.errors.length) return { parseError: p.errors.map(e => e.key).join(', ') };
  const store = {};
  Object.keys(p.nodes).forEach(k => { store[k] = p.nodes[k]; });
  const api = new Function('nodes','specialLexicon','LEXICAL_CATEGORIES','bindingDomainMode',
    'bindingCheckEnabled','proTheoremCheckEnabled','improperCheckEnabled','subjacencyCheckEnabled','reconstructionEnabled','localityFramework',
    ENGINE + '\nreturn {chainLandingKinds, antecedentGoverns, typedInterveners, interventionTypeOf, checkECP, properGovernmentOf, isComplementOfHead};')(store,
      Object.assign({}, DEFAULTS),
      ['V','N','A','Adj','P','Adv'], 'gc', true, true, true, true, true, 'bounding');
  return { api: api, nodes: store };
}

// star = the lecture's own judgement; n = expected number of violations
function corpus(name, brackets, types, expected) {
  const r = judge(brackets, types);
  if (r.parseError) { fail++; bad.push('  FAIL  ' + name + '\n           parse error: ' + r.parseError); return; }
  eq(name, r.violations.length, expected.n);
  if (expected.cond && r.violations.length) eq(name + ' [条件]', r.violations[0].condition, expected.cond);
}

console.log('=== Lecture 4, Case Theory, examples as labelled brackets ===\n');

// The subject of an infinitival, in the four positions the lecture opens with.
corpusCase('(1a) [that John should leave] is foolish',
  "[TP [CP [C' [C that] [TP [DP John] [T' [T should] [VP [V leave]]]]]] [T' [T is] [AP [A foolish]]]]", 0);
corpusCase('(1b) [for John to leave] is foolish',
  "[TP [CP [C' [C for] [TP [DP John] [T' [T to] [VP [V leave]]]]]] [T' [T is] [AP [A foolish]]]]", 0);
corpusCase('(1c) * [John to leave] is foolish',
  "[TP [TP [DP John] [T' [T to] [VP [V leave]]]] [T' [T is] [AP [A foolish]]]]", 1);
corpusCase('(1d) [PRO to leave] is foolish',
  "[TP [TP [DP PRO] [T' [T to] [VP [V leave]]]] [T' [T is] [AP [A foolish]]]]", 0);
corpusCase('(2a) It seems that John has arrived',
  "[TP [DP It] [T' [T \u2205] [VP [V' [V seems] [CP [C' [C that] [TP [DP John] [T' [T has] [VP [V arrived]]]]]]]]]]", 0);
// Pronouns in the two structural positions, and the complement of P.
corpusCase('(4a) I met her', "[TP [DP I] [T' [T \u2205] [VP [V' [V met] [DP her]]]]]", 0);
corpusCase('(5) John is looking for Mary', "[TP [DP John] [T' [T is] [VP [V' [V looking] [PP [P' [P for] [DP Mary]]]]]]]", 0);
// Exceptional Case Marking: a bare TP, no CP between the verb and the subject.
corpusCase('(15a) I expect John to come', "[TP [DP I] [T' [T \u2205] [VP [V' [V expect] [TP [DP John] [T' [T to] [VP [V come]]]]]]]]", 0);
corpusCase('(15c) I consider Mary to be an excellent lawyer',
  "[TP [DP I] [T' [T \u2205] [VP [V' [V consider] [TP [DP Mary] [T' [T to] [VP [V' [V be] [DP an excellent lawyer]]]]]]]]]", 0);
corpusCase('(18a) * Bill believes that John to be intelligent',
  "[TP [DP Bill] [T' [T \u2205] [VP [V' [V believes] [CP [C' [C that] [TP [DP John] [T' [T to] [VP [V' [V be] [AP [A intelligent]]]]]]]]]]]]", 1);
// (20a) Bill considers [AP John intelligent] is NOT here. By the lecture's own
// Minimality ([XP ... X ... [YP ... Y ... ZP ...]]: X does not govern ZP) the
// adjective governs the small-clause subject and the verb does not, so the
// program finds John without Case; the lecture judges it fine, which needs
// a Minimality that lets V reach into a small clause. Recorded as a question
// for the author, not as a corpus entry that would pin one answer.
// Adjacency, on: a governing assigner must stand next to its assignee. The
// starred strings the lecture gives, V adverb NP, have no binary tree and the
// lecture draws none, so they are not here; what is here is the argument the
// lecture builds on them, that a verb raised to T would no longer be beside
// its object, and an ECM subject with an adverb adjoined to its TP.
corpusCase('(21a) as V-to-T: * John makes_i frequently t_i mistakes',
  "[TP [DP John] [T' [T [V makes_i] [T \u2205]] [VP [AdvP frequently] [V' [V t_i] [DP mistakes]]]]]", 1);
corpusCase('(23b) as adjunction to the embedded TP: * John believes sincerely English to be important',
  "[TP [DP John] [T' [T \u2205] [VP [V' [V believes] [TP [AdvP sincerely] [TP [DP English] [T' [T to] [VP [V' [V be] [AP important]]]]]]]]]]", 1);
corpusCase('(21b) John frequently makes mistakes', "[TP [DP John] [T' [T \u2205] [VP [AdvP frequently] [V' [V makes] [DP mistakes]]]]]", 0);
corpusCase('(22b) Mary speaks English fluently', "[TP [DP Mary] [T' [T \u2205] [VP [V' [V' [V speaks] [DP English]] [AdvP fluently]]]]]", 0);
corpusCase('(23a) John sincerely believes English to be important',
  "[TP [DP John] [T' [T \u2205] [VP [AdvP sincerely] [V' [V believes] [TP [DP English] [T' [T to] [VP [V' [V be] [AP [A important]]]]]]]]]]", 0);
corpusCase('(26) Mary gave the book to John', "[TP [DP Mary] [T' [T \u2205] [VP [V' [V' [V gave] [DP the book]] [PP [P' [P to] [DP John]]]]]]]", 0);
corpusCase('(31a) German, adjacency off: dass Hans gestern diesen Roman gekauft hat',
  "[CP [C' [C dass] [TP [DP Hans] [T' [VP [AdvP gestern] [V' [DP diesen Roman] [V gekauft]]] [T hat]]]]]", 0, false);
corpusCase('(32) John really did go there', "[TP [DP John] [T' [AdvP really] [T' [T did] [VP [V' [V go] [AdvP there]]]]]]", 0);
// Visibility: the Case Filter, not the theta criterion, is what separates these.
corpusCase('(35a) I believe John to be the best candidate',
  "[TP [DP I] [T' [T \u2205] [VP [V' [V believe] [TP [DP John] [T' [T to] [VP [V' [V be] [DP the best candidate]]]]]]]]]", 0);
corpusCase('(35b) * I hope John to be the best candidate',
  "[TP [DP I] [T' [T \u2205] [VP [V' [V hope] [CP [C' [C \u2205] [TP [DP John] [T' [T to] [VP [V' [V be] [DP the best candidate]]]]]]]]]]]", 1);
corpusCase('(36b) I hope PRO to be here', "[TP [DP I] [T' [T \u2205] [VP [V' [V hope] [CP [C' [C \u2205] [TP [DP PRO] [T' [T to] [VP [V' [V be] [AdvP here]]]]]]]]]]]", 0);
corpusCase('(37a) I expect there to be six reports on my desk',
  "[TP [DP I] [T' [T \u2205] [VP [V' [V expect] [TP [DP there] [T' [T to] [VP [V' [V be] [DP six reports]]]]]]]]]", 0);
// Trees the author drew that reported falsely before the filter judged the
// chain: a wh-phrase in Spec-CP, a question with T raised to C, a VP shell.
corpusCase('John heard the claim which that Bill made t (wh-chain gets Case at its base)',
  "[TP [DP John] [T' [T \u2205] [VP [V heard] [DP [D the] [NP [N claim] [CP [DP which_j] [C' [C that] [TP [DP Bill] [T' [T \u2205] [VP [V made] [DP t_j]]]]]]]]]]]", 0);
corpusCase('Who does John believe t to have been attacked t (chain gets Case at the ECM position)',
  "[CP [NP Who_i] [C' [C [T does_j] [C \u2205]] [TP [NP John] [T' [T t_j] [VP [V believe] [TP [NP t_i] [T' [T to] [VP [V have] [VP [V been] [VP [V attacked] [NP t_i]]]]]]]]]]]", 0);
corpusCase('We rolled the ball down the hill (VP shell; the object is governed by V raised into v)',
  "[TP [NP we_j] [T' [T \u2205] [vP [NP t_j] [v' [v [V rolled_i] [v \u2205]] [VP [NP the ball] [V' [V t_i] [PP [P down] [NP the hill]]]]]]]]", 0);
corpusCase('A nominal drawn on its own is a fragment, not judged', "[DP [D the] [NP apple]]", 0);
corpusCase('(37b) * I hope there to be six reports on my desk',
  "[TP [DP I] [T' [T \u2205] [VP [V' [V hope] [CP [C' [C \u2205] [TP [DP there] [T' [T to] [VP [V' [V be] [DP six reports]]]]]]]]]]]", 1);

console.log('=== Lecture 6, examples as labelled brackets ===\n');

// ---- Condition A / B, (8)-(11) --------------------------------------------
corpus('(8a) * managers expected that each other would leave',
  "[IP [DP the two managers_i] [I' [I \u2205] [VP [V expected] [CP [C that] [IP [DP each other_i] [I' [I would] [VP [V leave]]]]]]]]",
  { 'each other': 'anaphor' }, { n: 1, cond: 'A' });
corpus('(8b)   managers expected that they would leave',
  "[IP [DP the two managers_i] [I' [I \u2205] [VP [V expected] [CP [C that] [IP [DP they_i] [I' [I would] [VP [V leave]]]]]]]]",
  { 'they': 'pronoun' }, { n: 0 });
corpus('(9a)   managers expected each other to leave (ECM)',
  "[IP [DP the two managers_i] [I' [I \u2205] [VP [V expected] [IP [DP each other_i] [I' [I to] [VP [V leave]]]]]]]",
  { 'each other': 'anaphor' }, { n: 0 });
corpus('(9b) * managers expected them to leave',
  "[IP [DP the two managers_i] [I' [I \u2205] [VP [V expected] [IP [DP them_i] [I' [I to] [VP [V leave]]]]]]]",
  { 'them': 'pronoun' }, { n: 1, cond: 'B' });
corpus('(10a)  ... the secretaries to blame each other_j',
  "[IP [DP the two managers_i] [I' [I \u2205] [VP [V expected] [IP [DP the secretaries_j] [I' [I to] [VP [V blame] [DP each other_j]]]]]]]",
  { 'each other': 'anaphor' }, { n: 0 });
corpus('(10b) * ... the secretaries to blame each other_i',
  "[IP [DP the two managers_i] [I' [I \u2205] [VP [V expected] [IP [DP the secretaries_j] [I' [I to] [VP [V blame] [DP each other_i]]]]]]]",
  { 'each other': 'anaphor' }, { n: 1, cond: 'A' });
corpus('(11a) * ... the secretaries to blame them_j',
  "[IP [DP the two managers_i] [I' [I \u2205] [VP [V expected] [IP [DP the secretaries_j] [I' [I to] [VP [V blame] [DP them_j]]]]]]]",
  { 'them': 'pronoun' }, { n: 1, cond: 'B' });
corpus('(11b)   ... the secretaries to blame them_i',
  "[IP [DP the two managers_i] [I' [I \u2205] [VP [V expected] [IP [DP the secretaries_j] [I' [I to] [VP [V blame] [DP them_i]]]]]]]",
  { 'them': 'pronoun' }, { n: 0 });

// ---- picture-DPs, (12)-(15) -----------------------------------------------
corpus('(12a)   secretaries heard a story about each other',
  "[IP [DP the secretaries_j] [I' [I \u2205] [VP [V heard] [DP [D a] [NP [N story] [PP [P about] [DP each other_j]]]]]]]",
  { 'each other': 'anaphor' }, { n: 0 });
corpus("(12b) * secretaries heard the president's story about each other",
  "[IP [DP the secretaries_j] [I' [I \u2205] [VP [V heard] [DP [DP the president's_i] [D' [D e] [NP [N story] [PP [P about] [DP each other_j]]]]]]]]",
  { 'each other': 'anaphor' }, { n: 1, cond: 'A' });
corpus('(13a) * secretaries told stories about them_j',
  "[IP [DP the secretaries_j] [I' [I \u2205] [VP [V told] [DP [D e] [NP [N stories] [PP [P about] [DP them_j]]]]]]]",
  { 'them': 'pronoun' }, { n: 1, cond: 'B' });
corpus("(13b)   secretaries told the managers' stories about them_j",
  "[IP [DP the secretaries_j] [I' [I \u2205] [VP [V told] [DP [DP the managers'_i] [D' [D e] [NP [N stories] [PP [P about] [DP them_j]]]]]]]]",
  { 'them': 'pronoun' }, { n: 0 });
corpus('(14b) * John likes Mary\u2019s photo of himself',
  "[IP [DP John_j] [I' [I \u2205] [VP [V likes] [DP [DP Mary's_i] [D' [D e] [NP [N photo] [PP [P of] [DP himself_j]]]]]]]]",
  { 'himself': 'anaphor' }, { n: 1, cond: 'A' });
corpus('(14c)   John likes Mary_i\u2019s photo of herself_i',
  "[IP [DP John_j] [I' [I \u2205] [VP [V likes] [DP [DP Mary's_i] [D' [D e] [NP [N photo] [PP [P of] [DP herself_i]]]]]]]]",
  { 'herself': 'anaphor' }, { n: 0 });
corpus('(15c)   John likes her photo of him',
  "[IP [DP John_j] [I' [I \u2205] [VP [V likes] [DP [DP her_k] [D' [D e] [NP [N photo] [PP [P of] [DP him_j]]]]]]]]",
  { 'her': 'pronoun', 'him': 'pronoun' }, { n: 0 });

// ---- Condition C, (17)/(21) -----------------------------------------------
corpus('(17)    His secretaries blame John',
  "[IP [DP [DP His_i] [D' [D e] [NP [N secretaries]]]] [I' [I \u2205] [VP [V blame] [DP John_i]]]]",
  { 'John': 'r-expression' }, { n: 0 });
corpus('(21b) * He_i admires Bill_i',
  "[IP [DP He_i] [I' [I \u2205] [VP [V admires] [DP Bill_i]]]]",
  { 'Bill': 'r-expression' }, { n: 1, cond: 'C' });

// ---- NP-traces, (30)/(31) --------------------------------------------------
corpus('(30)    Mary is believed t by everyone',
  "[IP [DP Mary_j] [I' [I \u2205] [VP [V is] [VP [V' [V believed] [DP t_j]] [PP [P by] [DP everyone]]]]]]",
  null, { n: 0 });
corpus('(31a)   Bill seems t to be the best senator',
  "[IP [DP Bill_j] [I' [I \u2205] [VP [V seems] [IP [DP t_j] [I' [I to] [VP [V be] [DP the best senator]]]]]]]",
  null, { n: 0 });
corpus('(31b) * super-raising',
  "[IP [DP Bill_j] [I' [I \u2205] [VP [V seems] [CP [C that] [IP [DP it] [I' [I \u2205] [VP [V is] [VP [V' [V believed] [DP t_j]] [PP [P by] [DP everyone]]]]]]]]]]",
  null, { n: 1, cond: 'A' });

// ---- PRO, (43)-(51) --------------------------------------------------------
corpus('(43a) * ... Mary will invite PRO',
  "[IP [DP John] [I' [I \u2205] [VP [V wondered] [CP [AdvP whether] [C' [C e] [IP [DP Mary] [I' [I will] [VP [V invite] [DP PRO]]]]]]]]]",
  null, { n: 1, cond: 'PRO' });
corpus('(44a) * ... whether PRO should invite Mary',
  "[IP [DP John] [I' [I is] [AP [A sure] [CP [AdvP whether] [C' [C e] [IP [DP PRO] [I' [I should] [VP [V invite] [DP Mary]]]]]]]]]",
  null, { n: 1, cond: 'PRO' });
corpus('(45a) * Mary believed PRO to be the best candidate',
  "[IP [DP Mary] [I' [I \u2205] [VP [V believed] [IP [DP PRO] [I' [I to] [VP [V be] [DP the best candidate]]]]]]]",
  null, { n: 1, cond: 'PRO' });
corpus('(46a) * Bill preferred for PRO to write something new',
  "[IP [DP Bill_j] [I' [I \u2205] [VP [V preferred] [CP [C for] [IP [DP PRO_j] [I' [I to] [VP [V write] [DP something new]]]]]]]]",
  null, { n: 1, cond: 'PRO' });
corpus('(46b)   Bill preferred for Mary to write something new',
  "[IP [DP Bill] [I' [I \u2205] [VP [V preferred] [CP [C for] [IP [DP Mary] [I' [I to] [VP [V write] [DP something new]]]]]]]]",
  null, { n: 0 });
corpus('(51b) * John doesn\u2019t know if PRO to leave',
  "[IP [DP John] [I' [I \u2205] [VP [V know] [CP [C if] [IP [DP PRO] [I' [I to] [VP [V leave]]]]]]]]",
  null, { n: 1, cond: 'PRO' });
corpus('(51c)   John doesn\u2019t know whether PRO to leave',
  "[IP [DP John] [I' [I \u2205] [VP [V know] [CP [AdvP whether] [C' [C e] [IP [DP PRO] [I' [I to] [VP [V leave]]]]]]]]]",
  null, { n: 0 });
corpus('(34a)   Mary tried PRO to convince John',
  "[IP [DP Mary] [I' [I \u2205] [VP [V tried] [CP [C e] [IP [DP PRO] [I' [I to] [VP [V convince] [DP John]]]]]]]]",
  null, { n: 0 });
corpus('(50)    PRO to abandon the project would be regrettable',
  "[IP [CP [C e] [IP [DP PRO] [I' [I to] [VP [V abandon] [DP the project]]]]] [I' [I would] [VP [V be] [AP regrettable]]]]",
  null, { n: 0 });
corpus('(35b)   PRO to identify oneself here would be wrong',
  "[IP [CP [C e] [IP [DP PRO_i] [I' [I to] [VP [V identify] [DP oneself_i]]]]] [I' [I would] [VP [V be] [AP wrong]]]]",
  { 'oneself': 'anaphor' }, { n: 0 });

// ---- the importer's own guarantees ----------------------------------------
console.log('\n=== the importer refuses what it cannot build ===\n');
function rejects(name, brackets, key) {
  const p = parser(brackets);
  const keys = p.errors.map(e => e.key.replace('brackets.import.err.', ''));
  eq(name, keys.indexOf(key) >= 0, true);
}
// [IP Spec I VP] is the recoverable pattern, so it now reports the elided bar
// level rather than a bare arity complaint; a genuinely flat one still does.
rejects('三元分枝（标志语－中心语－补足语）', "[IP [DP a] [I b] [VP c]]", 'elidedBarLevel');
rejects('三元分枝（无法识别中心语）', "[IP [DP a] [DP b] [VP c]]", 'tooManyChildren');
rejects('缺标签', "[[DP John] [VP left]]", 'noLabel');
rejects('括号未闭合', "[IP [DP John]", 'unclosed');
rejects('完全没有括号', "John left", 'noBrackets');
{
  const p = parser("[IP [DP John] [I' [I \u2205] [VP [V left]]]]");
  eq('合法输入无错误', p.errors.length, 0);
  eq('单枝投射允许', Object.keys(p.nodes).length, 6);
  const warnKeys = k => parser(k).warnings.map(w => w.key.replace('brackets.import.warn.', ''));
  eq('[D\u00b0 D] 触发同名警告', warnKeys("[DP [D\u00b0 D] [NP [N book]]]").indexOf('categoryWord') >= 0, true);
  eq('无下标语迹触发警告', warnKeys("[IP [DP Mary] [I' [I \u2205] [VP [V believed] [DP t]]]]").indexOf('traceNoIndex') >= 0, true);
}
{
  const p = parser("[IP [DP Mary_j] [I' [I \u2205] [VP [V is] [VP [V' [V believed] [DP t_j]] [PP [P by] [DP everyone]]]]]]");
  const mary = Object.values(p.nodes).find(n => n.word === 'Mary');
  const tr = Object.values(p.nodes).find(n => n.isTrace);
  eq('语迹上的下标读作链，先行词标为拷贝', mary.isCopy === true && mary.movementGroup === 'j', true);
  eq('该先行词不带指称索引', mary.refIndex === undefined, true);
  eq('语迹带同一链指标', tr.movementGroup, 'j');
  const q = parser("[IP [DP the boys_i] [I' [I \u2205] [VP [V blame] [DP each other_i]]]]");
  const boys = Object.values(q.nodes).find(n => n.word === 'the boys');
  eq('无语迹时读作指称索引', boys.refIndex === 'i' && boys.movementGroup === undefined, true);
  eq('短语标签下的终端自动加三角', boys.triangle, true);
  const pr = parser("[IP [DP PRO] [I' [I to] [VP [V leave]]]]");
  eq('PRO 不加三角', Object.values(pr.nodes).find(n => n.word === 'PRO').triangle, false);
}


// ---- diagnosing a handout line pasted as-is --------------------------------
console.log('\n=== 诊断：讲义原文直接粘贴 ===\n');
{
  const line = "[Billj preferred very much [CP for [IP PROj to write something new]]]";
  const p = parser(line);
  const wk = p.warnings.map(w => w.key.replace('brackets.import.warn.', ''));
  eq('讲义原文现在可导入', p.errors.length, 0);
  eq('第一个词被当作标签一事仍被指出', wk.indexOf('likelyPartial') >= 0, true);
  eq('PROj 触发下标提示', wk.indexOf('lostSubscript') >= 0, true);
}
{
  // Billj: capitalised and ending in j, so it is reported on its own.
  const w = parser("[DP Billj]").warnings.map(x => x.key.replace('brackets.import.warn.', ''));
  eq('Billj 触发下标提示', w.indexOf('lostSubscript') >= 0, true);
}
{
  // Words that merely end in an index letter must stay quiet.
  const quiet = t => parser(t).warnings.filter(x => x.key.indexOf('lostSubscript') >= 0).length;
  eq('Mark 不误报', quiet("[DP Mark]"), 0);
  eq('them 不误报', quiet("[DP them]"), 0);
  eq('Bill 不误报', quiet("[DP Bill]"), 0);
  eq('John 不误报', quiet("[DP John]"), 0);
  eq('the book 不误报', quiet("[DP the book]"), 0);
  eq('children 不误报', quiet("[DP children]"), 0);
  eq('已写明下标的不再提示', quiet("[DP Bill_j]"), 0);
  eq('t 与 PRO 的裸下标一律提示', quiet("[DP ti]") + quiet("[DP PROk]"), 2);
}
{
  // A clause abbreviated to a terminal stays legitimate and silent.
  const p = parser("[IP [DP John] [I' [I \u2205] [VP [V said] [CP that Mary left]]]]");
  eq('缩写小句不报错', p.errors.length, 0);
}
{
  // A genuine category label with loose text still gets the symptom message.
  const r = parser("[CP for [IP [DP John] [I' [I to] [VP [V leave]]]]]");
  eq('CP 下的裸文字收成占位符', r.errors.length, 0);
  eq('并成为 CP 的第一个女儿',
     r.nodes[r.nodes[r.rootId].children[0]].label, '?');
}


// ---- the outermost bracket may be left implicit ---------------------------
console.log('\n=== 最外层括号可省略 ===\n');
{
  const keys = t => ({ e: parser(t).errors.map(x => x.key.split('.').pop()),
                       w: parser(t).warnings.map(x => x.key.split('.').pop()) });
  let r = parser("[DP John] [VP [V left]]");
  eq('只差最外层：可导入', r.errors.length, 0);
  eq('只差最外层：根标签为 ?，待填', r.nodes[r.rootId].label, '?');
  eq('只差最外层：两个女儿', r.nodes[r.rootId].children.length, 2);
  eq('并且不再为此发出提示', keys("[DP John] [VP [V left]]").w.length, 0);

  eq('讲义原文：顶层散落文字收成占位符',
     parser('John tried [CP [IP PRO to behave himself]]').errors.length, 0);
  eq('完全没有括号：明说需要写出结构', keys('John left').e[0], 'noBrackets');
  eq('完整括号不受影响', parser("[IP [DP John] [I' [I \u2205] [VP [V left]]]]").warnings
       .filter(x => x.key.indexOf('implicitTop') >= 0).length, 0);
  // The implicit root must not become a head or a governor.
  const root = parser("[DP John] [VP [V left]]").nodes[parser("[DP John] [VP [V left]]").rootId];
  eq('隐含根节点不是中心语', root.isHead, false);
}


// ---- ? placeholders --------------------------------------------------------
console.log('\n=== ? 占位符 ===\n');
{
  const r = parser('John wondered [CP whether [IP Mary will invite Bill]]');
  eq('讲义原句现在可导入', r.errors.length, 0);
  const root = r.nodes[r.rootId];
  eq('隐含根有两个女儿', root.children.length, 2);
  eq('顶层散落文字成为占位符', r.nodes[root.children[0]].label, '?');
  eq('占位符保留原文', r.nodes[root.children[0]].word, 'John wondered');
  eq('占位符带三角', r.nodes[root.children[0]].triangle, true);
  const cp = r.nodes[root.children[1]];
  eq('CP 仍在右边', cp.label, 'CP');
  eq('whether 成为 CP 的左女儿', r.nodes[cp.children[0]].word, 'whether');
  eq('顺序未被打乱：小句在右', r.nodes[cp.children[1]].label, 'IP');
  // Three now: the two runs plus the implicit root, which is itself unlabelled.
  eq('共三个占位符（含隐含根）', Object.values(r.nodes).filter(n => n.label === '?').length, 3);
}
{
  // Order must survive when the loose text follows the bracket.
  const r = parser("[VP [V left] quickly]");
  eq('括号在前、文字在后时顺序保持', r.nodes[r.nodes[r.rootId].children[0]].label, 'V');
  eq('文字成为右女儿', r.nodes[r.nodes[r.rootId].children[1]].word, 'quickly');
}
{
  // Arity is still enforced, placeholders included.
  const e = parser("[IP a [DP b] [VP c]]").errors.map(x => x.key.split('.').pop());
  eq('占位符也计入女儿数', e.indexOf('tooManyChildren') >= 0, true);
  eq('三个显式女儿仍拒绝', parser("[IP [DP a] [I b] [VP c]]").errors.length, 1);
}
{
  // A bracket holding only text is still an ordinary terminal.
  const r = parser("[DP something new]");
  eq('只含文字的括号仍是终端', r.nodes[r.rootId].isLeaf, true);
  eq('且没有占位符', Object.values(r.nodes).filter(n => n.label === '?').length, 0);
}


// ---- reading the notation more closely (lecture 5, (70b)) ------------------
console.log('\n=== 讲义 5 (70b)：v-to-T 与 V-to-v ===\n');
{
  const full = "[TP [DP Mary_i] [T' T0 [vP t_i [v' [v\u00b0 [V\u00b0 gave]_j-v0] " +
               "[VP [NP the book] [V' t_j [PP to John]]]]]]]";
  const r = parser(full);
  eq('下标写全后无错误', r.errors.length, 0);
  eq('且没有留下占位符', Object.values(r.nodes).filter(n => n.label === '?').length, 0);
  const byWord = w => Object.values(r.nodes).find(n => n.word === w);
  eq('T0 读成空的 T 中心语', byWord('\u2205') && byWord('\u2205').label, 'T\u00b0');
  const nulls = Object.values(r.nodes).filter(n => n.word === '\u2205').map(n => n.label).sort();
  eq('两个空中心语分别是 T 与 v', nulls.join(','), 'T\u00b0,v\u00b0');
  const gave = byWord('gave');
  eq(']_j 归给刚闭合的成分', gave.movementGroup, 'j');
  eq('gave 因此成为移动者', gave.isCopy, true);
  const traces = Object.values(r.nodes).filter(n => n.isTrace);
  eq('两条链各有一个语迹', traces.length, 2);
  eq('语迹继承先行词的标签',
     traces.map(t => t.label).sort().join(','), 'DP,V\u00b0');
  eq('链未报缺先行词', r.warnings.filter(w => w.key.indexOf('chainNo') >= 0).length, 0);
}
{
  // With every subscript lost, the fixed symbols settle which letters were
  // indices, and the rest follow.
  const raw = "[TP Maryi [T' T0 [vP ti [v' [v\u00b0 [V\u00b0 gave]j-v0] " +
              "[VP [NP the book] [V' tj [PP to John]]]]]]]";
  const w = parser(raw).warnings.filter(x => x.key.indexOf('lostSubscript') >= 0)
                       .map(x => x.params.word).sort();
  eq('ti 与 tj 确认了 i 和 j，Maryi 随之被提示', w.join(','), 'Maryi,ti,tj');
}
{
  // A degree marker is required, so ordinary short words are left alone.
  const quiet = t => {
    const r = parser(t);
    return Object.values(r.nodes).filter(n => n.word === '\u2205').length;
  };
  eq('to 不被读成范畴符号', quiet("[I' to [VP [V left]]]"), 0);
  eq('for 不被读成范畴符号', quiet("[CP for [IP [DP John] [I' [I to] [VP [V leave]]]]]"), 0);
  eq('left 不被读成范畴符号', quiet("[VP left [DP John]]"), 0);
  eq('D\u00b0 被读成范畴符号', quiet("[DP D\u00b0 [NP [N book]]]"), 1);
}
{
  // Triangles mark abbreviation, so a one-word placeholder gets none.
  const r = parser("John wondered [CP whether [IP [DP Mary] [I' [I will] [VP [V leave]]]]]");
  const ph = Object.values(r.nodes).filter(n => n.label === '?');
  eq('多词占位符带三角', ph.find(n => n.word === 'John wondered').triangle, true);
  eq('单词占位符不带三角', ph.find(n => n.word === 'whether').triangle, false);
}


// ---- writing the subscripts back into the pasted text ---------------------
console.log('\n=== 一键补下标 ===\n');
{
  const raw = "[TP Maryi [T' T0 [vP ti [v' [v\u00b0 [V\u00b0 gave]j-v0] " +
              "[VP [NP the book] [V' tj [PP to John]]]]]]]";
  const fixes = parser(raw).warnings
    .filter(w => w.key.indexOf('lostSubscript') >= 0).map(w => w.params);
  eq('检测到三处', fixes.length, 3);
  const fixed = applyFixes(raw, fixes);
  eq('Maryi 已补', fixed.indexOf('Mary_i') >= 0, true);
  eq('ti 已补', fixed.indexOf('[vP t_i ') >= 0, true);
  eq('tj 已补', fixed.indexOf("[V' t_j ") >= 0, true);
  eq('补完后不再有下标提示',
     parser(fixed).warnings.filter(w => w.key.indexOf('lostSubscript') >= 0).length, 0);
  const r = parser(fixed);
  eq('补完后两条链都成立', Object.values(r.nodes).filter(n => n.isTrace).length, 2);
  eq('Mary 成为移动者',
     Object.values(r.nodes).find(n => n.word === 'Mary').isCopy, true);
  // Only whole words are touched.
  eq('不动更长的词', applyFixes('[DP tim]', [{ word: 'ti', fixed: 't_i' }]), '[DP tim]');
  eq('不动未被报告的词', applyFixes('[DP Bill]', [{ word: 'ti', fixed: 't_i' }]), '[DP Bill]');
  eq('紧贴括号的也补', applyFixes('[DP ti]', [{ word: 'ti', fixed: 't_i' }]), '[DP t_i]');
}


// ---- the elided bar level, and successive-cyclic wh-movement --------------
console.log('\n=== 讲义 (11b)：省略的 X\u2032 层与继续循环移位 ===\n');
{
  const flat = "[CP [NP Which book]j do [TP you think [CP tj'' that " +
               "[TP Paul pretended [CP tj' that [TP his daughter would read tj ]]]]]]";
  const p = parser(flat);
  const ek = p.errors.map(e => e.key.split('.').pop());
  eq('三女儿被认出是省略了 X\u2032 层', ek[0], 'elidedBarLevel');
  eq('可补层数为一', p.barLevels, 1);
  const lost = p.warnings.filter(w => w.key.indexOf('lostSubscript') >= 0).map(w => w.params.fixed).sort();
  eq('带撇号的语迹也提示补下标', lost.join(','), "t_j,t_j',t_j''");

  const fixed = rewriteBars(flat);
  eq('中心语被一并标注', fixed.indexOf("[C' [C do]") >= 0, true);
  eq('括号后的裸下标被读进去并写回', fixed.indexOf('[NP Which book]_j') >= 0, true);
  eq('补完后无错误', parser(fixed).errors.length, 0);
}
{
  // A head sitting FIRST is a flat phrase, not specifier-head-complement.
  const e = parser("[VP [V gave] [DP the book] [PP to John]]").errors.map(x => x.key.split('.').pop());
  eq('中心语在最前时拒绝补层', e[0], 'tooManyChildren');
  eq('四个女儿同样拒绝',
     parser("[CP [NP a] [C b] [TP c] [PP d]]").errors.map(x => x.key.split('.').pop())[0], 'tooManyChildren');
  // Head already labelled: still recoverable, and left as written.
  const r = parser("[CP [NP x] [C that] [TP y]]");
  eq('中心语已标注时也认得', r.barLevels, 1);
  eq('改写不动已标注的中心语',
     rewriteBars("[CP [NP x] [C that] [TP y]]").indexOf("[C' [C that] [TP y]]") >= 0, true);
}
{
  // The whole chain, once every constituent is bracketed.
  const TP = (s2, t, vp) => '[TP ' + s2 + " [T' " + t + ' ' + vp + ']]';
  const CP = (sp, c, tp) => '[CP ' + sp + " [C' " + c + ' ' + tp + ']]';
  const deep = CP("[NP t_j']", '[C that]',
    TP('[DP his daughter]', '[T would]', '[VP [V read] [NP t_j]]'));
  const mid = CP("[NP t_j'']", '[C that]',
    TP('[DP Paul]', '[T \u2205]', '[VP [V pretended] ' + deep + ']'));
  const full = CP('[NP Which book]_j', '[C do]',
    TP('[DP you]', '[T \u2205]', '[VP [V think] ' + mid + ']'));
  const q = parser(full);
  const ns = Object.values(q.nodes || {});
  eq('完整括号无错误无警告', q.errors.length + q.warnings.length, 0);
  eq('没有占位符', ns.filter(n => n.label === '?').length, 0);
  eq('一条链，三个语迹', ns.filter(n => n.isTrace).length, 3);
  eq('读作移位链', (q.readings || []).find(x => x.idx === 'j').kind, 'chain');
  eq('移动者是 wh 短语', ns.filter(n => n.isCopy).map(n => n.word).join(''), 'Which book');
  eq('语迹继承 NP 标签', ns.filter(n => n.isTrace).every(n => n.label === 'NP'), true);
}


// ---- an index belongs to what it is written on ----------------------------
console.log('\n=== 下标的归属与显示 ===\n');
{
  const r = parser("[TP his daughter would read t_j]");
  const tp = r.nodes[r.rootId];
  eq('多词小句不因内部语迹而带上索引', tp.refIndex === undefined && tp.movementGroup === undefined, true);
  eq('语迹的下标改用 sub 标记显示', tp.word, 'his daughter would read t<sub>j</sub>');
  // A genuine multi-word constituent keeps its own index.
  const q = parser("[IP [DP each other_i] [I' [I \u2205] [VP [V left]]]]");
  const dp = Object.values(q.nodes).find(n => n.word === 'each other');
  eq('多词成分自身的下标仍归节点', dp.refIndex, 'i');
  eq('且不留下划线', dp.word.indexOf('_') < 0, true);
  // A trace on its own is still a trace.
  const v = parser("[VP [V read] [NP t_j]]");
  const tr = Object.values(v.nodes).find(n => n.isTrace);
  eq('单独的语迹仍是语迹', tr && tr.movementGroup, 'j');
  eq('语迹的词为空', tr.word, '');
  // Words without an underscore are untouched.
  eq('无下标的词不受影响',
     Object.values(parser("[DP something new]").nodes).find(n => n.isLeaf).word, 'something new');
  // Primed traces inside a run are marked up too.
  eq('带撇号的语迹同样标成下标',
     Object.values(parser("[CP t_j'' that [TP [DP x] [T' [T \u2205] [VP [V y]]]]]").nodes)
       .find(n => n.label === '?').word.indexOf('t<sub>j</sub>') === 0, true);
}


// ---- a trace at the head of a run can be cut out --------------------------
console.log('\n=== 继续循环移位：前导语迹切分 ===\n');
{
  const src = "[CP [NP Which book]_j [C' [C do] [TP you think [CP t_j'' that " +
              "[TP Paul pretended [CP t_j' that [TP his daughter would read t_j]]]]]]]";
  const p = parser(src);
  eq('两处以语迹开头的文字段被认出', p.barLevels, 2);
  eq('报告为 traceInRun',
     p.warnings.filter(w => w.key.indexOf('traceInRun') >= 0).length, 2);
  eq('本身仍可导入（不是错误）', p.errors.length, 0);

  const r = parser(rewriteBars(src));
  const ns = Object.values(r.nodes);
  eq('补完后无错误', r.errors.length, 0);
  eq('两个中间落点成为真语迹', ns.filter(n => n.isTrace).length, 2);
  eq('索引 j 翻转成移位链', (r.readings || []).find(x => x.idx === 'j').kind, 'chain');
  eq('移动者是 wh 短语', ns.filter(n => n.isCopy).map(n => n.word).join(''), 'Which book');
  eq('语迹继承 NP 标签', ns.filter(n => n.isTrace).every(n => n.label === 'NP'), true);
  // The head of the recovered C' is the complementiser, not the trace.
  const cbars = Object.values(r.nodes).filter(n => n.label === "C'");
  eq('三个 C\u2032 都补出来了', cbars.length, 3);
  eq('每个 C\u2032 的中心语都是补语标句词，不是语迹',
     cbars.map(cb => r.nodes[cb.children[0]].word).sort().join(','), 'do,that,that');
}
{
  // Only a LEADING trace is cut: one at the end of a run would make a claim
  // about where it attaches.
  const r = parser("[TP his daughter would read t_j]");
  eq('末尾的语迹不切分', r.barLevels, 0);
  eq('该 TP 仍是一个终端', r.nodes[r.rootId].isLeaf, true);
  // A run that does not begin with a trace is left alone.
  eq('普通文字段不切分', parser("[CP you think [TP [DP x] [T' [T \u2205] [VP [V y]]]]]").barLevels, 0);
  // A lone trace run already becomes a trace node without any of this.
  const q = parser("[CP t_j [C' [C that] [TP [DP x] [T' [T \u2205] [VP [V y]]]]]]");
  eq('单独成段的语迹本来就成节点',
     Object.values(q.nodes).filter(n => n.isTrace).length, 1);
}


// ---- traces that stay inside a word ---------------------------------------
console.log('\n=== 词内语迹：链的识别与锚点算式 ===\n');
{
  // The index is carried only by a trace inside an unanalysed run.
  const r = parser("[IP [DP John_i] [I' [I \u2205] [VP was seen t_i]]]");
  eq('词内语迹仍使索引读作移位链',
     (r.readings || []).find(x => x.idx === 'i').kind, 'chain');
  const john = Object.values(r.nodes).find(n => n.word === 'John');
  eq('先行词因此成为移动者', john.isCopy === true && john.movementGroup === 'i', true);
  eq('且不带指称索引', john.refIndex === undefined, true);
  const vp = Object.values(r.nodes).find(n => n.label === 'VP');
  eq('承载它的节点没有被拉进链', vp.movementGroup === undefined && vp.isCopy === undefined, true);
  eq('语迹的下标仍显示为下标', vp.word, 'was seen t<sub>i</sub>');
}
{
  const R = (text, baseline) => ({ text: text, baseline: baseline || 'normal', italic: false, bold: false });
  const runs = [R('his daughter would read t'), R('j', 'sub')];
  const total = anchors.measureRunsReal(runs, 16);
  const got = anchors.traceAnchorsFromRuns(runs, total);
  eq('找到一个锚点', got.length, 1);
  eq('链指标读对', got[0].group, 'j');
  const pre = anchors.measureRunsReal([R('his daughter would read ')], 16);
  const tw = anchors.measureRunsReal([R('t')], 16);
  eq('偏移＝前缀＋字形一半－总宽一半',
     Math.abs(got[0].dx - (pre + tw / 2 - total / 2)) < 0.01, true);
  eq('锚点落在词的右半边', got[0].dx > 0, true);
  // Things that are not traces produce nothing.
  const none = rs => anchors.traceAnchorsFromRuns(rs, anchors.measureRunsReal(rs, 16)).length;
  eq('带下标的普通词不算', none([R('Which book'), R('j', 'sub')]), 0);
  eq('以 t 结尾的词不算', none([R('sat'), R('2', 'sub')]), 0);
  eq('没有下标的 t 不算', none([R('read t')]), 0);
  eq('孤立的 t 不算', none([R('t')]), 0);
}


// ---- cutting the base trace out so a derivation can be shown --------------
console.log('\n=== 基位语迹切成节点 ===\n');
{
  const flat = "[CP [NP Which book]_j [C' [C do] [TP you think [CP t_j'' that " +
               "[TP Paul pretended [CP t_j' that [TP his daughter would read t_j]]]]]]]";
  const staged = rewriteBars(flat);
  const p = parser(staged);
  eq('末尾的基位语迹被认出', p.traceNodes, 1);
  eq('并说明它没有节点',
     p.warnings.filter(w => w.key.indexOf('traceAtRunEnd') >= 0).length, 1);

  const cut = cutTraces(staged);
  eq('切出的语迹取移动者的范畴', cut.indexOf('[NP t_j]') >= 0, true);
  const r = parser(cut);
  const ns = Object.values(r.nodes);
  eq('切完无错误', r.errors.length, 0);
  eq('三个语迹全部成为节点', ns.filter(n => n.isTrace).length, 3);
  eq('链共四个成员，可演三跳',
     ns.filter(n => n.movementGroup === 'j').length, 4);
  eq('语迹标签一致继承', ns.filter(n => n.isTrace).every(n => n.label === 'NP'), true);
  eq('再无可切的基位语迹', parser(cut).traceNodes, 0);
}
{
  // Only a run ENDING in a trace is cut, and only when there is other text.
  eq('末尾不是语迹的不切', parser("[VP [V read] [DP the book]]").traceNodes, 0);
  eq('整段就是语迹的不切', parser("[VP [V read] [NP t_j]]").traceNodes, 0);
  eq('开头是语迹的归 X\u2032 那一档', parser("[CP t_j that [TP [DP x] [T' [T \u2205] [VP [V y]]]]]").traceNodes, 0);
  eq('没有可切的返回 null', cutTraces("[VP [V read] [NP t_j]]"), null);
}


// ---- PRO glued to the words after it --------------------------------------
console.log('\n=== 前导 PRO 切分 ===\n');
{
  const src = "John_j is not sure [CP whether [IP PRO_j should invite Mary]]";
  const p = parser(src);
  eq('认出可切的 PRO', p.barLevels, 1);
  eq('并给出说明', p.warnings.filter(w => w.key.indexOf('proInRun') >= 0).length, 1);

  const fixed = rewriteBars(src);
  eq('切出来并标为 DP', fixed.indexOf('[IP [DP PRO_j] should invite Mary]') >= 0, true);
  const r = parser(fixed);
  const pro = Object.values(r.nodes).find(n => n.label === 'DP');
  eq('成为真节点', pro !== undefined, true);
  eq('并被识别为 PRO', r.nodes && Object.values(r.nodes).some(n => n.word === 'PRO'), true);
  eq('指标读出来', pro.refIndex, 'j');
  // …but the check is still suspended, and that is the point.
  eq('占位符仍在，判定仍暂停',
     Object.values(r.nodes).filter(n => n.label === '?').length > 0, true);
}
{
  // Only a CLAUSE bracket, only a LEADING PRO, only with other words after it.
  eq('非小句不切', parser("[VP PRO invite Mary]").barLevels, 0);
  eq('PRO 不在开头不切', parser("[IP Mary invited PRO]").barLevels, 0);
  eq('整段就是 PRO 的不切', parser("[IP PRO_j [I' [I to] [VP [V leave]]]]").barLevels, 0);
  eq('小写 pro 不切', parser("[IP pro should invite Mary]").barLevels, 0);
}


// ---- the implicit root says it is unlabelled ------------------------------
console.log('\n=== 隐含根节点 ===\n');
{
  const r = parser("[DP John] [VP [V left]]");
  eq('根节点标为 ?', r.nodes[r.rootId].label, '?');
  eq('因此计入待补占位',
     Object.values(r.nodes).filter(n => n.label === '?').length, 1);
  eq('但不是中心语', r.nodes[r.rootId].isHead, false);
  // Even when every daughter IS a head, ? must not become a complex X-zero:
  // the root m-commands the whole tree.
  const q = parser("[C for] [I to]");
  eq('女儿全是中心语时根仍不是中心语', q.nodes[q.rootId].isHead, false);
  // Serialising leaves the outermost bracket out, as the source did.
  eq('写回时不补最外层括号',
     rewriteBars("John_j is not sure [CP whether [IP PRO_j should invite Mary]]").indexOf('[?') < 0, true);
}

// ===========================================================================
// SUBJACENCY. Each tree below is written to match the handout's own figure
// node for node, so the counts the checker produces can be compared with the
// counts the handout states in its prose. `sub` names the bounding nodes the
// handout says the step crosses, in the order the steps are taken (innermost
// first), and asserts both the count and the labels.
//
// The subordinator of an adjunct clause sits in SPEC of CP, not in C-zero:
// that is what the figures show, and it is the whole reason the adjunct clause
// is an island. Writing it as [C after] would leave the specifier free and the
// arithmetic would no longer match the handout.
// ===========================================================================
console.log('\n=== Subjacency：界限节点与孤岛 ===\n');

// steps: array of expected crossed-label lists, innermost step first.
// A step is a violation when its list is longer than one.
function sub(name, brackets, steps, bounding) {
  const r = judge(brackets, null, 'gc', bounding);
  if (r.parseError) { fail++; bad.push('  FAIL  ' + name + '\n           parse error: ' + r.parseError); return; }
  const got = r.violations.filter(v => v.condition === 'subjacency');
  const want = steps.filter(a => a.length > 1);
  eq(name + ' [违规数]', got.length, want.length);
  for (let i = 0; i < want.length && i < got.length; i++) {
    eq(name + ' [跨过几个]', got[i].crossedCount, want[i].length);
    eq(name + ' [跨过哪些]', got[i].crossedLabels, want[i].join(', '));
  }
}

sub('(1a) * wh-孤岛，why 占据中间 Spec-CP',
  "[CP [NP Who_j] [C' [C did] [TP [NP you] [T' [T \u2205] [VP [V' [V ask] [CP [AdvP why_k] [C' [C \u2205] [TP [Spec t_j] [T' [T will] [VP [V' [V' [V read] [NP [Det this] [N' [N novel]]]] [AdvP t_k]]]]]]]]]]]]]",
  [['TP', 'TP']]);

sub('(2b) ? 名词补语从句，中间 Spec-CP 可用',
  "[CP [NP Who_j] [C' [C have] [TP [NP you] [T' [T \u2205] [VP [V' [V heard] [NP [Det the] [N' [N rumor] [CP [Spec t_j] [C' [C that] [TP [NP Paul] [T' [T would] [VP [V' [V' [V meet] [NP t_j]] [AdvP tomorrow]]]]]]]]]]]]]]]",
  [['TP'], ['NP', 'TP']]);

sub('(3b) * 关系从句，关系代词 who 占据 Spec-CP',
  "[CP [NP Which novel_j] [C' [C did] [TP [NP you] [T' [T \u2205] [VP [V' [V meet] [NP [Det the] [N' [N' [N writer]] [CP [NP who_i] [C' [C \u2205] [TP [Spec t_i] [T' [T \u2205] [VP [V' [V wrote] [NP t_j]]]]]]]]]]]]]]]",
  [['TP', 'NP', 'TP']]);

sub('(4b) * 关系从句，分析一：中间落点可用，违规在第二步',
  "[CP [NP Which author_j] [C' [C did] [TP [NP you] [T' [T \u2205] [VP [V' [V read] [NP [Det the] [N' [N' [N novel]] [CP [Spec t_j] [C' [C that] [TP [Spec t_j] [T' [T \u2205] [VP [V' [V wrote] [NP \u2205]]]]]]]]]]]]]]]",
  [['TP'], ['NP', 'TP']]);

sub('(4b) * 关系从句，分析二：空算子 Op 占据 Spec-CP',
  "[CP [NP Which author_j] [C' [C did] [TP [NP you] [T' [T \u2205] [VP [V' [V read] [NP [Det the] [N' [N' [N novel_i]] [CP [NP Op_i] [C' [C that] [TP [Spec t_j] [T' [T \u2205] [VP [V' [V wrote] [NP t_i]]]]]]]]]]]]]]]",
  [['TP', 'NP', 'TP']]);

sub('(5)  * 附加语从句，after 占据 Spec-CP',
  "[CP [NP Which book_j] [C' [C did] [TP [NP you] [T' [T \u2205] [VP [V' [V' [V visit] [NP Japan]] [CP [AdvP after] [C' [C \u2205] [TP [NP you] [T' [T \u2205] [VP [V' [V read] [NP t_j]]]]]]]]]]]]]",
  [['TP', 'TP']]);

sub('(6)  * 附加语从句，when 占据 Spec-CP',
  "[CP [NP Who_j] [C' [C did] [TP [NP you] [T' [T \u2205] [VP [V' [V' [V visit] [NP Boston]] [CP [AdvP when] [C' [C \u2205] [TP [Spec t_j] [T' [T \u2205] [VP [V' [V' [V graduated]] [PP [P' [P from] [NP MIT]]]]]]]]]]]]]]]",
  [['TP', 'TP']]);

sub('(8b) * 句子性主语',
  "[CP [NP Which book_j] [C' [C did] [TP [NP [N' [N \u2205] [CP [Spec t_j] [C' [C that] [TP [NP Mary] [T' [T \u2205] [VP [V' [V finished] [NP t_j]]]]]]]]] [T' [T \u2205] [VP [V' [V surprise] [NP John]]]]]]]",
  [['TP'], ['NP', 'TP']]);

sub('(15)   动词补语从句是唯一的非孤岛：循环移位，合法',
  "[CP [NP Which book_j] [C' [C do] [TP [NP you] [T' [T \u2205] [VP [V' [V think] [CP [Spec t_j] [C' [C that] [TP [NP Paul] [T' [T \u2205] [VP [V' [V pretended] [CP [Spec t_j] [C' [C that] [TP [NP his daughter] [T' [T would] [VP [V' [V read] [NP t_j]]]]]]]]]]]]]]]]]]]",
  [['TP'], ['TP'], ['TP']]);

// The same sentence with the intermediate traces left undrawn. The step is now
// long and the verdict is a violation — which is right, since successive-cyclic
// movement is required, not optional — but the message must say that a landing
// site was free rather than blaming an island.
{
  const lazy = "[CP [NP Which book_j] [C' [C do] [TP [NP you] [T' [T \u2205] [VP [V' [V think] [CP [C' [C that] [TP [NP Mary] [T' [T \u2205] [VP [V' [V read] [NP t_j]]]]]]]]]]]]]";
  const r = judge(lazy, null, 'gc');
  const v = r.violations.filter(x => x.condition === 'subjacency');
  eq('(7) 未画中间语迹：仍判违规', v.length, 1);
  eq('(7) 未画中间语迹：措辞为「中间落点空着」', v[0] && v[0].reason, 'movement.violation.subjacencyFree');
  const r2 = judge(
    "[CP [NP Who_j] [C' [C did] [TP [NP you] [T' [T \u2205] [VP [V' [V ask] [CP [AdvP why_k] [C' [C \u2205] [TP [Spec t_j] [T' [T will] [VP [V' [V' [V read] [NP [Det this] [N' [N novel]]]] [AdvP t_k]]]]]]]]]]]]]",
    null, 'gc');
  const r2nodes = r2.nodes;
  const blocked = r2.violations.filter(x => x.condition === 'subjacency');
  eq('(1a) 中间落点被占：措辞为「无落点」', blocked[0] && blocked[0].reason, 'movement.violation.subjacencyBlocked');
  eq('(1a) 且指名占位者',
     blocked[0] && r2nodes[blocked[0].blockerId] && r2nodes[blocked[0].blockerId].word, 'why');
}

// The parameter. Italian bounds on NP(DP) and CP, not on TP, which is why the
// wh-island effect is absent there. The same tree, judged under two settings.
{
  const italian = "[CP [NP a cui_j] [C' [C \u2205] [TP [NP mi] [T' [T \u2205] [VP [V' [V domando] [CP [NP che storie_i] [C' [C \u2205] [TP [NP pro] [T' [T abbiano] [VP [V' [V' [V raccontato] [NP t_i]] [NP t_j]]]]]]]]]]]]]";
  const en = judge(italian, null, 'gc', ['TP','IP','NP','DP']).violations.filter(v => v.condition === 'subjacency');
  eq('(16) 按英语界限节点：违反（跨两个 TP）', en.length, 1);
  const it = judge(italian, null, 'gc', ['NP','DP','CP']).violations.filter(v => v.condition === 'subjacency');
  eq('(16) 按意大利语界限节点：不违反', it.length, 0);
}

// The same nominal drawn both ways must give the same count. This is what the
// collapse rule buys: the verdict follows the theory, not the notation.
{
  const shell = "[CP [DP What_j] [C' [C did] [TP [DP you] [T' [T \u2205] [VP [V' [V see] [DP [D a] [NP [N' [N picture] [PP [P' [P of] [DP t_j]]]]]]]]]]]]";
  const bare  = "[CP [NP What_j] [C' [C did] [TP [NP you] [T' [T \u2205] [VP [V' [V see] [NP [Det a] [N' [N picture] [PP [P' [P of] [NP t_j]]]]]]]]]]]";
  const a = judge(shell, null, 'gc').violations.filter(v => v.condition === 'subjacency');
  const b = judge(bare,  null, 'gc').violations.filter(v => v.condition === 'subjacency');
  eq('DP 壳写法：跨过 2 个', a.length && a[0].crossedCount, 2);
  eq('无壳写法：跨过 2 个', b.length && b[0].crossedCount, 2);
  eq('两种画法数目一致', a.length && a[0].crossedCount, b.length && b[0].crossedCount);
}

// ===========================================================================
// RELATIVIZED MINIMALITY. Every example of the handout's section 6, all three
// dependency types. The rigid version of Minimality blocks on any closer head
// and would leave almost none of these standing — `that` intervenes in (42a),
// `to` and `be likely` in (41a), and the handout calls both licit. The
// relativized version asks what the intervener could ITSELF have been.
//
// Nothing is judged here yet: this is the machinery the ECP will rest on, put
// under test before anything is built on it.
// ===========================================================================
console.log('\n=== 相对最简性：同类才拦 ===\n');
{
  const E = '\u2205';
  const CASES = [
  ['(39b) ✓ could 提升到 C',
   "[CP [C could_i] [IP [NP you] [I' [I t_i] [VP [V' [V' [V have]] [VP [V' [V done] [NP such a thing]]]]]]]]",
   'i', true],
  ['(39c) * have 越过 could',
   "[CP [C Have_j] [IP [NP you] [I' [I could] [VP [V' [V t_j] [VP [V' [V done] [NP such a thing]]]]]]]]",
   'j', false],
  ['(41a) ✓ 提升，中间无主语',
   "[IP [NP John_i] [I' [I " + E + "] [VP [V' [V seems] [IP [NP t_i] [I' [I to] [VP [V' [V be likely] [IP [NP t_i] [I' [I to] [VP [V' [V win]]]]]]]]]]]]]",
   'i', true],
  ['(41b) * 超级提升，it 挡在中间',
   "[IP [NP John_i] [I' [I " + E + "] [VP [V' [V seems] [CP [C that] [IP [NP it] [I' [I is] [VP [V' [V likely] [IP [NP t_i] [I' [I to] [VP [V' [V win]]]]]]]]]]]]]]",
   'i', false],
  ['(42a) ✓ how 跨 that',
   "[CP [AdvP How_j] [C' [C do] [IP [NP you] [I' [I " + E + "] [VP [V' [V think] [CP [AdvP t_j] [C' [C that] [IP [NP John] [I' [I could] [VP [V' [V' [V solve] [NP this problem]] [AdvP t_j]]]]]]]]]]]]]",
   'j', true],
  ['(42b) * how 越过 what',
   "[CP [AdvP How_j] [C' [C do] [IP [NP you] [I' [I " + E + "] [VP [V' [V wonder] [CP [NP what_i] [C' [C " + E + "] [IP [NP John] [I' [I could] [VP [V' [V' [V solve] [NP t_i]] [AdvP t_j]]]]]]]]]]]]]",
   'j', false],
  ['(42c) * who 越过 because',
   "[CP [NP Who_j] [C' [C will] [IP [NP you] [I' [I " + E + "] [VP [V' [V' [V go to Japan]] [CP [AdvP because] [C' [C " + E + "] [IP [NP t_j] [I' [I " + E + "] [VP [V' [V had a great plan]]]]]]]]]]]]]",
   'j', false],
  ['(43a) ✓ why 跨 that，低位解读可得',
   "[CP [AdvP Why_j] [C' [C did] [IP [NP they] [I' [I " + E + "] [VP [V' [V say] [CP [AdvP t_j] [C' [C that] [IP [NP John] [I' [I was] [VP [V' [V' [V fired]] [AdvP t_j]]]]]]]]]]]]]",
   'j', true],
  ['(43b) * why 越过 how',
   "[CP [AdvP Why_j] [C' [C did] [IP [NP they] [I' [I " + E + "] [VP [V' [V ask] [CP [AdvP how_i] [C' [C " + E + "] [IP [NP John] [I' [I was] [VP [V' [V' [V' [V fired]] [AdvP t_i]] [AdvP t_j]]]]]]]]]]]]]",
   'j', false],
  ];
  CASES.forEach(function (c) {
    const r = judgeRM(c[1]);
    if (r.parseError) { fail++; bad.push('  FAIL  ' + c[0] + '\n           parse error: ' + r.parseError); return; }
    const ch = r.api.chainLandingKinds(c[2]);
    if (!ch || ch.length < 2) { fail++; bad.push('  FAIL  ' + c[0] + '\n           no chain'); return; }
    eq(c[0], r.api.antecedentGoverns(ch[1].node.id, ch[0].node.id), c[3]);
  });
}

// ===========================================================================
// THE ECP. Two routes to proper government and one is enough: theta-government,
// which is being the complement of a head, or antecedent-government, which is
// Relativized Minimality. That split IS the handout's table: an object is the
// complement of the verb and so is never an ECP violation, while a subject and
// an adjunct have only the second route and die when the intermediate Spec-CP
// is taken. Marginal on the left of the table, out on the right.
// ===========================================================================
console.log('\n=== ECP：恰当管辖 ===\n');
{
  const E = '\u2205';
  const CASES = [['(18a) ? 提取宾语：受题元管辖',
  "[CP [NP What_i] [C' [C do] [IP [NP you] [I' [I " + E + "] [VP [V' [V wonder] [CP [AdvP why_k] [C' [C " + E + "] [IP [NP John] [I' [I " + E + "] [VP [V' [V' [V bought] [NP t_i]] [AdvP t_k]]]]]]]]]]]]]", false],
 // (18b) * subject — no theta-government, and the intermediate Spec-CP is taken
 ['(18b) * 提取主语：中间落点被占',
  "[CP [NP Who_i] [C' [C do] [IP [NP you] [I' [I " + E + "] [VP [V' [V wonder] [CP [NP what_k] [C' [C " + E + "] [IP [NP t_i] [I' [I " + E + "] [VP [V' [V bought] [NP t_k]]]]]]]]]]]]]", true, 'what'],
 // (18c) * adjunct
 ['(18c) * 提取状语：中间落点被占',
  "[CP [AdvP Why_j] [C' [C did] [IP [NP he] [I' [I " + E + "] [VP [V' [V ask] [CP [NP who_i] [C' [C " + E + "] [IP [NP t_i] [I' [I will] [VP [V' [V' [V read] [NP this novel]] [AdvP t_j]]]]]]]]]]]]]", true, 'who'],
 // A clean long extraction: object of an embedded complement clause
 ['✓ 无孤岛，提取宾语',
  "[CP [NP What_i] [C' [C do] [IP [NP you] [I' [I " + E + "] [VP [V' [V think] [CP [NP t_i] [C' [C that] [IP [NP John] [I' [I " + E + "] [VP [V' [V bought] [NP t_i]]]]]]]]]]]]]", false],
 // Adjunct across `that`, with the intermediate trace drawn: RM lets it through
 ['✓ 状语跨 that，画了中间语迹',
  "[CP [AdvP How_j] [C' [C do] [IP [NP you] [I' [I " + E + "] [VP [V' [V think] [CP [AdvP t_j] [C' [C that] [IP [NP John] [I' [I could] [VP [V' [V' [V solve] [NP this problem]] [AdvP t_j]]]]]]]]]]]]]", false],
 // Subject across `that` with the intermediate trace: also fine under RM
 ['✓ 主语跨 that，画了中间语迹',
  "[CP [NP Who_i] [C' [C do] [IP [NP you] [I' [I " + E + "] [VP [V' [V think] [CP [NP t_i] [C' [C that] [IP [NP t_i] [I' [I " + E + "] [VP [V' [V left]]]]]]]]]]]]]", false]
];
  CASES.forEach(function (c) {
    const r = judgeECP(c[1]);
    if (r.parseError) { fail++; bad.push('  FAIL  ' + c[0] + '\n           parse error: ' + r.parseError); return; }
    const v = r.api.checkECP();
    eq(c[0], v.length > 0, c[2]);
    // Being right for the wrong reason is worth nothing: where the handout
    // names the intervener, check that it is the one reported.
    if (c[3]) {
      const b = v.length && v[0].blockerId !== null ? (r.nodes[v[0].blockerId].word || r.nodes[v[0].blockerId].label) : null;
      eq(c[0] + ' [拦路者]', b, c[3]);
    }
  });
}

// ---- reconstruction: Condition A at any position of the chain ------------
// The LF handout's section 7, through the importer. Each of these was starred
// on the anaphor or the NP-trace before v278; the handout gives them all as
// well formed, and the phrase is now read at its trace as well.
console.log('\n=== reconstruction ===');
corpus('(81a)   Which picture of himself_i will John_i sell t',
  "[CP [DP [D which] [NP [N picture] [PP [P of] [DP himself_i]]]]_j [C' [C will] [IP [DP John_i] [I' [I ∅] [VP [V sell] [DP t_j]]]]]]",
  { 'himself': 'anaphor' }, { n: 0 });
corpus('(81a′) * Which picture of himself_i will John_k sell t   (control)',
  "[CP [DP [D which] [NP [N picture] [PP [P of] [DP himself_i]]]]_j [C' [C will] [IP [DP John_k] [I' [I ∅] [VP [V sell] [DP t_j]]]]]]",
  { 'himself': 'anaphor' }, { n: 1, cond: 'A' });
corpus('(83a)   Which picture of himself_i does John_i think that Jane will sell t',
  "[CP [DP [D which] [NP [N picture] [PP [P of] [DP himself_i]]]]_j [C' [C does] [IP [DP John_i] [I' [I ∅] [VP [V think] [CP [DP t_j] [C' [C that] [IP [DP Jane] [I' [I will] [VP [V sell] [DP t_j]]]]]]]]]]]",
  { 'himself': 'anaphor' }, { n: 0 });
corpus('(85a)   Which picture of himself_i does Jane think that John_i will sell t',
  "[CP [DP [D which] [NP [N picture] [PP [P of] [DP himself_i]]]]_j [C' [C does] [IP [DP Jane] [I' [I ∅] [VP [V think] [CP [DP t_j] [C' [C that] [IP [DP John_i] [I' [I will] [VP [V sell] [DP t_j]]]]]]]]]]]",
  { 'himself': 'anaphor' }, { n: 0 });
corpus('(88b)   How likely t_j to win is John_j',
  "[CP [AP [Adv how] [A' [A likely] [IP [DP t_j] [I' [I to] [VP [V win]]]]]]_k [C' [C is] [IP [DP John_j] [I' [I ∅] [AP t_k]]]]]",
  null, { n: 0 });
corpus('(99a)   [Criticize himself_i] John_i never will t',
  "[IP [VP [V criticize] [DP himself_i]]_j [IP [DP John_i] [I' [I will] [VP t_j]]]]",
  { 'himself': 'anaphor' }, { n: 0 });

console.log('\n' + '='.repeat(62));
if (bad.length) bad.forEach(b => console.log(b));
console.log((fail ? 'CORPUS FAILED — ' : 'CORPUS PASSED — ') + pass + ' passed, ' + fail + ' failed, ' + (pass + fail) + ' checks');
process.exit(fail ? 1 : 0);
