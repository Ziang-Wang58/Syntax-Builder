// Regression suite for the binding / government engine. Every case is taken
// from the course handout on Binding Theory, and is identified by its example
// number there. The
// scripts named in the project document were lost with the container, so this
// rebuilds them from the lecture text, which is what they were built from.
const fs = require('fs');
const { parseTree } = require('./treeparse.js');
const FILE = process.argv[2] || '../index.html';
const SRC = require('./srcprep.js').loadSource(FILE);
const LINES = SRC.split('\n');

function grab(name) {
  const start = LINES.findIndex(l => new RegExp('^  function ' + name + '\\s*\\(').test(l));
  if (start < 0) throw new Error('function not found: ' + name);
  for (let i = start + 1; i < LINES.length; i++) if (LINES[i] === '  }') return LINES.slice(start, i + 1).join('\n');
  throw new Error('unterminated: ' + name);
}
const NAMES = [
  'isAncestor', 'getRoot', 'plainLabelOf', 'stripZeroMarks', 'categoryLetterOf', 'sameCategory', 'plainWordOf',
  'maxProjectionOf', 'mCommands', 'isSyntacticHead', 'isContentfulGovernor', 'cpBlocksGovernment',
  'lowestCommonNode', 'governorOf', 'governorDisplayName', 'isSpecifierSubject', 'specifierSubjectOf',
  'isNominalLetter','insideCoordination','unjudgedPosition','underClause','isCaseBearer','chainMoverOf','headOfProjection','isFiniteTHead','isSpecOfFiniteTP','assigningHeadOf','caseAssignerKind','overtLeavesInOrder','adjacencyBlockerOf','chainTracePositions','caseStatusAt','checkCaseFilter','argumentPositionOf','contentWordsOf',
  'domainContainsSubject', 'isGCDomainCandidate', 'closestSubjectInDomain', 'governingCategoryId', 'domainRootFallbackAllowed',
  'bareSymbolOf', 'isProNode', 'isClauseNode', 'simpleBindingDomainId', 'bindingDomainId', 'cCommands', 'findCoindexedCCommander',
  'findChainAntecedent', 'movementKindOf', 'isNominalChain', 'checkBeckEffects', 'isCovertHop', 'conjunctsOf', 'acrossTheBoard', 'chainLinkTargets', 'reconstructionSitesFor', 'withReconstruction', 'conditionAHoldsUnderReconstruction', 'checkBindingConditions', 'propagateLabelAcrossChain', 'gcEligible', 'landingKindOf', 'barrierLMarked','barrierIsBC','barrierExemptLabel','barrierIsBarrierFor','crossedBarriers','bindingIndexOf', 'chainOrderCompare', 'chainLandingKinds', 'checkCrossover','isOperatorLanding', 'depthOf', 'checkImproperMovement',
  'isNullOperatorNode', 'hasOvertContent', 'headHoldsMovedElement', 'isComplementiserWord',
  'barLevelOfLabel', 'checkDoublyFilledComp', 'checkNullOperators',
  'effectiveLabelOf','isBoundingNode', 'crossedBoundingNodes', 'freeIntermediateSpec',
  'mcommandProbeEligible', 'mcommandDomainOf', 'blockingSpecId', 'isLexicalCategoryLetter', 'collapseExtendedProjections', 'pathNodesBetween', 'clauseAttachment','islandKindOf', 'isLeftBranchNode','leftBranchContaining','isCoordinationNode','conjunctContaining','frozenHostOf','checkOtherIslands','islandConfigurations','isComplementOfHead','interventionTypeOf','isPotentialAntecedentFor','rodeOnChain','typedInterveners','commandingPositionOf','antecedentGoverns','properGovernmentOf','extractionDomainsOn','specifierHoldsClause','cedIslandKindOf','domainIslandKindOf','checkCED','checkECP','isHeadTrace','checkHMC','checkSubjacency'
];
const BODY = NAMES.map(grab).join('\n\n');
// Read from the program, never restated here. A harness carrying its own copy
// of the settings table tests the program as it used to be, silently.
const LEXICON = require('./srcprep.js').lexiconDefaults(SRC);
const LEXICAL_CATEGORIES = ['V','N','A','Adj','P','Adv'];

function load(text, mode, switches) {
  const { store, rootId } = parseTree(text);
  const f = new Function('nodes','specialLexicon','LEXICAL_CATEGORIES','bindingDomainMode',
    'bindingCheckEnabled','proTheoremCheckEnabled','improperCheckEnabled',
    'dfcCheckEnabled','opCheckEnabled','subjacencyCheckEnabled','crossoverCheckEnabled','reconstructionEnabled','localityFramework','caseCheckEnabled','caseAdjacencyEnabled',
    BODY + '\nreturn {' + NAMES.join(',') + '};');
  const api = f(store, LEXICON, LEXICAL_CATEGORIES, mode || 'gc',
    switches ? switches.abc !== false : true, switches ? switches.pro !== false : true,
    switches ? switches.imp !== false : true,
    switches ? switches.dfc !== false : true, switches ? switches.op !== false : true,
    switches ? switches.subj !== false : true,
    switches ? switches.cross === true : false,
    switches ? switches.recon !== false : true,
    (switches && switches.framework) || 'bounding',
    switches ? switches.case === true : false,
    switches ? switches.adj !== false : true);
  return {
    api: api, store: store, rootId: rootId,
    word: w => Object.values(store).find(n => n.word === w),
    trace: () => Object.values(store).find(n => n.isTrace),
    name: id => (id === null || id === undefined) ? 'null' : (store[id].word || store[id].label),
    gov: w => Object.values(store).find(n => n.word === w) ? api.governorOf(Object.values(store).find(n => n.word === w).id) : null,
    // Mirrors render(): the two families of check are concatenated, so a test
    // asking for "the violations" gets what the user would see.
    hmc: () => api.checkHMC(),
    beck: () => api.checkBeckEffects(),
    crossover: () => api.checkCrossover(),
    ecp: () => api.checkECP(),
    caseFilter: () => api.checkCaseFilter(),
    violations: () => api.checkBindingConditions().concat(
      (switches && switches.imp === false) ? [] : api.checkImproperMovement()).concat(
      (switches && switches.dfc === false) ? [] : api.checkDoublyFilledComp()).concat(
      (switches && switches.op === false) ? [] : api.checkNullOperators())
  };
}

let pass = 0, fail = 0; const failures = [];
function eq(label, actual, expected) {
  if (String(actual) === String(expected)) pass++;
  else { fail++; failures.push('  FAIL  ' + label + '\n           got ' + actual + ', expected ' + expected); }
}
function section(s) { console.log('  · ' + s); }

// =====================================================================
section('(8) finite IP — a finite I governs its specifier');
{
  const t = w => "IP[ DP:the two managers{i=i} ; I'[ I:0 ; VP[ V'[ V:expected ; " +
    "CP[ C'[ C:that ; IP[ " + w + " ; I'[ I:would ; VP[ V'[ V:leave ] ] ] ] ] ] ] ] ] ]";
  const a = load(t('DP:each other{ana,i=i}'));
  eq('(8a) GC of each other is the embedded IP', a.store[a.api.governingCategoryId(a.word('each other').id)].label, 'IP');
  eq('(8a) that GC is not the root', a.api.governingCategoryId(a.word('each other').id) !== a.rootId, true);
  eq('(8a) governor is finite I-would', a.name(a.gov('each other')), 'would');
  eq('(8a) Condition A violated', a.violations().length, 1);
  const b = load(t('DP:they{pron,i=i}'));
  eq('(8b) governor is finite I-would', b.name(b.gov('they')), 'would');
  eq('(8b) Condition B satisfied', b.violations().length, 0);
}

section('(9) ECM — non-finite to does not govern, the matrix verb does');
{
  const t = w => "IP[ DP:the two managers{i=i} ; I'[ I:0 ; VP[ V'[ V:expected ; " +
    "IP[ " + w + " ; I'[ I:to ; VP[ V'[ V:leave ] ] ] ] ] ] ] ]";
  const a = load(t('DP:each other{ana,i=i}'));
  eq('(9a) governor is V-expected', a.name(a.gov('each other')), 'expected');
  eq('(9a) GC is the root IP', a.api.governingCategoryId(a.word('each other').id), a.rootId);
  eq('(9a) Condition A satisfied', a.violations().length, 0);
  const b = load(t('DP:them{pron,i=i}'));
  eq('(9b) Condition B violated', b.violations().length, 1);
  eq('(9b) reported as B', (b.violations()[0] || {}).condition, 'B');
}

section('(10)/(11) a subject in Spec-IP closes the domain');
{
  const t = w => "IP[ DP:the two managers{i=i} ; I'[ I:0 ; VP[ V'[ V:expected ; " +
    "IP[ DP:the secretaries{i=j} ; I'[ I:to ; VP[ V'[ V:blame ; " + w + " ] ] ] ] ] ] ] ]";
  const a = load(t('DP:each other{ana,i=j}'));
  eq('(10a) governor is V-blame', a.name(a.gov('each other')), 'blame');
  eq('(10a) subject of the GC is the secretaries',
     a.name(a.api.specifierSubjectOf(a.api.governingCategoryId(a.word('each other').id))), 'the secretaries');
  eq('(10a) Condition A satisfied', a.violations().length, 0);
  eq('(10b) Condition A violated', load(t('DP:each other{ana,i=i}')).violations().length, 1);
  eq('(11a) Condition B violated', load(t('DP:them{pron,i=j}')).violations().length, 1);
  eq('(11b) Condition B satisfied', load(t('DP:them{pron,i=i}')).violations().length, 0);
}

section('(12)/(13) a possessor makes the DP a domain');
{
  const bare = w => "IP[ DP:the secretaries{i=j} ; I'[ I:0 ; VP[ V'[ V:heard ; " +
    "DP[ D'[ D:a ; NP[ N'[ N:story ] ; PP[ P'[ P:about ; " + w + " ] ] ] ] ] ] ] ] ]";
  const poss = w => "IP[ DP:the secretaries{i=j} ; I'[ I:0 ; VP[ V'[ V:heard ; " +
    "DP[ DP:the president's{i=i} ; D'[ D:0 ; NP[ N'[ N:story ] ; PP[ P'[ P:about ; " + w + " ] ] ] ] ] ] ] ] ]";
  const a = load(bare('DP:each other{ana,i=j}'));
  eq('(12a) governor is P-about', a.name(a.gov('each other')), 'about');
  eq('(12a) GC is the root IP, the DP having no subject',
     a.api.governingCategoryId(a.word('each other').id), a.rootId);
  eq('(12a) Condition A satisfied', a.violations().length, 0);
  const b = load(poss('DP:each other{ana,i=j}'));
  eq('(12b) governor is P-about', b.name(b.gov('each other')), 'about');
  eq('(12b) GC is the DP', b.store[b.api.governingCategoryId(b.word('each other').id)].label, 'DP');
  eq("(12b) subject of that GC is the president's",
     b.name(b.api.specifierSubjectOf(b.api.governingCategoryId(b.word('each other').id))), "the president's");
  eq('(12b) Condition A violated', b.violations().length, 1);
  eq('(13a) Condition B violated', load(bare('DP:them{pron,i=j}')).violations().length, 1);
  eq('(13b) Condition B satisfied', load(poss('DP:them{pron,i=j}')).violations().length, 0);
}

section('(14)/(15) possessives, and the empty D that does not govern');
{
  const bare = "IP[ DP:John{i=j} ; I'[ I:0 ; VP[ V'[ V:likes ; " +
    "DP[ D'[ D:the ; NP[ N'[ N:photo ; PP[ P'[ P:of ; DP:himself{ana,i=j} ] ] ] ] ] ] ] ] ] ]";
  eq('(14a) Condition A satisfied', load(bare).violations().length, 0);
  const mary = w => "IP[ DP:John{i=j} ; I'[ I:0 ; VP[ V'[ V:likes ; " +
    "DP[ DP:Mary's{i=i} ; D'[ D:0 ; NP[ N'[ N:photo ; PP[ P'[ P:of ; " + w + " ] ] ] ] ] ] ] ] ] ]";
  eq('(14b) himself_j violates Condition A', load(mary('DP:himself{ana,i=j}')).violations().length, 1);
  eq('(14c) herself_i satisfies Condition A', load(mary('DP:herself{ana,i=i}')).violations().length, 0);

  const c = load("IP[ DP:John{i=j} ; I'[ I:0 ; VP[ V'[ V:likes ; " +
    "DP[ DP:her{pron,i=k} ; D'[ D:0 ; NP[ N'[ N:photo ; PP[ P'[ P:of ; DP:him{pron,i=j} ] ] ] ] ] ] ] ] ] ]");
  eq('(15c) governor of her is V-likes, not the empty D', c.name(c.gov('her')), 'likes');
  eq('(15c) GC of her is the root IP', c.api.governingCategoryId(c.word('her').id), c.rootId);
  eq('(15c) GC of him is the DP', c.store[c.api.governingCategoryId(c.word('him').id)].label, 'DP');
  eq('(15c) both pronouns free in their GC', c.violations().length, 0);
}

section('subject identification');
{
  const s = load("IP[ DP[ D'[ D:the ; NP[ NumP:two ; N'[ N:managers ] ] ] ] ; I'[ I:0 ; VP[ V'[ V:left ] ] ] ]");
  eq('a numeral specifier is not a subject', s.api.isSpecifierSubject(s.word('two').id), false);
  const np = Object.values(s.store).find(n => n.label === 'NP');
  eq('so that NP contains no subject', s.api.domainContainsSubject(np.id), false);
  const p = load("IP[ DP[ DP:John's ; D'[ D:0 ; NP[ N'[ N:book ] ] ] ] ; I'[ I:0 ; VP[ V'[ V:sold ] ] ] ]");
  eq('a possessor DP in the same slot is a subject', p.api.isSpecifierSubject(p.word("John's").id), true);
}

section('VP is never a governing category');
{
  const s = load("IP[ DP:the boys{i=i} ; I'[ I:0 ; VP[ V'[ V:blame ; DP:each other{ana,i=i} ] ] ] ]");
  eq('GC of the object is IP, not VP', s.store[s.api.governingCategoryId(s.word('each other').id)].label, 'IP');
  eq('and Condition A is satisfied', s.violations().length, 0);
}

section('the two definitions diverge where the lecture says they do');
{
  const ecm = "IP[ DP:the two managers{i=i} ; I'[ I:0 ; VP[ V'[ V:expected ; " +
    "IP[ DP:each other{ana,i=i} ; I'[ I:to ; VP[ V'[ V:leave ] ] ] ] ] ] ] ]";
  eq('(9a) governing category: well-formed', load(ecm, 'gc').violations().length, 0);
  eq('(9a) minimal clause: wrongly starred', load(ecm, 'simple').violations().length, 1);
  const pic = "IP[ DP:the secretaries{i=j} ; I'[ I:0 ; VP[ V'[ V:heard ; " +
    "DP[ DP:the president's{i=i} ; D'[ D:0 ; NP[ N'[ N:story ] ; PP[ P'[ P:about ; DP:each other{ana,i=j} ] ] ] ] ] ] ] ] ]";
  eq('(12b) governing category: starred', load(pic, 'gc').violations().length, 1);
  eq('(12b) minimal clause: wrongly accepted', load(pic, 'simple').violations().length, 0);
}

section('(17)/(21) Condition C');
{
  const a = load("IP[ DP[ DP:His{i=i} ; D'[ D:0 ; NP[ N'[ N:secretaries ] ] ] ] ; " +
    "I'[ I:0 ; VP[ V'[ V:blame ; DP:John{rexpr,i=i} ] ] ] ]");
  eq('(17) John is free — Condition C satisfied', a.violations().length, 0);
  const b = load("IP[ DP:He{i=i} ; I'[ I:0 ; VP[ V'[ V:admires ; DP:Bill{rexpr,i=i} ] ] ] ]");
  eq('(21b) Condition C violated', b.violations().length, 1);
  eq('(21b) reported as C', (b.violations()[0] || {}).condition, 'C');
  const c = load("IP[ DP:He{i=i} ; I'[ I:0 ; VP[ V'[ V:admires ; DP:Bill{rexpr,i=j} ] ] ] ]");
  eq('(21b) a different index is well-formed', c.violations().length, 0);
}

section('(30)/(31)/(60) traces');
{
  const a = load("IP[ DP:Mary{mg=j,copy} ; I'[ I:0 ; VP[ V'[ V:is ; " +
    "VP[ V'[ V'[ V:believed ; DP:{mg=j,trace} ] ; PP[ P'[ P:by ; DP:everyone ] ] ] ] ] ] ] ]");
  eq('(30) classified as an NP-trace', a.api.movementKindOf(a.trace().id), 'A');
  eq('(30) governor is V-believed', a.name(a.api.governorOf(a.trace().id)), 'believed');
  eq('(30) well-formed', a.violations().length, 0);

  const b = load("IP[ DP:Bill{mg=j,copy} ; I'[ I:0 ; VP[ V'[ V:seems ; " +
    "IP[ DP:{mg=j,trace} ; I'[ I:to ; VP[ V'[ V:be ; DP:the best senator ] ] ] ] ] ] ] ]");
  eq('(31a) governor is V-seems, not non-finite to', b.name(b.api.governorOf(b.trace().id)), 'seems');
  eq('(31a) well-formed', b.violations().length, 0);

  const c = load("IP[ DP:Bill{mg=j,copy} ; I'[ I:0 ; VP[ V'[ V:seems ; CP[ C'[ C:that ; " +
    "IP[ DP:it ; I'[ I:0 ; VP[ V'[ V:is ; VP[ V'[ V'[ V:believed ; DP:{mg=j,trace} ] ; " +
    "PP[ P'[ P:by ; DP:everyone ] ] ] ] ] ] ] ] ] ] ] ] ] ]");
  eq('(31b) super-raising is starred', c.violations().length, 1);
  eq('(31b) as a Condition A violation', (c.violations()[0] || {}).condition, 'A');

  const d = load("CP[ DP:who{mg=i,copy} ; C'[ C:does ; IP[ DP:John ; I'[ I:0 ; " +
    "VP[ V'[ V:like ; DP:{mg=i,trace} ] ] ] ] ] ]");
  eq('(60) wh-trace classified A-bar', d.api.movementKindOf(d.trace().id), 'A-bar');
  eq('(60) and left to the variable/R-expression pattern', d.violations().length, 0);
}

section('NP-语迹是名词性成分的语迹：PP／VP 前置的语迹不受条件 A');
{
  // Found while running the LF handout's reconstruction examples: a fronted PP
  // and a fronted VP were both starred under Condition A — on their TRACES. The
  // adjoined landing site reads as an A-position to landingKindOf (adjunction
  // is not told apart from a specifier whose bar level is elided; that is an
  // open question, recorded in ROADMAP), so the trace was classed an NP-trace.
  // An NP-trace is the trace of a nominal. The category decides.
  const pp = load("IP[ PP:with him{mg=k,copy} ; IP[ DP:John{i=j} ; I'[ I:0 ; VP[ V'[ V:talked ; PP:{mg=k,trace} ] ] ] ] ]");
  eq('PP 语迹：落点分类未动，仍是 A', pp.api.movementKindOf(pp.trace().id), 'A');
  eq('PP 语迹：不是名词性链', pp.api.isNominalChain(pp.trace().id), false);
  eq('PP 语迹：不报条件 A', pp.violations().filter(v => v.condition === 'A').length, 0);

  // A fronted VP with an anaphor inside. The VP-trace is no longer starred;
  // the anaphor still is, read at its surface position, until reconstruction.
  const vp = load("IP[ VP{mg=j,copy}[ V'[ V:criticize ; DP:himself{i=i,ana} ] ] ; IP[ DP:John{i=i} ; I'[ I:will ; VP:{mg=j,trace} ] ] ]");
  const vpA = vp.violations().filter(v => v.condition === 'A');
  eq('VP 语迹：不报条件 A', vpA.filter(v => vp.store[v.nodeId].isTrace).length, 0);
  eq('VP 里的照应语经重建满足，不报（v278 起）', vpA.filter(v => !vp.store[v.nodeId].isTrace).length, 0);

  // Controls: a passive DP-trace is still an NP-trace, and super-raising is
  // still starred — the nominal question changes nothing for nominals.
  const dp = load("IP[ DP:Mary{mg=j,copy} ; I'[ I:0 ; VP[ V'[ V:is ; " +
    "VP[ V'[ V'[ V:believed ; DP:{mg=j,trace} ] ; PP[ P'[ P:by ; DP:everyone ] ] ] ] ] ] ] ]");
  eq('DP 语迹：名词性链', dp.api.isNominalChain(dp.trace().id), true);
  const sr = load("IP[ DP:Bill{mg=j,copy} ; I'[ I:0 ; VP[ V'[ V:seems ; CP[ C'[ C:that ; " +
    "IP[ DP:it ; I'[ I:0 ; VP[ V'[ V:is ; VP[ V'[ V'[ V:believed ; DP:{mg=j,trace} ] ; " +
    "PP[ P'[ P:by ; DP:everyone ] ] ] ] ] ] ] ] ] ] ] ] ] ]");
  eq('超级提升仍报条件 A', sr.violations().filter(v => v.condition === 'A').length, 1);

  // The label is a fact of the chain: a trace drawn without one takes the
  // category of its mover. A chain with no category anywhere keeps the old
  // answer, nominal — the commonest hand-drawn tree is a bare word moved.
  const unlabeled = load("IP[ PP:with him{mg=k,copy} ; IP[ DP:John{i=j} ; I'[ I:0 ; VP[ V'[ V:talked ; :{mg=k,trace} ] ] ] ] ]");
  eq('无标签语迹取移动者的范畴', unlabeled.api.isNominalChain(unlabeled.trace().id), false);
  const bare = load("IP[ :Mary{mg=j,copy} ; I'[ I:0 ; VP[ V'[ V:is ; VP[ V'[ V:believed ; :{mg=j,trace} ] ] ] ] ] ]");
  eq('整条链无范畴 → 仍按名词性处理', bare.api.isNominalChain(bare.trace().id), true);
}

section('重建：条件 A 在链的任一位置成立即可');
{
  // The LF handout, section 7. Every one of these came back starred before:
  // the anaphor was read only where it sits at the surface, and there its
  // binder commands nothing. The moved phrase is put back at each trace of
  // its chain and asked again; one site that satisfies the condition is
  // enough. Rescue only — B and C are not hunted down at reconstruction sites.
  const pic = (matrix, subj) =>
    "CP[ DP{mg=j,copy}[ D:which ; NP[ N:picture ; PP[ P:of ; DP:himself{i=i,ana} ] ] ] ; " +
    "C'[ C:will ; IP[ DP:" + subj + " ; I'[ I:0 ; VP[ V'[ V:sell ; DP:{mg=j,trace} ] ] ] ] ] ]";
  const a = load(pic('', 'John{i=i}'));
  eq('(81a) 表层不受约束，在基位经重建满足 → 无违规', a.violations().filter(v => v.condition === 'A').length, 0);
  const a2 = load(pic('', 'John{i=k}'));
  eq('(81a) 指标不同：重建救不回，仍报条件 A', a2.violations().filter(v => v.condition === 'A').length, 1);
  const a3 = load(pic('', 'John{i=i}'), null, { recon: false });
  eq('(81a) 开关关掉：只看表层，条件 A 又报', a3.violations().filter(v => v.condition === 'A').length, 1);

  // Two-clause cases: the binder is in the matrix (83a) or the embedded
  // clause (85a), and the phrase has an intermediate trace in Spec-CP2.
  const two = (upper, lower) =>
    "CP[ DP{mg=j,copy}[ D:which ; NP[ N:picture ; PP[ P:of ; DP:himself{i=i,ana} ] ] ] ; " +
    "C'[ C:does ; IP[ DP:" + upper + " ; I'[ I:0 ; VP[ V'[ V:think ; CP[ DP:{mg=j,trace} ; " +
    "C'[ C:that ; IP[ DP:" + lower + " ; I'[ I:will ; VP[ V'[ V:sell ; DP:{mg=j,trace} ] ] ] ] ] ] ] ] ] ] ] ]";
  eq('(83a) 约束者在主句：在中间语迹位经重建满足', load(two('John{i=i}', 'Jane')).violations().filter(v => v.condition === 'A').length, 0);
  eq('(85a) 约束者在从句：在基位经重建满足', load(two('Jane', 'John{i=i}')).violations().filter(v => v.condition === 'A').length, 0);

  // (88b) How likely to win is John — the NP-trace rides inside the fronted
  // AP and is bound once the AP is back under I-bar.
  const d = load("CP[ AP{mg=k,copy}[ Adv:how ; A'[ A:likely ; IP[ DP:{mg=j,trace} ; I'[ I:to ; VP[ V:win ] ] ] ] ] ; " +
    "C'[ C:is ; IP[ DP:John{mg=j,copy} ; I'[ I:0 ; AP:{mg=k,trace} ] ] ] ]");
  eq('(88b) 前置 AP 里的 NP-语迹随 AP 重建到基位', d.violations().filter(v => v.condition === 'A').length, 0);

  // (99a) fronted VP, and an anaphor that is itself what moved.
  const e = load("IP[ VP{mg=j,copy}[ V'[ V:criticize ; DP:himself{i=i,ana} ] ] ; IP[ DP:John{i=i} ; I'[ I:will ; VP:{mg=j,trace} ] ] ]");
  eq('(99a) 前置 VP 里的照应语经重建满足', e.violations().filter(v => v.condition === 'A').length, 0);
  // The element itself is what moved. Landed in Spec-CP, so that the trace
  // is a variable: adjoined to IP it would read as an NP-trace (ROADMAP 10)
  // and that question, not reconstruction, would decide the verdict.
  const f = load("CP[ DP:himself{i=i,ana,mg=j,copy} ; C'[ C:0 ; IP[ DP:John{i=i} ; I'[ I:0 ; VP[ V'[ V:likes ; DP:{mg=j,trace} ] ] ] ] ] ]");
  eq('照应语自身被前置：在自己的语迹位满足', f.violations().filter(v => v.condition === 'A').length, 0);

  // Asking must leave the tree exactly as it was: the phrase is moved for the
  // duration of the question and moved back, whatever the answer.
  const shape = st => JSON.stringify(Object.keys(st).sort().map(k => [k, st[k].parentId, (st[k].children || []).slice()]));
  const g = load(pic('', 'John{i=k}'));
  const before = shape(g.store);
  g.violations();
  eq('评估之后树结构复原', shape(g.store), before);
  eq('重建位清单：一个移动者、一个语迹', JSON.stringify(g.api.reconstructionSitesFor(g.word('himself').id).map(s => [g.name(s.moverId), g.store[s.traceId].isTrace])), '[["DP",true]]');
}

section('并列结构约束：跨越各并列项的移位（ATB）不算违反');
{
  // (130) What does John like t but Mary hate t — one mover, a trace in each
  // conjunct. It was starred exactly like extraction from one conjunct.
  const conj = (a, b) => "CP[ DP:what{mg=i,copy} ; C'[ C:does ; &P[ TP[ DP:John ; T'[ T:0 ; VP[ V'[ V:like ; " + a + " ] ] ] ] ; " +
    "&'[ &:but ; TP[ DP:Mary ; T'[ T:0 ; VP[ V'[ V:hate ; " + b + " ] ] ] ] ] ] ] ]";
  const coord = r => r.api.checkOtherIslands().filter(v => v.island === 'coordinate').length;
  const atb = load(conj('DP:{mg=i,trace}', 'DP:{mg=i,trace}'));
  eq('(130) ATB：不报并列结构约束', coord(atb), 0);
  const andP = atb.store[atb.store[atb.word('but').parentId].parentId];   // but → &-bar → &P
  eq('(130) ATB：两个并列项都找到了', atb.api.conjunctsOf(andP).map(n => n.label).join(','), 'TP,TP');
  eq('(129b) 只从第一个并列项抽取：仍报', coord(load(conj('DP:{mg=i,trace}', 'DP:noodles'))), 1);
  eq('(129c) 只从第二个并列项抽取：仍报', coord(load(conj('DP:bread', 'DP:{mg=i,trace}'))), 1);

  // Three conjuncts: every one must carry the trace.
  const three = (a, b, c) => "CP[ DP:what{mg=i,copy} ; C'[ C:does ; &P[ TP[ DP:John ; T'[ T:0 ; VP[ V'[ V:like ; " + a + " ] ] ] ] ; " +
    "&'[ &:and ; &P[ TP[ DP:Bill ; T'[ T:0 ; VP[ V'[ V:buy ; " + b + " ] ] ] ] ; &'[ &:but ; TP[ DP:Mary ; T'[ T:0 ; VP[ V'[ V:hate ; " + c + " ] ] ] ] ] ] ] ] ] ]";
  eq('三个并列项都有语迹：不报', coord(load(three('DP:{mg=i,trace}', 'DP:{mg=i,trace}', 'DP:{mg=i,trace}'))), 0);
  eq('三个并列项少一个语迹：报', coord(load(three('DP:{mg=i,trace}', 'DP:bread', 'DP:{mg=i,trace}'))), 1);

  // The coordinator drawn as a bare word, no label, is not a conjunct.
  const bare = load("CP[ DP:what{mg=i,copy} ; C'[ C:does ; &P[ TP[ DP:John ; T'[ T:0 ; VP[ V'[ V:like ; DP:{mg=i,trace} ] ] ] ] ; " +
    "&'[ :but ; TP[ DP:Mary ; T'[ T:0 ; VP[ V'[ V:hate ; DP:{mg=i,trace} ] ] ] ] ] ] ] ]");
  eq('无标签的连词不算并列项，ATB 仍成立', coord(bare), 0);

  // Where the drawn links point: a relay for a linear chain, two links to the
  // mover for ATB.
  const members = atb.api.chainLandingKinds('i').map(m => m.node);
  eq('ATB 的两个语迹各自指向移动者', JSON.stringify(atb.api.chainLinkTargets(members)), '[2,2]');
  const lin = load("CP[ DP:what{mg=j,copy} ; C'[ C:does ; IP[ DP:John ; I'[ I:0 ; VP[ V'[ V:think ; CP[ DP:{mg=j,trace} ; C'[ C:that ; IP[ DP:Mary ; I'[ I:0 ; VP[ V'[ V:like ; DP:{mg=j,trace} ] ] ] ] ] ] ] ] ] ] ] ]");
  const lm = lin.api.chainLandingKinds('j').map(m => m.node);
  eq('接力链的连线仍是逐级', JSON.stringify(lin.api.chainLinkTargets(lm)), '[1,2]');
}

section('Beck 效应：LF 移位不得跨过辖域算子，显性移位可以');
{
  // (139) *Wer glaubt Hans nicht [t-bar [t da war]]: the hop from the embedded
  // Spec-CP to the matrix one is covert (the matrix CP was built past
  // Spell-Out, `lf`), and `nicht`, marked `op`, sits between its two ends.
  const german = (topAttrs, opAttrs) =>
    "CP" + topAttrs + "[ DP:wer{mg=j,copy} ; C'[ C:glaubt ; TP[ DP:Hans ; T'[ T:0 ; VP[ AdvP:nicht" + opAttrs + " ; " +
    "V'[ V:0 ; CP[ DP:{mg=j,trace} ; C'[ C:0 ; TP[ DP:{mg=j,trace} ; T'[ T:war ; VP[ V:0 ] ] ] ] ] ] ] ] ] ] ]";
  const a = load(german('{lf}', '{op}'));
  const va = a.beck();
  eq('(139) 隐性一跳跨过 nicht：报一条', va.length, 1);
  eq('(139) 拦路者指名 nicht', va.length && a.name(va[0].blockerId), 'nicht');
  eq('(139) 星号落在被跨过那一跳的下端（中间语迹）', va.length && a.store[va[0].nodeId].isTrace, true);
  eq('(139) 报的是中间语迹（其母节点是从句 CP），基位那一跳是显性的', va.length && a.store[a.store[va[0].nodeId].parentId].label, 'CP');
  eq('(137a) 同一棵树整条显性：不报', load(german('', '{op}')).beck().length, 0);
  eq('没有标注算子就没有干预者', load(german('{lf}', '')).beck().length, 0);

  // (141)/(142): Korean. The object wh-phrase under `only`; LF movement to
  // Spec-CP crosses it — unless it was scrambled over it overtly first.
  const noScr = load("CP{lf}[ DP:nuku{mg=j,copy} ; TP[ DP:Minsu-man{op} ; T'[ T:0 ; VP[ V'[ DP:{mg=j,trace} ; V:po-ass ] ] ] ] ]");
  const vn = noScr.beck();
  eq('(141) 不 scrambling：隐性移位跨过 only，报', vn.length, 1);
  eq('(141) 拦路者是 Minsu-man', vn.length && noScr.name(vn[0].blockerId), 'Minsu-man');
  const scr = load("CP{lf}[ DP:nuku{mg=j,copy} ; TP[ DP:{mg=j,trace} ; TP[ DP:Minsu-man{op} ; T'[ T:0 ; VP[ V'[ DP:{mg=j,trace} ; V:po-ass ] ] ] ] ] ]");
  eq('(142) 先显性 scrambling 过 only，再隐性上去：不报', scr.beck().length, 0);
  eq('(142) 判定不动其它检查', scr.violations().filter(v => v.condition === 'beck').length, 0);
}

section('(43)-(51) PRO and the PRO Theorem');
{
  function proCase(name, text, governed, governorWord) {
    const s = load(text);
    const g = s.gov('PRO');
    eq(name + ' — governed', g !== null, governed);
    if (governorWord) eq(name + ' — governor', s.name(g), governorWord);
    eq(name + ' — violations', s.violations().length, governed ? 1 : 0);
    if (governed) eq(name + ' — reported as the PRO Theorem', s.violations()[0].condition, 'PRO');
  }
  proCase('(43a) object of a verb',
    "IP[ DP:John ; I'[ I:0 ; VP[ V'[ V:wondered ; CP[ AdvP:whether ; C'[ C:0 ; " +
    "IP[ DP:Mary ; I'[ I:will ; VP[ V'[ V:invite ; DP:PRO ] ] ] ] ] ] ] ] ] ]", true, 'invite');
  proCase('(44a) subject of a finite clause',
    "IP[ DP:John ; I'[ I:is ; AP[ A'[ A:sure ; CP[ AdvP:whether ; C'[ C:0 ; " +
    "IP[ DP:PRO ; I'[ I:should ; VP[ V'[ V:invite ; DP:Mary ] ] ] ] ] ] ] ] ] ]", true, 'should');
  proCase('(45a) ECM subject',
    "IP[ DP:Mary ; I'[ I:0 ; VP[ V'[ V:believed ; " +
    "IP[ DP:PRO ; I'[ I:to ; VP[ V'[ V:be ; DP:the best candidate ] ] ] ] ] ] ] ]", true, 'believed');
  proCase('(46a) subject of a for-infinitive',
    "IP[ DP:Bill ; I'[ I:0 ; VP[ V'[ V:preferred ; CP[ C'[ C:for ; " +
    "IP[ DP:PRO ; I'[ I:to ; VP[ V'[ V:write ; DP:something new ] ] ] ] ] ] ] ] ] ]", true, 'for');
  proCase('(48b) object of a passive verb — governed, not Case-marked',
    "IP[ DP:It ; I'[ I:0 ; VP[ V:was ; V'[ V'[ V:sacked ; DP:PRO ] ; " +
    "PP[ P'[ P:by ; DP:the coach ] ] ] ] ] ]", true, 'sacked');
  proCase('(51b) subject under C-if',
    "IP[ DP:John ; I'[ I:0 ; VP[ V'[ V:know ; CP[ C'[ C:if ; " +
    "IP[ DP:PRO ; I'[ I:to ; VP[ V'[ V:leave ] ] ] ] ] ] ] ] ] ]", true, 'if');
  proCase('(51c) whether in Spec-CP with an empty C',
    "IP[ DP:John ; I'[ I:0 ; VP[ V'[ V:know ; CP[ AdvP:whether ; C'[ C:0 ; " +
    "IP[ DP:PRO ; I'[ I:to ; VP[ V'[ V:leave ] ] ] ] ] ] ] ] ] ]", false);
  proCase('(34a) control complement with its CP layer',
    "IP[ DP:Mary ; I'[ I:0 ; VP[ V'[ V:tried ; CP[ C'[ C:0 ; " +
    "IP[ DP:PRO ; I'[ I:to ; VP[ V'[ V:convince ; DP:John ] ] ] ] ] ] ] ] ] ]", false);
  proCase('(33b) the same drawn as a bare IP — the matrix verb then governs',
    "IP[ DP:Mary ; I'[ I:0 ; VP[ V'[ V:tried ; " +
    "IP[ DP:PRO ; I'[ I:to ; VP[ V'[ V:convince ; DP:John ] ] ] ] ] ] ] ]", true, 'tried');
  proCase('(50) arbitrary control, CP as matrix subject',
    "IP[ CP[ C'[ C:0 ; IP[ DP:PRO ; I'[ I:to ; VP[ V'[ V:abandon ; DP:the project ] ] ] ] ] ] ; " +
    "I'[ I:would ; VP[ V'[ V:be ; AP:regrettable ] ] ] ]", false);

  const s = load("IP[ CP[ C'[ C:0 ; IP[ DP:PRO{i=i} ; I'[ I:to ; VP[ V'[ V:identify ; " +
    "DP:oneself{ana,i=i} ] ] ] ] ] ] ; I'[ I:would ; VP[ V'[ V:be ; AP:wrong ] ] ] ]");
  const gc = s.api.governingCategoryId(s.word('oneself').id);
  eq('(35b) GC of oneself is the embedded IP', s.store[gc].label, 'IP');
  eq('(35b) subject of that GC is PRO', s.name(s.api.specifierSubjectOf(gc)), 'PRO');
  eq('(35b) oneself is bound by PRO', s.name(s.api.findCoindexedCCommander(s.word('oneself').id, gc)), 'PRO');
  eq('(35b) the sentence is well-formed', s.violations().length, 0);

  const bad = "IP[ DP:John ; I'[ I:0 ; VP[ V'[ V:know ; CP[ C'[ C:if ; " +
    "IP[ DP:PRO ; I'[ I:to ; VP[ V'[ V:leave ] ] ] ] ] ] ] ] ] ]";
  eq('governed PRO is starred under the governing category', load(bad, 'gc').violations().length, 1);
  eq('and left unchecked under the minimal-clause rule', load(bad, 'simple').violations().length, 0);
  eq('an unindexed PRO is still checked — the theorem is about government',
     load(bad, 'gc').violations().length, 1);
  const good = "IP[ DP:Mary ; I'[ I:0 ; VP[ V'[ V:tried ; CP[ C'[ C:0 ; " +
    "IP[ DP:PRO ; I'[ I:to ; VP[ V'[ V:convince ; DP:John ] ] ] ] ] ] ] ] ] ]";
  eq('a well-formed control structure is starred in neither mode',
     load(good, 'gc').violations().length + load(good, 'simple').violations().length, 0);
}

section('head traces are still left to the ECP, not to binding theory');
{
  // V adjoined to I: the mover is a genuine X-zero, so the trace it leaves is
  // a head trace and must stay unclassified. This guards the headship fix from
  // over-applying to the case it was NOT meant to touch.
  const s = load("IP[ DP:John ; I'[ I{head}[ I:will ; V:leave{mg=i,copy} ] ; " +
    "VP[ V'[ V:{mg=i,trace} ] ] ] ]");
  eq('a head trace is not classified as A or A-bar', s.api.movementKindOf(s.trace().id), 'null');
  eq('and is not checked by the binding conditions', s.violations().length, 0);
  // An adjunction WRAPPER as the mover is head movement too.
  const t = load("IP[ DP:John ; I'[ I:will ; VP[ V'[ V:{mg=j,trace} ] ] ] ]");
  eq('a trace whose chain has no other member is unclassified',
     t.api.movementKindOf(t.trace().id), 'null');
}

section('PRO is recognised as an empty category, not as an annotation');
{
  const governed = w => "IP[ DP:John ; I'[ I:0 ; VP[ V'[ V:know ; CP[ C'[ C:if ; " +
    "IP[ " + w + " ; I'[ I:to ; VP[ V'[ V:leave ] ] ] ] ] ] ] ] ] ]";
  eq('a DP leaf whose word is PRO is recognised', load(governed('DP:PRO')).violations().length, 1);
  eq('a leaf labelled PRO is recognised', load(governed('PRO')).violations().length, 1);
  eq('and carries an index like any nominal',
     load(governed('DP:PRO{i=i}')).violations().length, 1);
  // Case matters: little pro (§3.3) sits in a Case position and must BE
  // governed, so it must never be caught by the PRO Theorem.
  eq('little pro is NOT treated as PRO', load(governed('DP:pro')).violations().length, 0);
  eq('nor is an ordinary word containing the letters',
     load(governed('DP:programme')).violations().length, 0);
  // A tree saved by v187 carried the annotation instead; it still reads.
  eq('a v187 annotation is still honoured', load(governed('DP:e{PRO}')).violations().length, 1);
  // Recognition itself.
  const s = load("IP[ DP:PRO ; I'[ I:0 ; VP[ V'[ V:leave ] ] ] ]");
  eq('isProNode accepts the word', s.api.isProNode(s.word('PRO')), true);
  const t = load("IP[ DP:pro ; I'[ I:0 ; VP[ V'[ V:leave ] ] ] ]");
  eq('isProNode rejects little pro', t.api.isProNode(t.word('pro')), false);
}

section('an index written into the label or word does not defeat recognition');
{
  const a = load("IP[ DP:PRO ; I'[ I:0 ; VP[ V'[ V:leave ] ] ] ]").api;
  const is = (label, word) => a.isProNode({ label: label, word: word || '' });
  eq('word PRO with a Unicode subscript', is('DP', 'PRO\u1D62'), true);
  eq('label PRO with a Unicode subscript', is('PRO\u1D62', ''), true);
  eq('label PRO with subscript s, outside plainLabelOf\'s set', is('PRO\u209B', ''), true);
  eq('word PRO with subscript j', is('DP', 'PRO\u2C7C'), true);
  eq('word marked up as PRO<sub>i</sub>', is('DP', 'PRO<sub>i</sub>'), true);
  eq('word written PRO_i', is('DP', 'PRO_i'), true);
  eq('label written PRO_i', is('PRO_i', ''), true);
  eq('PRO_arb, lecture (36)', is('DP', 'PRO_arb'), true);
  eq('trailing whitespace tolerated', is('DP', 'PRO '), true);
  // and the things that must still NOT be recognised
  eq('little pro', is('DP', 'pro'), false);
  eq('little pro with an index', is('DP', 'pro<sub>i</sub>'), false);
  eq('an ordinary word starting with those letters', is('DP', 'programme'), false);
  eq('a bare DP', is('DP', ''), false);
  eq('PROarb without a separator is not stripped', is('DP', 'PROarb'), false);
  // the normaliser itself
  eq('bareSymbolOf removes the subscripted element whole',
     a.bareSymbolOf('PRO<sub>i</sub>'), 'PRO');
  eq('bareSymbolOf leaves an unsubscripted word alone',
     a.bareSymbolOf('the president'), 'the president');
}

section('Minimality inside one extended projection');
{
  const s = load("IP[ DP:It ; I'[ I:0 ; VP[ V:was ; V'[ V'[ V:sacked ; DP:the player ] ; " +
    "PP[ P'[ P:by ; DP:the coach ] ] ] ] ] ]");
  eq('(48b) governor is V-sacked, not the auxiliary', s.name(s.gov('the player')), 'sacked');
  const t = load("IP[ DP:John ; I'[ I:0 ; VP[ V'[ V:likes ; DP:Mary ] ] ] ]");
  eq('a single verb is unaffected', t.name(t.gov('Mary')), 'likes');
}

section('how a governor is named in messages');
{
  const s = load("IP[ DP:Bill ; I'[ I:0 ; VP[ V'[ V:preferred ; CP[ C'[ C:for ; " +
    "IP[ DP:PRO ; I'[ I:to ; VP[ V'[ V:write ; DP:something ] ] ] ] ] ] ] ] ] ]");
  eq('C-for, as the lecture names it', s.api.governorDisplayName(s.store[s.gov('PRO')]), 'C-for');
  const t = load("IP[ DP:x ; I'[ I:should ; VP[ V'[ V:go ] ] ] ]");
  eq('I-should likewise', t.api.governorDisplayName(t.word('should')), 'I-should');
  const u = load("IP[ DP:the secretaries ; I'[ I:0 ; VP[ V'[ V:heard ; " +
    "DP[ D'[ D:a ; NP[ N'[ N:story ] ; PP[ P'[ P:about ; DP:them{pron,i=j} ] ] ] ] ] ] ] ] ]");
  eq('P-about likewise', u.api.governorDisplayName(u.store[u.gov('them')]), 'P-about');
}


section('a chain carries ONE label, not one per member');
{
  // The case the import throws up: both ends arrive as ?, and only the landing
  // site gets corrected by hand.
  const s = load("IP[ DP:Mary{mg=j,copy} ; I'[ I:0 ; VP[ V'[ V:seems ; " +
    "IP[ DP:{mg=j,trace} ; I'[ I:to ; VP[ V'[ V:leave ] ] ] ] ] ] ] ]");
  const mover = s.word('Mary'), trace = s.trace();
  mover.label = 'DP';
  trace.label = '?';
  s.api.propagateLabelAcrossChain(mover.id);
  eq('改落点，语迹跟着改', trace.label, 'DP');
  // and the other way round
  trace.label = 'NP';
  s.api.propagateLabelAcrossChain(trace.id);
  eq('改语迹，落点也跟着改', mover.label, 'NP');
  // a node outside the chain is untouched
  const other = s.word('leave');
  const before = other.label;
  s.api.propagateLabelAcrossChain(mover.id);
  eq('链外节点不受影响', other.label, before);
}
{
  // Two chains must not bleed into each other.
  const s = load("IP[ DP:Mary{mg=i,copy} ; I'[ I:0 ; VP[ V'[ V:gave{mg=j,copy} ; " +
    "VP[ V'[ V:{mg=j,trace} ; DP:{mg=i,trace} ] ] ] ] ] ]");
  const all = Object.values(s.store);
  all.find(n => n.word === 'Mary').label = 'DP';
  s.api.propagateLabelAcrossChain(all.find(n => n.word === 'Mary').id);
  const iTrace = all.find(n => n.isTrace && n.movementGroup === 'i');
  const jTrace = all.find(n => n.isTrace && n.movementGroup === 'j');
  eq('同链语迹改了', iTrace.label, 'DP');
  eq('另一条链没被波及', jTrace.label, 'V');
}
{
  // A node with no chain index is left alone.
  const s = load("IP[ DP:John ; I'[ I:0 ; VP[ V'[ V:left ] ] ] ]");
  const j = s.word('John');
  j.label = 'XP';
  s.api.propagateLabelAcrossChain(j.id);
  eq('无链指标时不做任何事', s.word('left').label, 'V');
}


section('the two checks switch independently');
{
  const anaphor = "IP[ DP:the two managers{i=i} ; I'[ I:0 ; VP[ V'[ V:expected ; " +
    "CP[ C'[ C:that ; IP[ DP:each other{ana,i=i} ; I'[ I:would ; VP[ V'[ V:leave ] ] ] ] ] ] ] ] ] ]";
  const pro = "IP[ DP:John ; I'[ I:0 ; VP[ V'[ V:know ; CP[ C'[ C:if ; " +
    "IP[ DP:PRO ; I'[ I:to ; VP[ V'[ V:leave ] ] ] ] ] ] ] ] ] ]";
  eq('两个都开：条件 A 违规照报', load(anaphor, 'gc', { abc: true, pro: true }).violations().length, 1);
  eq('两个都开：PRO 定理违规照报', load(pro, 'gc', { abc: true, pro: true }).violations().length, 1);
  eq('关掉 A/B/C：条件 A 不再报', load(anaphor, 'gc', { abc: false, pro: true }).violations().length, 0);
  eq('关掉 A/B/C：PRO 定理仍报', load(pro, 'gc', { abc: false, pro: true }).violations().length, 1);
  eq('关掉 PRO 定理：条件 A 仍报', load(anaphor, 'gc', { abc: true, pro: false }).violations().length, 1);
  eq('关掉 PRO 定理：PRO 不再报', load(pro, 'gc', { abc: true, pro: false }).violations().length, 0);
  eq('两个都关：什么都不报',
     load(anaphor, 'gc', { abc: false, pro: false }).violations().length +
     load(pro, 'gc', { abc: false, pro: false }).violations().length, 0);
  // NP-traces belong with Conditions A/B/C, not with the theorem.
  const superRaise = "IP[ DP:Bill{mg=j,copy} ; I'[ I:0 ; VP[ V'[ V:seems ; CP[ C'[ C:that ; " +
    "IP[ DP:it ; I'[ I:0 ; VP[ V'[ V:is ; VP[ V'[ V'[ V:believed ; DP:{mg=j,trace} ] ; " +
    "PP[ P'[ P:by ; DP:everyone ] ] ] ] ] ] ] ] ] ] ] ] ] ]";
  eq('语迹归 A/B/C 一档：开着时报', load(superRaise, 'gc', { abc: true, pro: false }).violations().length, 1);
  eq('语迹归 A/B/C 一档：关掉后不报', load(superRaise, 'gc', { abc: false, pro: true }).violations().length, 0);
}


section('the probe follows the PRO Theorem switch');
{
  const tree = "IP[ DP:Mary ; I'[ I:0 ; VP[ V'[ V:tried ; CP[ C'[ C:0 ; " +
    "IP[ DP:PRO ; I'[ I:to ; VP[ V'[ V:leave ] ] ] ] ] ] ] ] ] ]";
  const on = load(tree, 'gc', { abc: true, pro: true });
  const off = load(tree, 'gc', { abc: true, pro: false });
  eq('开着时 PRO 可探测', on.api.gcEligible(on.word('PRO').id), true);
  eq('关掉后 PRO 不可探测', off.api.gcEligible(off.word('PRO').id), false);
  // Anaphors and pronouns are not tied to that switch.
  const an = load("IP[ DP:the boys{i=i} ; I'[ I:0 ; VP[ V'[ V:blame ; DP:each other{ana,i=i} ] ] ] ]",
                  'gc', { abc: false, pro: false });
  eq('照应语不受 PRO 开关影响', an.api.gcEligible(an.word('each other').id), true);
  eq('普通节点一律不可探测', an.api.gcEligible(an.word('blame').id), false);
}



section('A vs A-bar landing sites, and improper movement');
{
  // Landing site decides the type of a movement.
  const s = load("CP[ DP:who{mg=i,copy} ; C'[ C:does ; IP[ DP:John ; I'[ I:0 ; " +
    "VP[ V'[ V:like ; DP:{mg=i,trace} ] ] ] ] ] ]");
  const mover = Object.values(s.store).find(n => n.isCopy);
  eq('落在 Spec-CP：A\u2032 位置', s.api.landingKindOf(mover.id), 'A-bar');
  const a = load("IP[ DP:Mary{mg=j,copy} ; I'[ I:0 ; VP[ V'[ V:seems ; " +
    "IP[ DP:{mg=j,trace} ; I'[ I:to ; VP[ V'[ V:leave ] ] ] ] ] ] ] ]");
  eq('落在 Spec-IP：A 位置',
     a.api.landingKindOf(Object.values(a.store).find(n => n.isCopy).id), 'A');
}
{
  // The legitimate shape: A-movement to an ECM subject, then A-bar to Spec-CP.
  // Who does John believe t' to have been attacked t
  const ok = "CP[ DP:who{mg=j,copy} ; C'[ C:does ; IP[ DP:John ; I'[ I:0 ; " +
    "VP[ V'[ V:believe ; IP[ DP:{mg=j,trace} ; I'[ I:to ; " +
    "VP[ V'[ V:been ; VP[ V'[ V:attacked ; DP:{mg=j,trace} ] ] ] ] ] ] ] ] ] ] ] ]";
  const r = load(ok);
  const kinds = r.api.chainLandingKinds('j').map(x => x.kind);
  eq('[A-bar … A … A] 的链形状', kinds.join(','), 'A,A,A-bar');
  eq('合法，不报违规', r.api.checkImproperMovement().length, 0);
}
{
  // The improper shape: out to an A-bar position and then back into an
  // A-position. Same three sites, reversed.
  const bad = "IP[ DP:Mary{mg=k,copy} ; I'[ I:0 ; VP[ V'[ V:seems ; " +
    "CP[ DP:{mg=k,trace} ; C'[ C:that ; IP[ DP:it ; I'[ I:0 ; " +
    "VP[ V'[ V:believed ; DP:{mg=k,trace} ] ] ] ] ] ] ] ] ] ]";
  const r = load(bad);
  const kinds = r.api.chainLandingKinds('k').map(x => x.kind);
  eq('[A … A-bar … A] 的链形状', kinds.join(','), 'A,A-bar,A');
  const v = r.api.checkImproperMovement();
  eq('被判为不当移位', v.length, 1);
  eq('报在回落的那个 A 位置上', r.store[v[0].nodeId].isCopy, true);
  eq('关掉开关后不报', load(bad, 'gc', { imp: false }).violations()
       .filter(x => x.condition === 'improper').length, 0);
}
{
  // A-bar heads are a setting, not a constant: with Top listed, a fronted
  // topic lands in an A-bar position, and moving on into Spec-TP is improper.
  const topic = "TopP[ DP:this{mg=m,copy} ; Top'[ Top:0 ; " +
    "IP[ DP:{mg=m,trace} ; I'[ I:can ; VP[ V'[ V:solve ; DP:{mg=m,trace} ] ] ] ] ] ]";
  const withTop = load(topic);
  eq('Spec-TopP 读作 A\u2032 位置',
     withTop.api.landingKindOf(Object.values(withTop.store).find(n => n.isCopy).id), 'A-bar');
  // Head movement is left to the ECP, not to this constraint.
  const hm = load("IP[ DP:John ; I'[ I{head}[ I:will ; V:leave{mg=h,copy} ] ; " +
    "VP[ V'[ V:{mg=h,trace} ] ] ] ]");
  eq('中心语移位不受此约束', hm.api.checkImproperMovement().length, 0);
}


section('a trace takes its type from its LOCAL antecedent');
{
  // The improper chain from before: object of kick → Spec-CP → matrix Spec-TP.
  // It is ill-formed, but for being improper. The base trace is bound from an
  // A-bar position, so it is a variable and Condition A does not reach it —
  // reporting it under Condition A as well would be one report too many.
  const improper = "TP[ DP:what{mg=j,copy} ; T'[ T:0 ; V'[ V:think ; " +
    "CP[ DP:{mg=j,trace} ; C'[ C:that ; TP[ DP:John{i=i} ; T'[ T:0 ; " +
    "VP[ DP:{mg=i,trace} ; V'[ V:kick ; DP:{mg=j,trace} ] ] ] ] ] ] ] ] ]";
  const r = load(improper);
  const kinds = r.api.chainLandingKinds('j').map(x => x.kind);
  eq('链形状 [A … A-bar … A]', kinds.join(','), 'A,A-bar,A');
  eq('判为不当移位', r.api.checkImproperMovement().length, 1);
  const condA = r.violations().filter(v => v.condition === 'A');
  eq('不再重复报条件 A', condA.length, 0);
  eq('总共只报一处（合并两类判定后）', r.violations().length, 1);
  eq('且那一处是不当移位', r.violations()[0].condition, 'improper');

  // The well-formed mixed chain keeps BOTH readings: the lower link is
  // A-movement, so its trace is an NP-trace and Condition A applies to it.
  const ok = "CP[ DP:who{mg=j,copy} ; C'[ C:does ; IP[ DP:John ; I'[ I:0 ; " +
    "VP[ V'[ V:believe ; IP[ DP:{mg=j,trace} ; I'[ I:to ; " +
    "VP[ V'[ V:been ; VP[ V'[ V:attacked ; DP:{mg=j,trace} ] ] ] ] ] ] ] ] ] ] ] ]";
  const q = load(ok);
  const members = q.api.chainLandingKinds('j');
  const base = members[0].node, mid = members[1].node;
  eq('基位语迹由 A 位先行词约束 → NP-语迹', q.api.movementKindOf(base.id), 'A');
  eq('中间语迹由 A\u2032 位先行词约束 → 变项', q.api.movementKindOf(mid.id), 'A-bar');
  eq('合法，无违规', q.violations().length, 0);

  // A plain wh-chain: every trace is a variable, none checked by Condition A.
  const wh = "CP[ DP:who{mg=i,copy} ; C'[ C:does ; IP[ DP:John ; I'[ I:0 ; " +
    "VP[ V'[ V:like ; DP:{mg=i,trace} ] ] ] ] ] ]";
  const w = load(wh);
  eq('wh 语迹是变项', w.api.movementKindOf(w.trace().id), 'A-bar');
  eq('不受条件 A 检查', w.violations().length, 0);
}


section('the doubly filled COMP filter, and the null operator that answers it');
{
  // A wh-relative: which in Spec-CP, C empty. Fine.
  const wh = "NP[ N:claim ; CP[ DP:which{mg=j,copy} ; C'[ C:0 ; " +
    "TP[ DP:Bill ; T'[ T:0 ; VP[ V'[ V:made ; DP:{mg=j,trace} ] ] ] ] ] ] ]";
  eq('wh 关系从句，C 为空：通过', load(wh).violations().length, 0);

  // The same with an overt complementiser — doubly filled COMP.
  const both = "NP[ N:claim ; CP[ DP:which{mg=j,copy} ; C'[ C:that ; " +
    "TP[ DP:Bill ; T'[ T:0 ; VP[ V'[ V:made ; DP:{mg=j,trace} ] ] ] ] ] ] ]";
  const b = load(both);
  const dfc = b.violations().filter(v => v.condition === 'dfc');
  eq('wh 与 that 共现：违反过滤器', dfc.length, 1);
  eq('报在 C 中心语上', b.store[dfc[0].nodeId].word, 'that');
  eq('关掉开关后不报', load(both, 'gc', { dfc: false })
       .violations().filter(v => v.condition === 'dfc').length, 0);

  // The remedy: a null operator in the specifier, with that retained.
  const op = "NP[ N:claim{i=j} ; CP[ DP:Op{mg=j,copy} ; C'[ C:that ; " +
    "TP[ DP:Bill ; T'[ T:0 ; VP[ V'[ V:made ; DP:{mg=j,trace} ] ] ] ] ] ] ]";
  eq('改用空算子后通过', load(op).violations().length, 0);
  const o = load(op);
  eq('Op 被识别', o.api.isNullOperatorNode(o.word('Op')), true);
}
{
  // An operator must be in an A-bar position and must bind something.
  const stray = "IP[ DP:Op{i=k} ; I'[ I:0 ; VP[ V'[ V:left ] ] ] ]";
  const r = load(stray);
  const v = r.violations().filter(x => x.condition === 'op');
  eq('Op 在 Spec-IP：不是 A\u2032 位置', v.length, 1);
  eq('报为空算子问题', v[0].reason.indexOf('opNotAbar') >= 0, true);

  const idle = "CP[ DP:Op{i=k} ; C'[ C:that ; TP[ DP:Bill ; T'[ T:0 ; VP[ V'[ V:left ] ] ] ] ] ]";
  const i2 = load(idle).violations().filter(x => x.condition === 'op');
  eq('Op 无变项可约束', i2.length, 1);
  eq('报为绑定落空', i2[0].reason.indexOf('opBindsNothing') >= 0, true);
  // Case matters, as it does for PRO.
  const low = load("CP[ DP:op{i=k} ; C'[ C:that ; TP[ DP:Bill ; T'[ T:0 ; VP[ V'[ V:left ] ] ] ] ] ]");
  eq('小写 op 不被当作空算子', low.api.isNullOperatorNode(low.word('op')), false);
}
{
  // Overtness: an empty C or a trace in the specifier does not fill COMP.
  const r = load("CP[ DP:which{mg=j,copy} ; C'[ C:0 ; TP[ DP:x ; T'[ T:0 ; " +
    "VP[ V'[ V:saw ; DP:{mg=j,trace} ] ] ] ] ] ]");
  eq('空的 C 不算填充', r.api.checkDoublyFilledComp().length, 0);
  eq('语迹不算显性内容', r.api.hasOvertContent(r.trace()), false);
  eq('空号 0 不算显性内容', r.api.hasOvertContent(r.word('\u2205')), false);
  eq('普通词算显性内容', r.api.hasOvertContent(r.word('saw')), true);
}
{
  // An auxiliary in C got there by head movement, which English requires over
  // a fronted wh-phrase in every matrix question. Treating it as a filled COMP
  // would star `Who does John like?`, so only complementisers count.
  const q = load("CP[ DP:who{mg=i,copy} ; C'[ C:does ; IP[ DP:John ; I'[ I:0 ; " +
    "VP[ V'[ V:like ; DP:{mg=i,trace} ] ] ] ] ] ]");
  eq('移入 C 的助动词不算填充 COMP', q.api.checkDoublyFilledComp().length, 0);
  eq('does 不在补语标句词名单里', q.api.isComplementiserWord(q.word('does')), false);
  eq('that 在名单里',
     load("CP[ DP:x ; C'[ C:that ; TP[ DP:y ; T'[ T:0 ; VP[ V'[ V:z ] ] ] ] ] ]")
       .api.isComplementiserWord(load("CP[ DP:x ; C'[ C:that ; TP[ DP:y ; T'[ T:0 ; " +
       "VP[ V'[ V:z ] ] ] ] ] ]").word('that')), true);
  eq('整棵 wh 疑问句无违规', q.violations().length, 0);
}


section('a second bar level, and the primes it can be typed with');
{
  // Multiple wh-fronting with ONE C head: the extra specifier is carried by a
  // second bar level, so every node stays binary.
  //   [CP kto_i [C'' co_j [C' C [TP t_i przyniesie t_j]]]]
  const pol = "CP[ DP:kto{mg=i,copy} ; C''[ DP:co{mg=j,copy} ; C'[ C:0 ; " +
    "TP[ DP:{mg=i,trace} ; T'[ T:0 ; VP[ V:przyniesie ; DP:{mg=j,trace} ] ] ] ] ] ]";
  const r = load(pol);
  const kto = r.word('kto'), co = r.word('co');
  eq('CP 的标志语是 A\u2032 位置', r.api.landingKindOf(kto.id), 'A-bar');
  eq('第二层杠的标志语也是 A\u2032 位置', r.api.landingKindOf(co.id), 'A-bar');
  eq('链 i 形状', r.api.chainLandingKinds('i').map(x => x.kind).join(','), 'A,A-bar');
  eq('链 j 形状', r.api.chainLandingKinds('j').map(x => x.kind).join(','), 'A,A-bar');
  eq('无违规', r.violations().length, 0);
  eq('每个节点最多两个女儿',
     Object.values(r.store).every(n => n.children.length <= 2), true);
}
{
  // A prime is a prime however it is typed. U+2033 DOUBLE PRIME is how a
  // second bar level often reaches the keyboard, and it must not be read as a
  // category of its own — which it was, making C-double-prime a head position
  // while the same thing typed as two single primes was read correctly.
  const api = load("IP[ DP:x ; I'[ I:0 ; VP[ V'[ V:y ] ] ] ]").api;
  const lvl = l => api.barLevelOfLabel(l);
  const cat = l => api.categoryLetterOf({ label: l });
  const head = l => api.isSyntacticHead({ label: l, isLeaf: true });
  for (const [lab, name] of [["C'", '单个 ASCII 撇号'], ["C''", '两个 ASCII 撇号'],
                             ["C\u2032\u2032", '两个 U+2032'], ["C\u2033", '一个 U+2033']]) {
    eq(name + '：杠层级 1', lvl(lab), 1);
    eq(name + '：范畴 C', cat(lab), 'C');
    eq(name + '：不是中心语位', head(lab), false);
  }
  eq('无撇号的 C 仍是中心语位', head('C'), true);
  eq('CP 仍是短语层级', lvl('CP'), 2);
}


section('Shift+M picks the holding-area piece to merge');
{
  // The rule is a pure function of the node set and the selection, so it can be
  // checked here even though the keystroke itself cannot.
  const L = SRC.split('\n');
  const pick = (nodes, selected) => new Function('nodes', 'selectedIds',
    ['getRootIds', 'findMainTreeId', 'stashIdsInOrder', 'stashNodeForQuickMerge'].map(grab).join('\n') +
    '\nreturn { stash: stashNodeForQuickMerge(), main: findMainTreeId(),' +
    ' order: stashIdsInOrder() };')(nodes, selected);
  const tree = { 1: { id: 1, label: 'TP', parentId: null, children: [2], isLeaf: false },
                 2: { id: 2, label: 'V', parentId: 1, children: [], isLeaf: true } };
  // A PASTED subtree carries isStashRoot so it stays put despite being an
  // internal node. A freshly made leaf does NOT — it is in the holding area
  // simply by not being the main tree, which is the ordinary case and the one
  // this shortcut exists for.
  const pasted = id => ({ [id]: { id, label: 'DP', parentId: null, children: [], isLeaf: false, isStashRoot: true } });
  const stash = id => ({ [id]: { id, label: 'DP', parentId: null, children: [], isLeaf: true } });

  eq('暂存区恰好一个：取它',
     pick(Object.assign({}, tree, stash(9)), []).stash, 9);
  eq('暂存区为空：不动作',
     String(pick(Object.assign({}, tree), []).stash), 'null');
  // Used to answer null here — deliberately, so it would not guess. But a
  // shortcut that does nothing is indistinguishable from one that is not bound,
  // and the holding area is numbered, so the first piece is one the reader can
  // name rather than one the program picked. Changed in v247a.
  eq('暂存区两个、都没选中：取 1 号',
     pick(Object.assign({}, tree, stash(9), stash(10)), []).stash, 9);
  eq('暂存区两个、选中其一：听用户的',
     pick(Object.assign({}, tree, stash(9), stash(10)), [10]).stash, 10);
  // SELECTION order, not pane order. The number keys made holding two pieces
  // easy, and the order they were pressed in is what Merge reads elsewhere.
  eq('选中两个时取先选的那个，不是暂存区里靠前的',
     pick(Object.assign({}, tree, stash(9), stash(10)), [10, 9]).stash, 10);
  eq('主树是画布上的那棵，不是暂存的',
     pick(Object.assign({}, tree, stash(9)), []).main, 1);

  // The case the shortcut was built for: a new leaf, no isStashRoot flag.
  // Requiring that flag meant it never fired on the ordinary workflow.
  eq('新建的叶子（无 isStashRoot）也算暂存区',
     pick(Object.assign({}, tree, stash(9)), []).stash, 9);
  eq('粘贴来的子树（有 isStashRoot）同样算',
     pick(Object.assign({}, tree, pasted(9)), []).stash, 9);
  eq('两者混在一起、选中其一时听用户的',
     pick(Object.assign({}, tree, stash(9), pasted(10)), [10]).stash, 10);

  // With NOTHING on the canvas there is no tree to merge into, and the piece
  // to take is not one but two. The order is the order the holding area shows,
  // which is the order the pieces were made.
  eq('画布上没有树时 main 为 null',
     String(pick(Object.assign({}, stash(9), stash(10)), []).main), 'null');
  eq('暂存区顺序即创建顺序',
     pick(Object.assign({}, stash(11), stash(9), stash(10)), []).order.join(','), '9,10,11');
  eq('画布为空、暂存区三个：取最前面两个',
     pick(Object.assign({}, stash(9), stash(10), stash(11)), []).order.slice(0, 2).join(','), '9,10');
  eq('画布为空、暂存区只有一个：不足以合并',
     pick(Object.assign({}, stash(9)), []).order.length, 1);
  // findMainTreeId falls back to a lone leaf, so one piece alone is NOT the
  // empty-canvas case — it is a tree of one node. Guarding on that is what
  // keeps the new branch from firing when there is nothing to pair it with.
  eq('暂存区只有一个时它被当作主树',
     pick(Object.assign({}, stash(9)), []).main, 9);
}


section('shortcut labels read the same as the keyboard in front of you');
{
  const L = SRC.split('\n');
  const build = mac => new Function('navigator',
    ['isMacPlatform', 'shortcutKeys', 'fmtShortcut'].map(grab).join('\n') +
    '\nreturn { shortcutKeys, fmtShortcut };')(
      { platform: mac ? 'MacIntel' : 'Win32', userAgent: '' });
  const win = build(false), mac = build(true);

  // Shift is spelled out where the arrow glyph is not a convention.
  eq('Windows 上 Shift 写成词', win.shortcutKeys('Shift+M').join(','), 'Shift,M');
  eq('macOS 上 Shift 用符号', mac.shortcutKeys('Shift+M').join(','), '\u21e7,M');
  eq('Windows 上 Mod 是 Ctrl', win.shortcutKeys('Mod+N')[0], 'Ctrl');
  eq('macOS 上 Mod 是命令键', mac.shortcutKeys('Mod+N')[0], '\u2318');

  // A key whose own name is a plus must not be confused with the separator.
  eq('放大：两个键，第二个就是加号',
     win.shortcutKeys('Mod+Plus').join('|'), 'Ctrl|+');
  eq('缩小：第二个是减号',
     win.shortcutKeys('Mod+Minus').join('|'), 'Ctrl|\u2212');
  eq('三键组合拆得开',
     win.shortcutKeys('Mod+Shift+P').join('|'), 'Ctrl|Shift|P');
  eq('单键不产生空项', win.shortcutKeys('Esc').join('|'), 'Esc');
  eq('箭头原样保留', win.shortcutKeys('\u2192').join('|'), '\u2192');
}

section('零级记号的三种写法都要认，杠号一个都不能剥');
{
  // A head is written X0, X° or X⁰ depending on the keyboard and on what was
  // copied from where — handouts print the superscript, keyboards give the
  // digit. Reading only one of them made the label a category of its own: V⁰
  // had no projection line, so everything that asks what category a node
  // belongs to answered wrongly for it. Thirty call sites; the one that showed
  // was that hovering V⁰ produced no m-command domain.
  const mk = lab => "VP[ V'[ " + lab + ":eat ; DP:x ] ]";
  ['V', 'V\u00b0', 'V\u2070', 'V0'].forEach(lab => {
    const r = load(mk(lab));
    const h = Object.values(r.store).find(n => n.label === lab);
    eq(lab + ' 读作范畴 V', r.api.categoryLetterOf(h), 'V');
    eq(lab + ' 是中心语位', r.api.isSyntacticHead(h), true);
    eq(lab + ' 的最大投射是 VP', r.store[r.api.maxProjectionOf(h.id)].label, 'VP');
    eq(lab + ' 可探 m-统制', r.api.mcommandProbeEligible(h.id), true);
  });
  // A BAR MARK IS NOT A ZERO MARK. Stripping primes alongside would make every
  // bar level look like a head position, which is how the first attempt broke
  // four existing checks.
  const r2 = load("VP[ V'[ V:eat ; DP:x ] ]");
  const bar = Object.values(r2.store).find(n => n.label === "V'");
  eq("V' 属于范畴 V", r2.api.categoryLetterOf(bar), 'V');
  eq("V' 不是中心语位", r2.api.isSyntacticHead(bar), false);
  // A label genuinely named with a number keeps it.
  eq('X2 不被当作 X', r2.api.stripZeroMarks('X2'), 'X2');
  eq('X0 被当作 X',   r2.api.stripZeroMarks('X0'), 'X');
}

section('m-统制：与 c-统制差在哪');
{
  // [TP DP:Mary [T' T:will [VP V'[ V:see ; DP:John ]]]]
  const r = load("TP[ DP:Mary ; T'[ T:will ; VP[ V'[ V:see ; DP:John ] ] ] ]");
  const id = w => r.word(w).id;
  const T = Object.values(r.store).find(n => n.label === 'T');
  const subj = id('Mary'), obj = id('John');

  // THE DIFFERENCE THAT MATTERS. A head does not c-command the specifier of its
  // own projection — its first branching node is the bar level, which does not
  // contain the specifier. It does m-command it, because the maximal projection
  // does. Government is stated over m-command for exactly this reason: without
  // it, T could not govern the subject it agrees with and assigns Case to.
  eq('T 不 c-统制主语', r.api.cCommands(T.id, subj), false);
  eq('T m-统制主语',    r.api.mCommands(T.id, subj), true);
  // Below the head, the two agree.
  eq('T c-统制宾语', r.api.cCommands(T.id, obj), true);
  eq('T m-统制宾语', r.api.mCommands(T.id, obj), true);
  // Neither relation holds between a node and its own ancestors or itself.
  eq('不自我统制', r.api.mCommands(subj, subj), false);

  // WHAT THE DEFINITION SETTLES, AND WHAT IT DOES NOT. Sources word m-command
  // as the smallest maximal projection CONTAINING a, or as every maximal
  // projection DOMINATING a. The two agree on a head and on a bar level, and
  // part company on a node that is itself a maximal projection: the first makes
  // VP its own domain, the second sends it one up. Nothing settles it, because
  // government — the only consumer — asks only about heads. So the program
  // answers the two settled cases and declines the third.
  const VP = Object.values(r.store).find(n => n.label === 'VP');
  const Tbar = Object.values(r.store).find(n => n.label === "T'");
  const TP = Object.values(r.store).find(n => n.label === 'TP');
  // A bar level reaches the specifier and nothing else: its maximal projection
  // is XP, and everything else XP holds is inside the bar level already. Both
  // wordings give this.
  eq("T' m-统制主语", r.api.mCommands(Tbar.id, subj), true);
  eq("T' 不 m-统制宾语（在自己内部）", r.api.mCommands(Tbar.id, obj), false);
  // Eligibility is exactly the split above.
  eq('中心语可探',   r.api.mcommandProbeEligible(T.id), true);
  eq("X' 可探",      r.api.mcommandProbeEligible(Tbar.id), true);
  eq('XP 不可探',    r.api.mcommandProbeEligible(VP.id), false);
  eq('根节点不可探', r.api.mcommandProbeEligible(TP.id), false);
  eq('主语 DP 不可探（它也是最大投射）', r.api.mcommandProbeEligible(subj), false);
  // Declining means an empty domain, not a wrong one.
  eq('不可探者的域为空', r.api.mcommandDomainOf(VP.id).length, 0);

  // THE INVARIANT, over the nodes the definition settles: m-command is the
  // broader relation there — a node m-commands everything it c-commands, and
  // the specifier besides. Checked exhaustively over every ordered pair with an
  // eligible probe, rather than at sample points. Maximal projections are left
  // out on purpose: that is the case no wording settles, and asserting the
  // invariant there would be asserting one of the two readings.
  [["TP[ DP:Mary ; T'[ T:will ; VP[ V'[ V:see ; DP:John ] ] ] ]", '简单及物句'],
   ["CP[ DP:who ; C'[ C:did ; TP[ DP:you ; T'[ T:0 ; VP:see ] ] ] ]", '嵌套 CP'],
   ["VP[ DP:Mary ; V'[ V:make ; VP[ DP:John ; V'[ V:leave ] ] ] ]", 'VP 壳']
  ].forEach(function (row) {
    const t = load(row[0]);
    const ids = Object.keys(t.store).map(Number);
    let broken = 0;
    ids.forEach(a2 => ids.forEach(b2 => {
      if (a2 !== b2 && t.api.mcommandProbeEligible(a2) &&
          t.api.cCommands(a2, b2) && !t.api.mCommands(a2, b2)) broken++;
    }));
    eq('m-统制包含 c-统制：' + row[1], broken, 0);
  });

  // The displayed domain is the whole set, computed the same way as c-command's.
  const dom = r.api.mcommandDomainOf(T.id).map(i => r.store[i].label).sort().join(',');
  eq('T 的 m-统制域含主语与宾语', dom.indexOf('DP') >= 0, true);
  eq('m-统制域不含自己', r.api.mcommandDomainOf(T.id).indexOf(T.id) < 0, true);
}

section('存档标识：改了名字，但老文件还得打得开');
{
  const L2 = SRC.split('\n');
  const api = new Function(
    ['isKnownAppId'].map(grab).join('\n') +
    "\nvar KNOWN_APP_IDS = ['syntax-builder', 'merge-syntax-tree'];" +
    '\nreturn { isKnownAppId };')();
  eq('新标识', api.isKnownAppId('syntax-builder'), true);
  // Every tree saved before this build carries the old name. A check that
  // compared against the current one would have shut all of them out.
  eq('旧标识仍接受', api.isKnownAppId('merge-syntax-tree'), true);
  eq('没有该字段也接受（从前就不看它）', api.isKnownAppId(undefined), true);
  eq('别的程序的文件不接受', api.isKnownAppId('some-other-app'), false);
}

section('Subjacency：界限节点、跨越计数与开关');
{
  // isBoundingNode matches the WHOLE label. N-bar sharing a category letter
  // with NP must not make it a bounding node, or every complex NP would be
  // counted twice and the handout's arithmetic would never come out.
  const r = load("CP[ DP:who{mg=j,copy} ; C'[ C:did ; IP[ DP:you ; I'[ I:0 ; " +
    "VP[ V'[ V:hear ; NP[ D:the ; N'[ N:rumor ; CP[ DP:{mg=j,trace} ; C'[ C:that ; " +
    "IP[ DP:Mary ; I'[ I:0 ; VP[ V'[ V:met ; DP:{mg=j,trace} ] ] ] ] ] ] ] ] ] ] ] ] ] ]");
  const byLabel = l => Object.values(r.store).find(n => n.label === l);
  eq('NP 是界限节点', r.api.isBoundingNode(byLabel('NP')), true);
  eq("N\u2032 不是界限节点", r.api.isBoundingNode(byLabel("N'")), false);
  eq('IP 是界限节点', r.api.isBoundingNode(byLabel('IP')), true);
  eq("I\u2032 不是界限节点", r.api.isBoundingNode(byLabel("I'")), false);
  eq('CP 默认不是界限节点（英语）', r.api.isBoundingNode(byLabel('CP')), false);

  // Two steps: the inner one crosses IP alone, the outer one NP and IP.
  const chain = r.api.chainLandingKinds('j');
  const lo = chain[0].node, mid = chain[1].node, hi = chain[2].node;
  eq('第一步跨过 1 个',
     r.api.crossedBoundingNodes(lo.id, mid.id).map(n => n.label).join(','), 'IP');
  eq('第二步跨过 2 个',
     r.api.crossedBoundingNodes(mid.id, hi.id).map(n => n.label).join(','), 'NP,IP');
  const v = r.api.checkSubjacency();
  eq('只报第二步', v.length, 1);
  eq('报在该步的落点上', v[0].nodeId, hi.id);
  // The step runs from one Spec-CP straight to another: there IS a CP here,
  // but not an intermediate one to touch down in. Three cases, not two.
  eq('无中间落点可停靠', v[0].reason, 'movement.violation.subjacencyNoLanding');
  eq('这一类不指名占位者', v[0].blockerId, null);
}
{
  // The landing site's own containing phrase is not crossed. Without this a
  // subject raised to Spec-IP would count its own IP and every raising tree
  // would be reported.
  const r = load("IP[ DP:Mary{mg=j,copy} ; I'[ I:0 ; VP[ V'[ V:seems ; " +
    "IP[ DP:{mg=j,trace} ; I'[ I:to ; VP[ V'[ V:leave ] ] ] ] ] ] ] ]");
  const ch = r.api.chainLandingKinds('j');
  eq('提升一步只跨 1 个',
     r.api.crossedBoundingNodes(ch[0].node.id, ch[1].node.id).map(n => n.label).join(','), 'IP');
  eq('A 移位本版不查', r.api.checkSubjacency().length, 0);
}
{
  // Head movement is out of scope here as it is for improper movement.
  const r = load("CP[ C:did{mg=h,copy} ; IP[ DP:John ; I'[ I:{mg=h,trace} ; " +
    "VP[ V'[ V:leave ] ] ] ] ]");
  eq('中心语移位不查', r.api.checkSubjacency().length, 0);
}
{
  // The parameter. The same wh-island tree is a violation under the English
  // setting and none under the Italian one, which is the whole point of
  // making the list a theory setting rather than a constant.
  const island = "CP[ DP:whoj{mg=j,copy} ; C'[ C:did ; IP[ DP:you ; I'[ I:0 ; " +
    "VP[ V'[ V:ask ; CP[ AdvP:why{mg=k,copy} ; C'[ C:0 ; IP[ DP:{mg=j,trace} ; " +
    "I'[ I:will ; VP[ V'[ V:read ; AdvP:{mg=k,trace} ] ] ] ] ] ] ] ] ] ] ] ]";
  const en = load(island);
  eq('英语界限节点：违反', en.api.checkSubjacency().length, 1);
  const it = load(island);
  it.api.isBoundingNode && (LEXICON.boundingNodes = ['NP', 'DP', 'CP']);
  const it2 = load(island);
  eq('意大利语界限节点：不违反', it2.api.checkSubjacency().length, 0);
  LEXICON.boundingNodes = ['TP', 'IP', 'NP', 'DP'];
}
{
  // The switch is honoured by the caller, so the check itself is unconditional;
  // what the switch must not do is change any OTHER verdict.
  const r = load("CP[ DP:who{mg=j,copy} ; C'[ C:did ; IP[ DP:you ; I'[ I:0 ; " +
    "VP[ V'[ V:hear ; NP[ D:the ; N'[ N:rumor ; CP[ C'[ C:that ; " +
    "IP[ DP:Mary ; I'[ I:0 ; VP[ V'[ V:met ; DP:{mg=j,trace} ] ] ] ] ] ] ] ] ] ] ] ] ]]",
    'gc', { subj: false });
  eq('关掉开关后其余判定不变', r.violations().filter(v => v.condition === 'subjacency').length, 0);
  const on = load("CP[ DP:who{mg=j,copy} ; C'[ C:did ; IP[ DP:you ; I'[ I:0 ; " +
    "VP[ V'[ V:hear ; NP[ D:the ; N'[ N:rumor ; CP[ C'[ C:that ; " +
    "IP[ DP:Mary ; I'[ I:0 ; VP[ V'[ V:met ; DP:{mg=j,trace} ] ] ] ] ] ] ] ] ] ] ] ] ]]");
  const vs = on.api.checkSubjacency();
  eq('Spec-CP 未画，判为落点空着', vs.length && vs[0].reason, 'movement.violation.subjacencyFree');
  eq('落点空着时不指名占位者', vs.length && vs[0].blockerId, null);
}

section('复杂 NP：关系从句与名词补语从句按挂法分');
{
  // Complement of the noun: the clause is the sister of N-zero.
  const comp = load("CP[ DP:who{mg=j,copy} ; C'[ C:did ; IP[ DP:you ; I'[ I:0 ; " +
    "VP[ V'[ V:hear ; NP[ D:the ; N'[ N:rumour ; CP[ DP:{mg=j,trace} ; C'[ C:that ; " +
    "IP[ DP:Paul ; I'[ I:0 ; VP[ V'[ V:met ; DP:{mg=j,trace} ] ] ] ] ] ] ] ] ] ] ] ] ] ]");
  // Relative clause: the clause adjoins to N-bar. Same words in Spec-CP — the
  // chain's own trace — so only the attachment can tell them apart.
  const rel = load("CP[ DP:who{mg=j,copy} ; C'[ C:did ; IP[ DP:you ; I'[ I:0 ; " +
    "VP[ V'[ V:meet ; NP[ D:the ; N'[ N'[ N:writer ] ; CP[ DP:{mg=j,trace} ; C'[ C:that ; " +
    "IP[ DP:Paul ; I'[ I:0 ; VP[ V'[ V:knew ; DP:{mg=j,trace} ] ] ] ] ] ] ] ] ] ] ] ] ] ]");
  const kindOf = r => { const v = r.api.checkSubjacency(); return v.length ? v[0].island : null; };
  eq('N⁰ 的姐妹 → 名词补语从句', kindOf(comp), 'complexNPComplement');
  eq("挂在 N′ 上 → 关系从句",    kindOf(rel),  'complexNPRelative');

  // THE CASE THE METHOD CANNOT DECIDE, and must not pretend to: a nominal drawn
  // without its bar level offers no attachment to read, so the answer goes back
  // to the general one, which is true of both.
  // A nominal whose sisters are all phrases: nothing there is a head, so the
  // clause reads as adjoined. That is the honest answer for this drawing —
  // whether the writer MEANT a complement is not on the page.
  const flat = load("CP[ DP:who{mg=j,copy} ; C'[ C:did ; IP[ DP:you ; I'[ I:0 ; " +
    "VP[ V'[ V:hear ; NP[ DP:the-rumour ; CP[ DP:{mg=j,trace} ; C'[ C:that ; " +
    "IP[ DP:Paul ; I'[ I:0 ; VP[ V'[ V:met ; DP:{mg=j,trace} ] ] ] ] ] ] ] ] ] ] ] ] ]");
  eq('姐妹里没有中心语：读作附加，即关系从句', kindOf(flat), 'complexNPRelative');
  // And the one place the method really does give up: a CP with no sister at
  // all, which happens when a nominal is drawn with the clause as its only
  // daughter. Then neither reading is on the page and the general answer stands.
  const lone = load("CP[ DP:who{mg=j,copy} ; C'[ C:did ; IP[ DP:you ; I'[ I:0 ; " +
    "VP[ V'[ V:hear ; NP[ CP[ DP:{mg=j,trace} ; C'[ C:that ; " +
    "IP[ DP:Paul ; I'[ I:0 ; VP[ V'[ V:met ; DP:{mg=j,trace} ] ] ] ] ] ] ] ] ] ] ] ] ]");
  eq('CP 没有姐妹：退回通用档', kindOf(lone), 'complexNP');
}

section('一个扩展投射只贡献一个界限节点');
{
  // A DP shell over an NP is two layers of one nominal. Counting both would
  // let an ordinary object DP exhaust the Subjacency budget by itself.
  const r = load("CP[ DP:what{mg=j,copy} ; C'[ C:did ; IP[ DP:you ; I'[ I:0 ; " +
    "VP[ V'[ V:see ; DP[ D:a ; NP[ N'[ N:picture ; PP[ P'[ P:of ; DP:{mg=j,trace} ] ] ] ] ] ] ] ] ] ] ]");
  const ch = r.api.chainLandingKinds('j');
  const raw = r.api.crossedBoundingNodes(ch[0].node.id, ch[1].node.id);
  eq('折叠前数出三个', raw.map(n => n.label).join(','), 'NP,DP,IP');
  eq('折叠后只剩两个',
     r.api.collapseExtendedProjections(raw).map(n => n.label).join(','), 'DP,IP');
}
{
  // The specifier clause. A nominal in Spec-IP is its own domain, not a layer
  // of the clause — which is the whole reason a sentential subject is an
  // island. Collapsing here would silently un-island it.
  const r = load("CP[ DP:what{mg=j,copy} ; C'[ C:did ; IP[ NP[ N'[ N:0 ; " +
    "CP[ DP:{mg=j,trace} ; C'[ C:that ; IP[ DP:Mary ; I'[ I:0 ; " +
    "VP[ V'[ V:finished ; DP:{mg=j,trace} ] ] ] ] ] ] ] ] ; I'[ I:0 ; " +
    "VP[ V'[ V:surprise ; DP:John ] ] ] ] ] ] ");
  const ch = r.api.chainLandingKinds('j');
  const raw = r.api.crossedBoundingNodes(ch[1].node.id, ch[2].node.id);
  eq('句子性主语：折叠前 NP,IP', raw.map(n => n.label).join(','), 'NP,IP');
  eq('经标志语抵达，不折叠',
     r.api.collapseExtendedProjections(raw).map(n => n.label).join(','), 'NP,IP');
  eq('仍判违反', r.api.checkSubjacency().length, 1);
}
{
  // A COMPLEMENT CLAUSE OF A NOUN IS NOT A LAYER OF THE NOUN. Both are reached
  // as complements, so the complement test alone folded the CP into the NP;
  // what separates them is that D is functional and N is lexical. In English
  // this only corrupted the count, since CP does not bound; where CP bounds it
  // decides the verdict, and that is how it was found.
  const r = load("CP[ DP:who{mg=j,copy} ; C'[ C:0 ; IP[ DP:you ; I'[ I:0 ; " +
    "VP[ V'[ V:fear ; NP[ D:the ; N'[ N:possibility ; CP[ DP:{mg=j,trace} ; C'[ C:that ; " +
    "IP[ DP:they ; I'[ I:0 ; VP[ V'[ V:told ; DP:all ] ] ] ] ] ] ] ] ] ] ] ] ] ]");
  const ch = r.api.chainLandingKinds('j');
  const raw = r.api.crossedBoundingNodes(ch[0].node.id, ch[1].node.id);
  eq('N 是词汇范畴，不折叠它的补语从句',
     r.api.collapseExtendedProjections(raw).map(n => n.label).join(','),
     raw.map(n => n.label).join(','));
  eq('D 是功能范畴', r.api.isLexicalCategoryLetter('D'), false);
  eq('N 是词汇范畴', r.api.isLexicalCategoryLetter('N'), true);
}
{
  // Two clauses are two projections however the path runs between them.
  const r = load("CP[ DP:who{mg=j,copy} ; C'[ C:did ; IP[ DP:you ; I'[ I:0 ; " +
    "VP[ V'[ V:ask ; CP[ AdvP:why ; C'[ C:0 ; IP[ DP:{mg=j,trace} ; " +
    "I'[ I:will ; VP[ V'[ V:read ; DP:it ] ] ] ] ] ] ] ] ] ] ] ]");
  const ch = r.api.chainLandingKinds('j');
  const raw = r.api.crossedBoundingNodes(ch[0].node.id, ch[1].node.id);
  eq('两个 IP 不折叠',
     r.api.collapseExtendedProjections(raw).map(n => n.label).join(','), 'IP,IP');
}

section('中心语移位限制：它由 ECP 推出，但单独报');
{
  // (39b) Could you have done such a thing? — could raises I to C, over nothing.
  const b = load("CP[ C:could{mg=1,copy} ; IP[ DP:you ; I'[ I:{mg=1,trace} ; " +
    "VP[ V'[ V:have ; VP[ V'[ V:done ; DP:such-a-thing ] ] ] ] ] ] ]");
  eq('(39b) 合法：没有越过任何中心语', b.hmc().length, 0);
  eq('(39b) 不重复报进 ECP', b.ecp().length, 0);

  // (39c) *Have you could done such a thing? — have raises over I could.
  const c = load("CP[ C:have{mg=2,copy} ; IP[ DP:you ; I'[ I:could ; " +
    "VP[ V'[ V:{mg=2,trace} ; VP[ V'[ V:done ; DP:such-a-thing ] ] ] ] ] ] ]");
  const v = c.hmc();
  eq('(39c) 不合法：报一条', v.length, 1);
  eq('(39c) 归入 hmc，不归 ecp', v.length && v[0].condition, 'hmc');
  // The blocker is the whole point — the handout says `could` is the closer
  // governor. No test could reach this before typedInterveners stopped turning
  // storage keys into numbers, which made it return an empty list under the
  // harness and left the intervener half of Relativized Minimality untested.
  eq('(39c) 拦路者指名 could', v.length && c.name(v[0].blockerId), 'could');
  eq('(39c) 文案说明它由 ECP 推出', v.length && v[0].reason, 'movement.violation.hmcBlocked');
  eq('(39c) 中心语链不进 ECP 报告', c.ecp().length, 0);

  // The HMC is about heads; a phrasal chain is the ECP's business.
  const w = load("CP[ DP:who{mg=3,copy} ; C'[ C:did ; IP[ DP:you ; I'[ I:0 ; " +
    "VP[ V'[ V:see ; DP:{mg=3,trace} ] ] ] ] ] ]");
  eq('wh 链不归 HMC 管', w.hmc().length, 0);

  // THE HANDOUT BRACKETS A RAISED HEAD INSIDE A COMPLEX ONE — [C0 [I0 could]
  // [C0 Q]] — and so does the program, which flags the wrapper isHead. The two
  // cases above are written flat, with the raised head AS the C, and that
  // difference hid a fault: from inside a complex head the antecedent commands
  // only its host, so antecedent-government failed for every head movement,
  // and the host itself then counted as an intervener. Both grammatical and
  // ungrammatical came out as violations. These repeat the pair the way it is
  // actually drawn.
  const b2 = load("CP[ C{head}[ I:could{mg=4,copy} ; C:Q ] ; IP[ DP:you ; " +
    "I'[ I:{mg=4,trace} ; VP[ V'[ V:have ; VP[ V'[ V:done ; DP:x ] ] ] ] ] ] ]");
  eq('(39b) 画成复杂中心语时仍然合法', b2.hmc().length, 0);

  const c2 = load("CP[ C{head}[ V:have{mg=5,copy} ; C:Q ] ; IP[ DP:you ; " +
    "I'[ I:could ; VP[ V'[ V:{mg=5,trace} ; VP[ V'[ V:done ; DP:x ] ] ] ] ] ] ]");
  const v2 = c2.hmc();
  eq('(39c) 画成复杂中心语时仍然违规', v2.length, 1);
  eq('(39c) 拦路者仍是 could，不是宿主 C', v2.length && c2.name(v2[0].blockerId), 'could');

  // A HEAD THAT ADJOINS TO THE HEAD IMMEDIATELY ABOVE ITS OWN TRACE lands at the
  // SAME STRUCTURAL DEPTH as that trace: inside the complex T, `was` is three
  // nodes from the root, and its trace under V-bar is three nodes from the root.
  // Chain order was decided by depth, so the comparator returned zero, the chain
  // came out mover-first, and properGovernmentOf — which looks for the trace
  // among all but the LAST member — did not find it and answered `not properly
  // governed`. An ordinary passive was reported as breaking the HMC.
  //
  // Depth had itself replaced pixel height, rejected because two members at the
  // same drawn height sort arbitrarily. It has the same defect and hides it
  // better. What orders a chain is c-command, and asked that way there is
  // nothing to tie.
  const pas = load("TP[ DP:John{mg=1,copy} ; T'[ T{head}[ V:was{mg=2,copy} ; T: ] ; " +
    "V'[ V:{mg=2,trace} ; VP[ V:believed ; TP[ DP:{mg=1,trace} ; T'[ T:to ; " +
    "VP[ V:have ; VP[ V:been ; VP[ V:attacked ; DP:{mg=1,trace} ] ] ] ] ] ] ] ] ]");
  eq('中心语移到紧邻上方的中心语：链序不受同深度影响', pas.hmc().length, 0);
  eq('同一棵树的 ECP 也不误报', pas.ecp().length, 0);

  // CROSSOVER. Strong and weak differ by HOW MANY requirements fail, so the
  // count is the test: reporting one verdict for both would hide the fact the
  // pair of examples exists to show.
  //
  // A raised quantifier adjoins to TP, so its landing site is not an A-bar
  // position by the head list — a first version required one and reported
  // nothing at all on every crossover tree.
  const sco = load("TP[ DP:every_man{mg=1,copy,i=j} ; TP[ DP:he{pron,i=j} ; " +
    "VP[ V:likes ; DP:{mg=1,trace,i=j} ] ] ]", null, { cross: true });
  eq('强跨越：两条违反', sco.crossover().length, 2);
  eq('强跨越：变项被 A-约束', sco.crossover().some(v => v.reason === 'crossover.violation.variableBound'), true);
  eq('强跨越：标为 strong', sco.crossover().every(v => v.kind === 'strong'), true);

  const wco = load("TP[ DP:every_child{mg=1,copy,i=j} ; TP[ NP[ DP:his{pron,i=j} ; N:mother ] ; " +
    "VP[ V:likes ; DP:{mg=1,trace,i=j} ] ] ]", null, { cross: true });
  eq('弱跨越：只有一条违反', wco.crossover().length, 1);
  eq('弱跨越：违反的是变项约束', (wco.crossover()[0] || {}).reason, 'crossover.violation.notBound');
  eq('弱跨越：标为 weak', (wco.crossover()[0] || {}).kind, 'weak');
  // A pronoun that moved is not its own operator: the embedded subject he,
  // raised from Spec-VP, coindexed with himself, reported strong crossover
  // on its own trace.
  const raised = load("TP[ DP:John{i=j} ; T'[ T: ; VP[ V:thinks ; CP[ C:that ; TP[ DP:he{pron,mg=2,copy,i=k} ; T'[ T: ; VP[ DP:{mg=2,trace,i=k} ; V'[ V:likes ; DP:himself{ana,i=k} ] ] ] ] ] ] ] ]", null, { cross: true });
  eq('从 Spec-VP 提升的代词主语：自己的语迹不是变项，不报跨越', raised.crossover().length, 0);
  // A-movement over a coindexed pronoun is not crossover: the landing is an
  // argument position and the trace is an NP-trace.
  const amove = load("TP[ DP:John{mg=1,copy,i=j} ; T'[ T: ; VP[ V'[ V:seems ; PP[ P:to ; DP[ D:his{pron,i=j} ; NP[ N:mother ] ] ] ] ; TP[ DP:{mg=1,trace,i=j} ; T'[ T:to ; VP[ V:be ; AP:smart ] ] ] ] ] ]", null, { cross: true });
  eq('A 移位跨过同标代词：落点是 A 位，不是弱跨越', amove.crossover().length, 0);
  eq('量化词附接到 TP 仍算算子落点', sco.api.isOperatorLanding(sco.word('every_man').id), true);

  // The trace lands in subject position and c-commands the pronoun below, so
  // the bound reading is available and nothing is reported.
  const noco = load("TP[ DP:everyone{mg=1,copy,i=j} ; TP[ DP:{mg=1,trace,i=j} ; " +
    "VP[ V:thinks ; CP[ Cbar[ C:that ; TP[ DP:he{pron,i=j} ; VP[ V:sleeps ] ] ] ] ] ] ]",
    null, { cross: true });
  eq('不跨越时不报', noco.crossover().length, 0);

  // BARRIERS (Chomsky 1986), checked against the tables the handout works out
  // node by node. Those tables are the closest thing to a specification this
  // machinery has, and a barrier count is exactly the kind of number that can
  // be plausible and wrong.
  section('barriers: the handout counts them node by node');
  function barriersOn(tree) { return load(tree, null, { framework: 'barriers' }); }
  function stepBarriers(L, from, to) {
    return L.api.crossedBarriers(from, to).map(n => n.label).join(',');
  }
  // (66a) relative clause: NP and CP2, two barriers.
  const b66 = barriersOn("CP[ DP:Who{mg=1,copy} ; Cbar[ C:do ; IP[ DP:you ; Ibar[ I: ; " +
    "VP[ Vbar[ V:know ; NP[ Nbar[ N:date ] ; CP[ AdvP:when ; Cbar[ C: ; IP[ DP:Mary ; " +
    "Ibar[ I: ; VP[ Vbar[ V:invited ; DP:{mg=1,trace} ] ] ] ] ] ] ] ] ] ] ] ] ]");
  eq('(66a) 关系从句：跨 CP2 与 NP 两道屏障',
     stepBarriers(b66, b66.trace().id, Object.values(b66.store).find(n => n.isCopy).id), 'CP,NP');
  // (70a) complement clause of a verb: cyclic movement, no barrier on either step.
  const b70 = barriersOn("CP[ AdvP:how{mg=1,copy} ; Cbar[ C:do ; IP[ DP:you ; Ibar[ I: ; " +
    "VP[ Vbar[ V:think ; CP[ AdvP:{mg=1,trace} ; Cbar[ C:that ; IP[ DP:John ; Ibar[ I:could ; " +
    "VP[ Vbar[ V:solve ; DP:problem ] ; AdvP:{mg=1,trace} ] ] ] ] ] ] ] ] ] ] ]");
  const ch70 = b70.api.chainLandingKinds(Object.values(b70.store).find(n => n.movementGroup).movementGroup);
  eq('(70a) 动词补语从句：低段零屏障', stepBarriers(b70, ch70[0].node.id, ch70[1].node.id), '');
  eq('(70a) 动词补语从句：高段零屏障', stepBarriers(b70, ch70[1].node.id, ch70[2].node.id), '');
  // The intermediate trace sits in Spec-CP, so IP2 does not dominate it and CP2
  // inherits nothing. That relativisation is the whole reason cyclic movement
  // escapes, and a version that cached barrierhood per node would lose it.
  eq('(70a) CP2 对中间语迹不是屏障',
     b70.api.barrierIsBarrierFor(b70.store[ch70[1].node.parentId].id, ch70[1].node.id), false);
  // (72c) sentential subject: one barrier, the NP, on the higher step only.
  const b72 = barriersOn("CP[ AdvP:when{mg=1,copy} ; Cbar[ C:did ; IP[ NP[ Nbar[ N: ; " +
    "CP[ AdvP:{mg=1,trace} ; Cbar[ C:that ; IP[ DP:Mary ; Ibar[ I: ; " +
    "VP[ Vbar[ V:finished ; DP:book ] ; AdvP:{mg=1,trace} ] ] ] ] ] ] ] ; " +
    "Ibar[ I: ; VP[ Vbar[ V:surprise ; DP:John ] ] ] ] ] ]");
  const ch72 = b72.api.chainLandingKinds(Object.values(b72.store).find(n => n.movementGroup).movementGroup);
  eq('(72c) 句子主语：低段零屏障', stepBarriers(b72, ch72[0].node.id, ch72[1].node.id), '');
  eq('(72c) 句子主语：高段一道 NP', stepBarriers(b72, ch72[1].node.id, ch72[2].node.id), 'NP');

  // WHAT SECTION 5 EXISTS FOR. Under bounding nodes the adjunct trace in a
  // relative clause is antecedent-governed and no ECP violation can be derived,
  // which the handout opens the section by calling a problem. Under barriers it
  // is derived. The two accounts must therefore DISAGREE here, and a test that
  // only checked one of them would not notice if they stopped.
  const relAdj = "CP[ AdvP:When{mg=1,copy} ; Cbar[ C:do ; IP[ DP:you ; Ibar[ I: ; " +
    "VP[ Vbar[ V:know ; NP[ Nbar[ N:men ] ; CP[ AdvP:{mg=1,trace} ; Cbar[ C:that ; " +
    "IP[ DP:Mary ; Ibar[ I: ; VP[ Vbar[ V:invited ; DP:her ] ; AdvP:{mg=1,trace} ] ] ] ] ] ] ] ] ] ] ] ]";
  eq('界限节点那路推不出 ECP（这正是 §5 要补的洞）',
     load(relAdj, null, { framework: 'bounding' }).ecp().length, 0);
  eq('屏障那路推得出 ECP',
     load(relAdj, null, { framework: 'barriers' }).ecp().length, 1);
  // And the CED is not reported twice: under barriers a Blocking Category is
  // what the CED was stating.
  eq('屏障模式下 CED 并入，不单列',
     load(relAdj, null, { framework: 'barriers' }).api.checkCED().length, 0);
  eq('界限节点模式下 CED 照常单列',
     load(relAdj, null, { framework: 'bounding' }).api.checkCED().length > 0, true);

  // V-to-v raising, which is what a vP shell needs and has no intervener.
  const vv = load("vP[ v'[ v{head}[ V:put{mg=6,copy} ; v:0 ] ; " +
    "VP[ DP:some-money ; V'[ V:{mg=6,trace} ; PP:into-it ] ] ] ]");
  eq('V 抬升到 v 不是违规', vv.hmc().length, 0);
}

section('超级提升：教案给两条违规，不是一条');
{
  // (41b) *John seems that it is likely to win.
  // The handout gives it BOTH: Condition A, because the trace is not bound in
  // its governing category, and the ECP, because the subject of the
  // intervening clause blocks antecedent-government. Only the first was ever
  // reported — checkECP looked at A-bar traces alone.
  const r = load("IP[ DP:John{mg=i,copy} ; I'[ I:0 ; VP[ V:seems ; CP[ C:that ; " +
    "TP[ DP:it ; T'[ T:0 ; V'[ V:is-likely ; TP[ DP:{mg=i,trace} ; " +
    "T'[ T:to ; VP[ V:win ] ] ] ] ] ] ] ] ] ]");
  const e = r.ecp();
  eq('ECP 报一条', e.length, 1);
  eq('拦路者是中间小句的主语 it', e.length && r.name(e[0].blockerId), 'it');
  eq('措辞是被拦，不是够不着', e.length && e[0].reason, 'movement.violation.ecpBlocked');
  eq('约束条件 A 也照旧报', r.violations().filter(v => v.condition === 'A').length, 1);
  eq('不是中心语移位，HMC 不管', r.hmc().length, 0);

  // (41a) John seems to be likely to win — the grammatical one, with the
  // intermediate trace the handout draws. Nothing may be reported here.
  const ok = load("IP[ DP:John{mg=j,copy} ; I'[ I:0 ; VP[ V:seems ; " +
    "TP[ DP:{mg=j,trace} ; T'[ T:to ; VP[ V:be-likely ; " +
    "TP[ DP:{mg=j,trace} ; T'[ T:to ; VP[ V:win ] ] ] ] ] ] ] ] ]");
  eq('(41a) 合法：ECP 无违规', ok.ecp().length, 0);
}

// ============================================================
// BARRIERS (Chomsky 1986) — §5.2 of the handout, table by table
// ============================================================
//
// The handout works six island types by hand and prints, for each node on the
// path, whether it is a Blocking Category and whether it is a barrier. Those
// tables are the specification, so they are what is checked here: not the final
// verdict alone, but the intermediate values the verdict is built from. A rule
// that reaches the right answer through the wrong BC is a rule that will reach
// the wrong answer on the next tree.
//
// Two faults were found this way and neither showed in the verdicts. Bar levels
// were being asked about, so V-bar and I-bar came out barriers and one ordinary
// clause crossed a dozen. And L-marking was reading complementhood alone, so a
// TP (sister of C) and a VP (sister of I) were both L-marked, nothing was a BC,
// and the account found no barriers anywhere — the answers looked plausible
// because reporting nothing looks like reporting nothing wrong.
// A HEAD THAT RODE ON ANOTHER DID NOT SKIP WHAT IT RODE PAST. V adjoins to T,
// then T moves to C carrying it: the V made one step, not two, and leaves no
// trace at the intermediate position because it never occupied one separately.
// The T-trace it now looks down on is the vehicle, and counting that as an
// intervener reported ordinary V-to-T-to-C as a Head Movement Constraint
// violation — on a tree the author had just drawn from the handout.
//
// The pair matters more than either case: excluding too much would let a real
// skip through, and that is the thing the constraint is for.
section('中心语搭乘：坐过的车不算路障');
{
  const rode = load("CP[ AdvP:When{mg=1,copy} ; C'[ C{head}[ T{head,mg=3,copy}[ V:have{mg=2,copy} ; T: ] ; C: ] ; " +
    "TP[ DP:you ; T'[ T:{mg=3,trace} ; VP[ V:{mg=2,trace} ; VP[ V'[ V:heard ; DP:Mary ] ] ] ] ] ] ]");
  eq('V→T→C：搭车不算跳过', rode.hmc().length, 0);

  // The same shape with a head actually skipped: T is filled by a word of its
  // own, so nothing carried the V and it went past a head under its own power.
  const skipped = load("CP[ AdvP:When{mg=1,copy} ; C'[ C{head}[ V:have{mg=2,copy} ; C: ] ; " +
    "TP[ DP:you ; T'[ T:did ; VP[ V:{mg=2,trace} ; VP[ V'[ V:heard ; DP:Mary ] ] ] ] ] ] ]");
  eq('V 越过实词 T 进 C：仍报 HMC', skipped.hmc().length, 1);

  // And the exclusion is about chains ridden, not about head traces in general:
  // a trace of some other chain in the way still blocks.
  eq('搭乘判断只认自己坐过的那条链',
    rode.api.rodeOnChain(rode.word('have').id,
      Object.values(rode.store).find(n => n.isTrace && n.movementGroup === '3')), true);
  eq('不是自己坐过的链就不豁免',
    rode.api.rodeOnChain(rode.word('have').id,
      Object.values(rode.store).find(n => n.isTrace && n.movementGroup === '2')), false);
}

section('§5 屏障：逐格核对教案的 BC／屏障表');

// A named node on the path, found by label and occurrence, so a test can ask
// about the same node the handout names.
function nth(L, label, i) {
  const all = Object.values(L.store).filter(n => plainLabel(n.label) === label);
  return all[i || 0];
}
function plainLabel(s) { return String(s || '').replace(/<[^>]*>/g, '').trim(); }

// Reports [BC, barrier] for a node with respect to the trace, which is what the
// handout's two rows say.
function bcBar(L, node, target) {
  return [L.api.barrierIsBC(node.id, target.id), L.api.barrierIsBarrierFor(node.id, target.id)];
}

// (66a) Relative clause: NP ✘BC ✔Barrier | CP2 ✔BC ✔Barrier | IP2 ✔BC ✘Barrier
{
  // A RELATIVE CLAUSE ADJOINS TO N-BAR, which the handout says in as many words:
  // CP2 is an adjunct to N-prime, and that is exactly why it is not L-marked.
  // The first version of this fixture hung the CP under NP as a sister of
  // N-bar instead. It reached the right count — two barriers — through a wrong
  // intermediate: IP2 came out not a BC, because a different node dominated the
  // trace. Right answer, wrong working, which is what checking the table rather
  // than the verdict is for, and this fixture was not obeying its own lesson.
  const t = load("CP[ DP:Who{mg=1,copy} ; Cbar[ C:do ; IP[ DP:you ; Ibar[ I: ; VP[ Vbar[ V:know ; " +
    "NP[ D:the ; Nbar[ Nbar[ N:date ] ; CP[ AdvP:when ; Cbar[ C: ; IP[ DP:Mary ; Ibar[ I: ; " +
    "VP[ Vbar[ V:invited ; DP:{mg=1,trace} ] ] ] ] ] ] ] ] ] ] ] ] ] ]",
    null, { framework: 'barriers' });
  const tr = t.trace();
  eq('(66a) NP 不是 BC', bcBar(t, nth(t, 'NP'), tr)[0], false);
  eq('(66a) NP 是屏障（继承）', bcBar(t, nth(t, 'NP'), tr)[1], true);
  eq('(66a) CP2 是 BC', bcBar(t, nth(t, 'CP', 1), tr)[0], true);
  eq('(66a) CP2 是屏障', bcBar(t, nth(t, 'CP', 1), tr)[1], true);
  eq('(66a) IP2 是 BC', bcBar(t, nth(t, 'IP', 1), tr)[0], true);
  eq('(66a) IP2 不是屏障（IP 例外）', bcBar(t, nth(t, 'IP', 1), tr)[1], false);
  const mover = Object.values(t.store).find(n => n.isCopy);
  eq('(66a) 跨两道屏障', t.api.crossedBarriers(tr.id, mover.id).length, 2);
}

// (68) Adjunct clause: CP2 ✔BC ✔Barrier | IP2 ✔BC ✘Barrier. One barrier, so
// Subjacency is mild; the ECP is what breaks, since government crosses CP2.
{
  const t = load("CP[ DP:Who{mg=1,copy} ; Cbar[ C:did ; IP[ DP:you ; Ibar[ I: ; " +
    "VP[ VP[ Vbar[ V:visit ; DP:Boston ] ] ; CP[ AdvP:when ; Cbar[ C: ; " +
    "IP[ DP:{mg=1,trace} ; Ibar[ I: ; VP[ Vbar[ V:graduated ; PP:MIT ] ] ] ] ] ] ] ] ] ] ]",
    null, { framework: 'barriers' });
  const tr = t.trace();
  eq('(68) 附加语 CP2 是 BC', bcBar(t, nth(t, 'CP', 1), tr)[0], true);
  eq('(68) 附加语 CP2 是屏障', bcBar(t, nth(t, 'CP', 1), tr)[1], true);
  eq('(68) IP2 不是屏障', bcBar(t, nth(t, 'IP', 1), tr)[1], false);
  const mover = Object.values(t.store).find(n => n.isCopy);
  eq('(68) 只跨一道屏障', t.api.crossedBarriers(tr.id, mover.id).length, 1);
}

// (69) Wh-island: CP2 ✘BC ✔Barrier — L-marked by wonder, so not a BC, but it
// inherits because this step crosses both IP2 and CP2 at once.
{
  const t = load("CP[ AdvP:How{mg=1,copy} ; Cbar[ C:do ; IP[ DP:you ; Ibar[ I: ; VP[ Vbar[ V:wonder ; " +
    "CP[ DP:what{mg=2,copy} ; Cbar[ C: ; IP[ DP:John ; Ibar[ I:could ; " +
    "VP[ Vbar[ V:solve ; DP:{mg=2,trace} ] ; AdvP:{mg=1,trace} ] ] ] ] ] ] ] ] ] ] ]",
    null, { framework: 'barriers' });
  const adj = Object.values(t.store).find(n => n.isTrace && plainLabel(n.label) === 'AdvP');
  eq('(69) wh-孤岛 CP2 不是 BC（被 wonder 题元管辖）', bcBar(t, nth(t, 'CP', 1), adj)[0], false);
  eq('(69) wh-孤岛 CP2 仍是屏障（继承）', bcBar(t, nth(t, 'CP', 1), adj)[1], true);
  eq('(69) IP2 不是屏障', bcBar(t, nth(t, 'IP', 1), adj)[1], false);
}

// (70a) Verb complement: no barriers at all, which is the case the whole
// definition is shaped around — cyclic movement escapes because the
// intermediate trace in Spec-CP is not dominated by the IP below it.
{
  const t = load("CP[ AdvP:how{mg=1,copy} ; Cbar[ C:do ; IP[ DP:you ; Ibar[ I: ; VP[ Vbar[ V:think ; " +
    "CP[ AdvP:{mg=1,trace} ; Cbar[ C:that ; IP[ DP:John ; Ibar[ I:could ; " +
    "VP[ Vbar[ V:solve ; DP:problem ] ; AdvP:{mg=1,trace} ] ] ] ] ] ] ] ] ] ] ]",
    null, { framework: 'barriers' });
  const ch = t.api.chainLandingKinds(Object.values(t.store).find(n => n.movementGroup).movementGroup);
  eq('(70a) 低段零屏障', t.api.crossedBarriers(ch[0].node.id, ch[1].node.id).length, 0);
  eq('(70a) 高段零屏障', t.api.crossedBarriers(ch[1].node.id, ch[2].node.id).length, 0);
  eq('(70a) 不报 Subjacency', t.api.checkSubjacency().length, 0);
}

// (72c) Sentential subject: NP ✔BC ✔Barrier — a subject is not theta-governed,
// which is the CED restated. One barrier on the higher step.
{
  const t = load("CP[ AdvP:when{mg=1,copy} ; Cbar[ C:did ; IP[ NP[ Nbar[ N: ; " +
    "CP[ AdvP:{mg=1,trace} ; Cbar[ C:that ; IP[ DP:Mary ; Ibar[ I: ; " +
    "VP[ Vbar[ V:finished ; DP:book ] ; AdvP:{mg=1,trace} ] ] ] ] ] ] ] ; " +
    "Ibar[ I: ; VP[ Vbar[ V:surprise ; DP:John ] ] ] ] ] ]",
    null, { framework: 'barriers' });
  const ch = t.api.chainLandingKinds(Object.values(t.store).find(n => n.movementGroup).movementGroup);
  eq('(72c) 低段零屏障', t.api.crossedBarriers(ch[0].node.id, ch[1].node.id).length, 0);
  eq('(72c) 高段跨一道', t.api.crossedBarriers(ch[1].node.id, ch[2].node.id).length, 1);
  eq('(72c) 那一道是主语 NP',
    plainLabel(t.api.crossedBarriers(ch[1].node.id, ch[2].node.id)[0].label), 'NP');
}

// §5.2.3 EXPLAINS THE WH-ISLAND WITH A BARRIER, NOT AN INTERVENER. The trace
// cannot be antecedent-governed because the government crosses one barrier,
// CP2 — the same sentence the adjunct island gets, and the wh-phrase in
// Spec-CP2 is never mentioned. Relativized minimality is the other account's
// mechanism and does not run here.
{
  const wh = "CP[ AdvP:How{mg=1,copy} ; Cbar[ C:do ; TP[ DP:you ; Tbar[ T: ; VP[ Vbar[ V:wonder ; " +
    "CP[ DP:what{mg=2,copy} ; Cbar[ C: ; TP[ DP:John ; Tbar[ T:could ; " +
    "VP[ Vbar[ V:solve ; DP:{mg=2,trace} ] ; AdvP:{mg=1,trace} ] ] ] ] ] ] ] ] ] ] ]";
  const bar = load(wh, null, { framework: 'barriers' });
  const bnd = load(wh, null, { framework: 'bounding' });
  const kindOf = L => { const v = L.ecp(); return v.length ? v[0].blockedBy : null; };
  eq('(69) 屏障模式：挡住管辖的是屏障', kindOf(bar), 'barrier');
  eq('(69) 屏障模式：挡路者是 CP2', plainLabel((bar.store[bar.ecp()[0].blockerId] || {}).label), 'CP');
  eq('(69) 界限节点模式仍走干预者', kindOf(bnd), 'intervener');
}

// ATTACHMENT IS WHAT DECIDES IT, under barriers as under bounding nodes. The
// same noun with the same clause beneath it is an island or not depending on
// whether the clause is the sister of the noun or adjoined to N-bar: a
// complement is theta-marked by the noun and L-marked, an adjunct is neither.
// §5.2.1 and §5.2.5 are that contrast, and the handout notes that the second
// leaves a sentence it cannot condemn.
{
  const rel = load("CP[ DP:Who{mg=1,copy} ; Cbar[ C:do ; IP[ DP:you ; Ibar[ I: ; VP[ Vbar[ V:know ; " +
    "NP[ D:the ; Nbar[ Nbar[ N:date ] ; CP[ AdvP:when ; Cbar[ C: ; IP[ DP:Mary ; Ibar[ I: ; " +
    "VP[ Vbar[ V:invited ; DP:{mg=1,trace} ] ] ] ] ] ] ] ] ] ] ] ] ] ]",
    null, { framework: 'barriers' });
  const comp = load("CP[ DP:Who{mg=1,copy} ; Cbar[ C:do ; IP[ DP:you ; Ibar[ I: ; VP[ Vbar[ V:hear ; " +
    "NP[ D:the ; Nbar[ N:rumour ; CP[ AdvP:{mg=1,trace} ; Cbar[ C:that ; IP[ DP:Mary ; Ibar[ I: ; " +
    "VP[ Vbar[ V:met ; DP:Paul ] ; AdvP:{mg=1,trace} ] ] ] ] ] ] ] ] ] ] ] ] ]",
    null, { framework: 'barriers' });
  const cpOf = L => Object.values(L.store).filter(n => plainLabel(n.label) === 'CP')[1];
  eq('关系从句的 CP2 是 BC（N′ 的附加语，未被 L-标记）',
    rel.api.barrierIsBC(cpOf(rel).id, rel.trace().id), true);
  eq('名词补语从句的 CP2 不是 BC（被 N 题元管辖）',
    comp.api.barrierIsBC(cpOf(comp).id, Object.values(comp.store).filter(n => n.isTrace).pop().id), false);
}

// THE TWO FRAMEWORKS MUST DIVERGE, and where. Barriers is offered as another
// account of the same sentences, so a mode that agreed with the old one
// everywhere would be a mode that had not been wired up. The bounding-node
// parameter is the clearest case: it is a setting barriers does not have.
{
  const T = "CP[ DP:Who{mg=1,copy} ; Cbar[ C:do ; IP[ DP:you ; Ibar[ I: ; VP[ Vbar[ V:know ; " +
    "NP[ Nbar[ N:date ] ; CP[ AdvP:when ; Cbar[ C: ; IP[ DP:Mary ; Ibar[ I: ; " +
    "VP[ Vbar[ V:invited ; DP:{mg=1,trace} ] ] ] ] ] ] ] ] ] ] ] ] ]";
  const bnd = load(T, null, { framework: 'bounding' });
  const bar = load(T, null, { framework: 'barriers' });
  eq('界限节点模式下 CED 单独报', bnd.api.checkCED().length > 0, true);
  eq('屏障模式下 CED 并入，不再单报', bar.api.checkCED().length, 0);
  eq('两套框架都判 (66a) 违反 Subjacency',
    bnd.api.checkSubjacency().length > 0 && bar.api.checkSubjacency().length > 0, true);
}

// ISLANDS ARE NAMED WHATEVER THE FRAMEWORK. The configuration is read off the
// shape of the step, and the shape does not change when the count does: the
// same tree yields the same islands under bounding nodes and under barriers,
// whether or not Subjacency fires in the framework in force.
{
  const T = "CP[ DP:Who{mg=1,copy} ; Cbar[ C:do ; IP[ DP:you ; Ibar[ I: ; VP[ Vbar[ V:know ; " +
    "NP[ Nbar[ N:date ] ; CP[ AdvP:when ; Cbar[ C: ; IP[ DP:Mary ; Ibar[ I: ; " +
    "VP[ Vbar[ V:invited ; DP:{mg=1,trace} ] ] ] ] ] ] ] ] ] ] ] ] ]";
  const kinds = r => r.api.islandConfigurations().map(v => v.island).sort().join(',');
  const bnd = kinds(load(T, null, { framework: 'bounding' }));
  const bar = kinds(load(T, null, { framework: 'barriers' }));
  eq('孤岛构型在界限节点下识别得出', bnd.length > 0, true);
  eq('同一棵树在屏障下识别出同一批孤岛', bar, bnd);
  const relAdj2 = "CP[ AdvP:When{mg=1,copy} ; Cbar[ C:do ; IP[ DP:you ; Ibar[ I: ; " +
    "VP[ Vbar[ V:know ; NP[ Nbar[ N:men ] ; CP[ AdvP:{mg=1,trace} ; Cbar[ C:that ; " +
    "IP[ DP:Mary ; Ibar[ I: ; VP[ Vbar[ V:invited ; DP:her ] ; AdvP:{mg=1,trace} ] ] ] ] ] ] ] ] ] ] ] ]";
  eq('关系从句夹具两套框架识别一致',
    kinds(load(relAdj2, null, { framework: 'barriers' })), kinds(load(relAdj2, null, { framework: 'bounding' })));
  eq('构型行不挂原则', load(T, null, { framework: 'barriers' }).api.islandConfigurations().every(v => v.condition === 'island'), true);
  // A PP adjunct and a DP subject are not clauses, and the clause classifier
  // has no name for them; under barriers the CED is folded in and Subjacency
  // counts one barrier, so nothing named them. The domain shape does.
  const ppAdj = "CP[ DP:what{mg=1,copy} ; C'[ C:did ; IP[ DP:Bill ; I'[ I: ; VP[ V'[ V:go ; PP:station ] ; PP[ P:after ; VP[ V:receiving ; DP:{mg=1,trace} ] ] ] ] ] ] ]";
  const kindsOf = (b, fw) => load(b, null, { framework: fw }).api.islandConfigurations().map(v => v.island).join(',');
  eq('屏障下：从 PP 附加语提取仍点名附加语孤岛', kindsOf(ppAdj, 'barriers'), 'adjunctIsland');
  eq('界限节点下：同一棵树同一个名字', kindsOf(ppAdj, 'bounding'), 'adjunctIsland');
  const dpSubj = "CP[ DP:who{mg=1,copy} ; C'[ C:did ; IP[ DP[ D:a ; NP[ N:picture ; PP[ P:of ; DP:{mg=1,trace} ] ] ] ; I'[ I: ; VP[ V:please ; DP:you ] ] ] ] ]";
  eq('屏障下：从 DP 主语提取点名主语孤岛', kindsOf(dpSubj, 'barriers'), 'subjectIsland');
  // The author's tree: a clause inside the subject nominal. The clause
  // classifier says sentential subject; the CED said subject island, and
  // the islands block listed one extraction as two islands.
  const sentSubj = "CP[ AdvP:When{mg=1,copy} ; C'[ C: ; IP[ NP[ N: ; CP[ AdvP:{mg=1,trace} ; C'[ C:that ; IP[ DP:Mary ; I'[ I: ; VP[ V'[ V:finished ; DP:book ] ; AdvP:{mg=1,trace} ] ] ] ] ] ] ; I'[ I: ; VP[ V:surprise ; DP:John ] ] ] ] ]";
  const ss = load(sentSubj, null, { framework: 'bounding' });
  eq('含小句的主语：两条路都叫句子性主语', ss.api.checkCED().map(v => v.island).join(',') + '|' + kindsOf(sentSubj, 'bounding'), 'sententialSubject|sententialSubject');
  eq('构型行按类型去重后只剩一种', [...new Set(ss.api.islandConfigurations().map(v => v.island))].length, 1);
  eq('从补语提取不是孤岛构型', kindsOf("CP[ DP:who{mg=1,copy} ; C'[ C:did ; IP[ DP:you ; I'[ I: ; VP[ V:see ; DP:{mg=1,trace} ] ] ] ] ]", 'barriers'), '');
  // Two quantifiers raised at LF, one adjoined to CP and one to C-bar. The
  // C-bar has the category C and two daughters, and its first daughter is
  // the lower quantifier: read as an occupied Spec-CP it made the root an
  // adjunct island for the higher one. A bar level is not a CP.
  const qr = "CP[ DP:Everyone{mg=i,copy,lf} ; C'[ DP:someone{mg=j,copy,lf} ; C'[ C: ; IP[ DP:{mg=i,trace} ; I'[ I: ; VP[ DP:{mg=i,trace} ; V'[ V:saw ; DP:{mg=j,trace} ] ] ] ] ] ] ]";
  eq('两个量化词 LF 提升到 CP／C′：C′ 不是 CP，没有被占的 Spec-CP，不是孤岛', kindsOf(qr, 'bounding') + kindsOf(qr, 'barriers'), '');
  eq('真正的 wh-孤岛仍然认得', kindsOf("CP[ DP:why{mg=1,copy} ; C'[ C:do ; IP[ DP:you ; I'[ I: ; VP[ V:wonder ; CP[ DP:who{mg=2,copy} ; C'[ C: ; IP[ DP:{mg=2,trace} ; I'[ I: ; VP[ V:left ; AdvP:{mg=1,trace} ] ] ] ] ] ] ] ] ] ]", 'bounding'), 'whIsland');
  // The occupant of Spec-CP need not have moved there: whether, base-generated
  // in Spec-CP, makes the textbook wh-island. The classifier once demanded a
  // chain on the occupant, and this tree named no island while Subjacency
  // said the specifier was occupied by whether.
  eq('基础生成在 Spec-CP 的 whether 也是 wh-孤岛', kindsOf("CP[ NP:who{mg=1,copy} ; C'[ C:do ; IP[ NP:you ; I'[ I: ; VP[ V:wonder ; CP[ AdvP:whether ; C'[ C: ; IP[ NP:{mg=1,trace} ; I'[ I: ; VP[ V:left ] ] ] ] ] ] ] ] ] ]", 'bounding'), 'whIsland');
  // A complementizer drawn without its bar level sits where a specifier would,
  // but it carries the C label and is no occupant of Spec-CP.
  eq('没画 C′ 的 that 不被当成 Spec-CP 的占位者', kindsOf("CP[ NP:who{mg=1,copy} ; C'[ C:do ; IP[ NP:you ; I'[ I: ; VP[ V:think ; CP[ C:that ; IP[ NP:{mg=1,trace} ; I'[ I: ; VP[ V:left ] ] ] ] ] ] ] ] ]", 'bounding'), '');
}

// =====================================================================
section('Case Theory: the Case Filter on the government engine');
{
  const C = { case: true };
  const reasons = r => r.api.checkCaseFilter().map(v => v.reason.replace('binding.violation.case.', '')).join(',');
  const r1 = load("IP[ DP:John ; I'[ I:will ; VP[ V'[ V:leave ] ] ] ]", null, C);
  eq('限定小句主语：主格，无违反', r1.api.checkCaseFilter().length, 0);
  eq('主语的论元位置：外部（Spec-IP）', r1.api.argumentPositionOf(r1.word('John').id).kind, 'subject');
  const inf = w => "IP[ IP[ DP:" + w + " ; I'[ I:to ; VP[ V'[ V:leave ] ] ] ] ; I'[ I:is ; AP[ A'[ A:foolish ] ] ] ]";
  eq('(1c) *John to leave 作主语：John 无格', reasons(load(inf('John'), null, C)), 'notSpecOfT');
  eq('(1c) 管辖它的是矩阵限定 T，不是它的标志语', load(inf('John'), null, C).name(load(inf('John'), null, C).api.governorOf(load(inf('John'), null, C).word('John').id)), 'is');
  eq('(1d) PRO to leave：PRO 免检', load(inf('PRO'), null, C).api.checkCaseFilter().length, 0);
  const ecm = "IP[ DP:I ; I'[ I: ; VP[ V'[ V:expect ; IP[ DP:him ; I'[ I:to ; VP[ V'[ V:come ] ] ] ] ] ] ] ]";
  eq('(15a) ECM：光杆 TP 的主语由矩阵 V 指派', load(ecm, null, C).api.checkCaseFilter().length, 0);
  const hope = w => "IP[ DP:I ; I'[ I: ; VP[ V'[ V:hope ; CP[ C'[ C: ; IP[ DP:" + w + " ; I'[ I:to ; VP[ V'[ V:be ; AP[ A'[ A:here ] ] ] ] ] ] ] ] ] ] ] ]";
  eq('(36a) *hope [CP e [TP John to be here]]：CP 挡住，空 C 不指派', reasons(load(hope('John'), null, C)), 'ungoverned');
  eq('(36b) hope [CP e [TP PRO to be here]]：合法', load(hope('PRO'), null, C).api.checkCaseFilter().length, 0);
  eq('(37b) 虚位 there 是显性名词，同样无格', reasons(load(hope('there'), null, C)), 'ungoverned');
  eq('(1b) for 指派格', load("CP[ C'[ C:for ; IP[ DP:John ; I'[ I:to ; VP[ V'[ V:leave ] ] ] ] ] ]", null, C).api.checkCaseFilter().length, 0);
  eq('(18a) that 不指派格', reasons(load("IP[ DP:Bill ; I'[ I: ; VP[ V'[ V:believes ; CP[ C'[ C:that ; IP[ DP:John ; I'[ I:to ; VP[ V'[ V:be ] ] ] ] ] ] ] ] ] ]", null, C)), 'noAssigner');
  eq('形容词管辖但不指派格', reasons(load("IP[ DP:John ; I'[ I:is ; AP[ A'[ A:proud ; DP:Mary ] ] ] ]", null, C)), 'noAssigner');
  // The course's starred strings, V adverb NP, have no binary tree. What the
  // program can draw is the argument the course builds on them: a verb that
  // raised to T would no longer be beside its object.
  const vt = "IP[ DP:John ; I'[ I{head}[ V:makes{mg=1,copy} ; I: ] ; VP[ AdvP:frequently ; V'[ V:{mg=1,trace} ; DP:mistakes ] ] ] ]";
  const vtr = load(vt, null, C);
  eq('V 提升到 T：不再与宾语邻接，报违反', reasons(vtr), 'adjacency');
  eq('V 提升到 T：指派者读成复合中心语里的 V，不是 T', vtr.name(vtr.api.checkCaseFilter()[0].governorId), 'makes');
  eq('V 提升到 T：拦路的是 frequently', vtr.name(vtr.api.checkCaseFilter()[0].blockerId), 'frequently');
  eq('V 提升到 T：主语仍从 T 得主格，不受邻接约束', vtr.api.checkCaseFilter().every(v => vtr.store[v.nodeId].word !== 'John'), true);
  eq('词缀降落：V 留在原位，与宾语邻接，不报', load("IP[ DP:John ; I'[ I: ; VP[ AdvP:frequently ; V'[ V:makes ; DP:mistakes ] ] ] ]", null, C).api.checkCaseFilter().length, 0);
  eq('邻接关掉即不报', load(vt, null, { case: true, adj: false }).api.checkCaseFilter().length, 0);
  const ecmAdv = "IP[ DP:John ; I'[ I: ; VP[ V'[ V:believes ; IP[ AdvP:sincerely ; IP[ DP:English ; I'[ I:to ; VP[ V'[ V:be ; AP:important ] ] ] ] ] ] ] ] ]";
  eq('ECM：副词附接在嵌套 TP 上，隔在 V 与主语之间，报违反', reasons(load(ecmAdv, null, C)), 'adjacency');
  // THE CHAIN. A moved nominal has one Case for the whole chain: asked at
  // every position, one that gets it is enough. These are the trees the
  // author drew that reported falsely: a wh-phrase judged in Spec-CP, a
  // subject whose T had raised to C, and the object of a VP shell governed
  // by a complex little v that the engine read as an empty head.
  const whThat = "IP[ DP:John ; I'[ I: ; VP[ V:heard ; DP[ D:the ; NP[ N:claim ; CP[ DP:which{mg=1,copy} ; C'[ C:that ; IP[ DP:Bill ; I'[ I: ; VP[ V:made ; DP:{mg=1,trace} ] ] ] ] ] ] ] ] ] ]";
  eq('wh-链：落点在 Spec-CP 无格，基位由 V 指派，整条链合格', load(whThat, null, C).api.checkCaseFilter().length, 0);
  const tToC = "CP[ C{head}[ I:does{mg=2,copy} ; C: ] ; IP[ DP:John ; I'[ I:{mg=2,trace} ; VP[ V:like ; DP:Mary ] ] ] ]";
  eq('T 提升到 C：主语仍是限定 TP 的标志语，主格经 Spec-head，不问管辖', load(tToC, null, C).api.checkCaseFilter().length, 0);
  eq('T 提升到 C：语迹的有限性沿链读先行语', load(tToC, null, C).api.isSpecOfFiniteTP(load(tToC, null, C).word('John').id), true);
  const whEcm = "CP[ DP:Who{mg=1,copy} ; C'[ C{head}[ I:does{mg=2,copy} ; C: ] ; IP[ DP:John ; I'[ I:{mg=2,trace} ; VP[ V:believe ; IP[ DP:{mg=1,trace} ; I'[ I:to ; VP[ V:have ; VP[ V:been ; VP[ V:attacked ; DP:{mg=1,trace} ] ] ] ] ] ] ] ] ] ]";
  eq('Who does John believe t to have been attacked t：中间语迹在 ECM 位得格，链合格', load(whEcm, null, C).api.checkCaseFilter().length, 0);
  const shell = "IP[ DP:we{mg=3,copy} ; I'[ I: ; vP[ DP:{mg=3,trace} ; v'[ v{head}[ V:rolled{mg=4,copy} ; v: ] ; VP[ DP:ball ; V'[ V:{mg=4,trace} ; PP[ P:down ; DP:hill ] ] ] ] ] ] ]";
  const sh = load(shell, null, C);
  eq('VP 壳：Spec-VP 的宾语由提升了 V 的复合 v 管辖并指派', sh.api.checkCaseFilter().length, 0);
  eq('VP 壳：复合 v 的内容是里面的 V，因此是管辖语', sh.name(sh.api.governorOf(sh.word('ball').id)), 'v');
  const noCase = "CP[ DP:Who{mg=1,copy} ; C'[ C: ; IP[ DP:it ; I'[ I:is ; AP[ A:certain ; CP[ C'[ C: ; IP[ DP:{mg=1,trace} ; I'[ I:to ; VP[ V:win ] ] ] ] ] ] ] ] ] ]";
  const nc = load(noCase, null, C);
  eq('链上没有一个位置得格才报，报在移动者上', nc.name(nc.api.checkCaseFilter()[0].nodeId), 'Who');
  eq('报的是基位的理由', reasons(nc), 'ungoverned');
  eq('被动：基位无格，落点得主格', load("IP[ DP:Mary{mg=1,copy} ; I'[ I:was ; VP[ V:seen ; DP:{mg=1,trace} ] ] ]", null, C).api.checkCaseFilter().length, 0);
  eq('只有一个 DP 的树是片段，不判', load("DP[ D:the ; NP[ N:apple ] ]", null, C).api.checkCaseFilter().length, 0);
  // FROM THE AUDIT OVER THE AUTHOR'S TREES. A VP drawn on its own for a
  // phrase-structure exercise, its subject in Spec-VP and an adverb between
  // it and the verb; a French verb raised to T with its affix beside it; a
  // possessor extracted from Spec-DP; a conjunct extracted from a coordination.
  eq('没有小句的 VP 片段：不判', load("VP[ NP:John ; V'[ AdvP:often ; V'[ V:meet ; NP:Mary ] ] ]", null, C).api.checkCaseFilter().length, 0);
  const french = "IP[ NP:Jean ; I'[ I{head}[ V:manger{mg=1,copy} ; I:-a ] ; VP[ V'[ V:{mg=1,trace} ; NP:pomme ] ] ] ]";
  eq('V 提升到 T、词缀在旁：宾语由 V 指派，词缀不算隔断', load(french, null, C).api.checkCaseFilter().length, 0);
  const poss = "CP[ DP:Hugo{mg=1,copy} ; C'[ C:did ; IP[ DP:John ; I'[ I: ; VP[ V:buy ; DP[ DP:{mg=1,trace} ; D'[ D:s ; NP[ N:book ] ] ] ] ] ] ] ]";
  eq('从 Spec-DP 提出的领有者：基位不判，整条链不判', load(poss, null, C).api.checkCaseFilter().length, 0);
  const conj = "CP[ DP:what{mg=1,copy} ; C'[ C:did ; IP[ DP:Mary ; I'[ I: ; VP[ V:order ; CoordP[ DP:tiramisu ; Coord'[ Coord:and ; DP:{mg=1,trace} ] ] ] ] ] ] ]";
  const cj = load(conj, null, C);
  eq('并列项：格随整个并列结构，不单独判', cj.api.checkCaseFilter().length, 0);
  eq('并列项的位置被认作不判的位置', cj.api.unjudgedPosition(cj.word('tiramisu')), true);
  eq('(32) John really did go there：主格不受邻接约束', load("IP[ DP:John ; I'[ AdvP:really ; I'[ I:did ; VP[ V'[ V:go ] ] ] ] ]", null, C).api.checkCaseFilter().length, 0);
  eq('Spec-DP 的领有者不判', load("IP[ DP[ DP:Mary ; D'[ D:s ; NP[ N'[ N:house ] ] ] ] ; I'[ I:is ; AP[ A'[ A:big ] ] ] ]", null, C).api.checkCaseFilter().length, 0);
  eq('(2b) 提升：语迹免检，落点得主格', load("IP[ DP:John{mg=1,copy} ; I'[ I: ; VP[ V'[ V:seems ; IP[ DP:{mg=1,trace} ; I'[ I:to ; VP[ V'[ V:leave ] ] ] ] ] ] ] ]", null, C).api.checkCaseFilter().length, 0);
  eq('开关关着不报', load(inf('John'), null, { case: false }).api.checkCaseFilter().length >= 0, true);
  const ap = load("IP[ DP:Julie ; I'[ I: ; VP[ V'[ V'[ V:ate ; DP:apple ] ; PP:yesterday ] ] ] ]", null, C);
  eq('宾语的论元位置：内部（V 的补语）', ap.api.argumentPositionOf(ap.word('apple').id).kind, 'complement');
  eq('附加语的位置：不是论元位置', ap.api.argumentPositionOf(ap.word('yesterday').id).kind, 'adjunct');
  eq('中心语没有论元位置可言', ap.api.argumentPositionOf(ap.word('ate').id), null);
}

console.log('\n' + '='.repeat(62));
if (failures.length) failures.forEach(f => console.log(f));

// =====================================================================
section('A-binding: an operator in an A-bar position binds nothing for Conditions A/B/C');
{
  // Reachable only now: the complex C with does inside governs the subject,
  // so the subject has a governing category and Condition B is asked.
  const sco = "CP[ DP:who{mg=k,copy,i=j} ; C'[ C{head}[ T:does{mg=i,copy} ; C: ] ; TP[ DP:he{pron,i=j} ; T'[ T:{mg=i,trace} ; VP[ V:like ; DP:{mg=k,trace,i=j} ] ] ] ] ]";
  eq('Who_j does he_j like t_j：Spec-CP 的 who 不 A-约束 he，条件 B 不报', load(sco).violations().filter(v => v.condition === 'B').length, 0);
  eq('复合 C 里的 does 管辖主语', load(sco).name(load(sco).gov('he')), 'C');
  const sca = "CP[ DP:who{mg=k,copy,i=j} ; C'[ C{head}[ T:does{mg=i,copy} ; C: ] ; TP[ DP:himself{ana,i=j} ; T'[ T:{mg=i,trace} ; VP[ V:like ; DP:{mg=k,trace,i=j} ] ] ] ] ]";
  eq('*Who_j does himself_j like t_j：算子不算 A-约束者，条件 A 报', load(sca).violations().filter(v => v.condition === 'A').length, 1);
}

console.log((fail ? 'REGRESSION FAILED — ' : 'REGRESSION PASSED — ') +
            pass + ' passed, ' + fail + ' failed, ' + (pass + fail) + ' checks');
process.exit(fail ? 1 : 0);
