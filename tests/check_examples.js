// Loads each generated file the way the app loads a saved document, then runs
// the real checker over it. Generating a file is not evidence that it opens.
const fs = require('fs');
const path = require('path');
const target = process.argv[2] || path.join(__dirname, '..', 'index.html');
const SRC = require('./srcprep.js').loadSource(target);
// The theory settings, read from the program rather than restated here.
const DEFAULTS = require('./srcprep.js').lexiconDefaults(SRC);
const LINES = SRC.split('\n');
function grab(n) {
  const s = LINES.findIndex(l => new RegExp('^  function ' + n + '\\s*\\(').test(l));
  for (let i = s + 1; i < LINES.length; i++) if (LINES[i] === '  }') return LINES.slice(s, i + 1).join('\n');
}
const NAMES = ['isAncestor','getRoot','plainLabelOf','stripZeroMarks','categoryLetterOf','sameCategory','plainWordOf',
'maxProjectionOf','mcommandProbeEligible','mCommands','isSyntacticHead','isContentfulGovernor','cpBlocksGovernment','lowestCommonNode',
'governorOf','governorDisplayName','bareSymbolOf','isProNode','isSpecifierSubject','specifierSubjectOf',
'domainContainsSubject','isGCDomainCandidate','closestSubjectInDomain','governingCategoryId','domainRootFallbackAllowed','isClauseNode',
'simpleBindingDomainId','bindingDomainId','cCommands','findCoindexedCCommander','findChainAntecedent',
'landingKindOf','depthOf','barrierLMarked','barrierIsBC','barrierExemptLabel','barrierIsBarrierFor','crossedBarriers','bindingIndexOf', 'chainOrderCompare', 'chainLandingKinds','isNullOperatorNode','hasOvertContent','headHoldsMovedElement',
'isComplementiserWord','movementKindOf', 'isNominalChain', 'checkBeckEffects', 'isCovertHop', 'conjunctsOf', 'acrossTheBoard', 'chainLinkTargets', 'reconstructionSitesFor', 'withReconstruction', 'conditionAHoldsUnderReconstruction','effectiveLabelOf','isBoundingNode','isLexicalCategoryLetter','crossedBoundingNodes','collapseExtendedProjections','pathNodesBetween','clauseAttachment','islandKindOf',
'freeIntermediateSpec','blockingSpecId','isLeftBranchNode','leftBranchContaining','isCoordinationNode','conjunctContaining','frozenHostOf','checkOtherIslands','interventionTypeOf','isPotentialAntecedentFor','rodeOnChain','typedInterveners','commandingPositionOf','antecedentGoverns','isComplementOfHead','properGovernmentOf','extractionDomainsOn','specifierHoldsClause','cedIslandKindOf','domainIslandKindOf','checkCED','isHeadTrace','checkECP','checkSubjacency','checkBindingConditions','checkImproperMovement',
'checkDoublyFilledComp','checkNullOperators','barLevelOfLabel','propagateLabelAcrossChain','gcEligible'];
const BODY = NAMES.map(grab).join('\n');

function load(file, bounding) {
  const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
  // Both spellings: the fixtures predate the rename and are not regenerated
  // for it, which is the same situation every tree on the reader's disk is in.
  if (['syntax-builder', 'merge-syntax-tree'].indexOf(doc.app) < 0 || doc.version !== 1) {
    throw new Error('存档头不对: ' + file + ' (' + doc.app + ')');
  }
  const store = {};
  Object.keys(doc.data.nodes).forEach(k => { store[k] = doc.data.nodes[k]; });
  const api = new Function('nodes','specialLexicon','LEXICAL_CATEGORIES','bindingDomainMode',
    'bindingCheckEnabled','proTheoremCheckEnabled','improperCheckEnabled','dfcCheckEnabled',
    'opCheckEnabled','subjacencyCheckEnabled','reconstructionEnabled','localityFramework',
    BODY + '\nreturn {checkSubjacency, checkOtherIslands, checkECP, checkCED, checkBindingConditions, checkImproperMovement,' +
    ' checkDoublyFilledComp, checkNullOperators};')(
    store,
    Object.assign({}, DEFAULTS, bounding ? { boundingNodes: bounding } : {}),
    ['V','N','A','Adj','P','Adv','D','T','C'], 'gc', true, true, true, true, true, true, true, 'bounding');
  return { api, store, doc };
}

// what the handout says each should be
const EXPECT = [
  ['subjacency_wh_island',             1, 'Blocked'],
  ['subjacency_complement_of_noun',    1, 'NoLanding'],
  ['subjacency_relative_clause',       1, 'Blocked'],
  ['subjacency_relative_clause_trace', 1, 'NoLanding'],
  ['subjacency_relative_clause_op',    1, 'Blocked'],
  ['subjacency_adjunct_after',         1, 'Blocked'],
  ['subjacency_adjunct_when',          1, 'Blocked'],
  ['subjacency_sentential_subject',    1, 'NoLanding'],
  ['subjacency_successive_cyclic_ok',  0, null],
  ['subjacency_no_intermediate_trace', 1, 'Free'],
  ['subjacency_dp_shell',              1, 'NoLanding']
];

let ok = 0, bad = 0;
EXPECT.forEach(([base, n, kind]) => {
  const f = path.join(__dirname, '..', 'examples', base + '.json');
  let r;
  try { r = load(f); } catch (e) { console.log('  打不开  ' + base + '  ' + e.message); bad++; return; }
  const v = r.api.checkSubjacency();
  const other = r.api.checkBindingConditions().length + r.api.checkImproperMovement().length +
                r.api.checkDoublyFilledComp().length + r.api.checkNullOperators().length;
  const got = v.length;
  const gotKind = got ? v[0].reason.replace('movement.violation.subjacency','') : null;
  // Which nodes would be painted. The colour itself cannot be checked without
  // a browser; the SET can, and a wrong set is the failure that would matter.
  const painted = [];
  v.forEach(x => (x.crossedIds || []).forEach(id => {
    if (painted.indexOf(id) < 0) painted.push(id);
  }));
  const paintedLabels = painted.map(id => r.store[String(id)].label).join(',');
  const sameAsReported = got === 0 ||
    paintedLabels.split(',').sort().join() === v[0].crossedLabels.split(', ').sort().join();
  const pass = got === n && gotKind === kind && sameAsReported;
  console.log((pass ? '  正确  ' : '  不符  ') + base.padEnd(36) +
    ' Subjacency ' + got + (got ? ' 跨' + v[0].crossedCount + '[' + v[0].crossedLabels + '] ' + gotKind : '') +
    '   染色 ' + (painted.length ? paintedLabels : '无') +
    '   其他检查 ' + other);
  pass ? ok++ : bad++;
});

// The Italian relative, which is what the parameter is argued from: the same
// tree is a violation under the English list and none under the Italian one.
// Note that the handout's own subscripts cannot be transcribed literally here.
// It writes j on the antecedent, on the relative pronoun and on the trace, but
// the antecedent did not move; a subscript that reaches a trace is read as a
// chain, so copying all three would build a three-member chain topped by an
// A-position and the step would not be examined at all.
{
  const f = path.join(__dirname, '..', 'examples', 'subjacency_italian_parameter.json');
  const en = load(f).api.checkSubjacency();
  const it = load(f, ['NP', 'DP', 'CP']).api.checkSubjacency();
  const pass = en.length === 1 && en[0].crossedCount === 2 &&
               en[0].crossedLabels === 'TP, TP' && it.length === 0;
  console.log((pass ? '  正确  ' : '  不符  ') + '意大利语关系从句：英语名单违反、意大利语名单不违反'.padEnd(30) +
    '  英语 ' + en.length + (en.length ? ' 跨' + en[0].crossedCount + '[' + en[0].crossedLabels + ']' : '') +
    '   意大利语 ' + it.length);
  pass ? ok++ : bad++;
}

// WHICH ISLAND. Only what a drawing settles: the pair that a tree cannot tell
// apart — a relative clause and a complement clause of a noun, when the
// specifier holds nothing but this chain's own trace — is expected to come back
// as the generic complex NP, which is true of both. A test that demanded the
// finer answer there would be demanding a guess.
// The two kinds of complex NP are told apart by ATTACHMENT: a complement
// clause is the sister of N-zero, a relative clause adjoins to N-bar. That is
// the structural face of the difference a reader is taught to hear — a relative
// clause has a gap bound by the head noun, so it modifies rather than completes.
// The handout's (4b) first analysis is the case that settles the method: its
// Spec-CP holds nothing but the chain's own trace, so the earlier test could say
// only `complex NP`, while the attachment names it outright.
[['subjacency_wh_island',             'whIsland'],
 ['subjacency_complement_of_noun',    'complexNPComplement'],
 ['subjacency_relative_clause',       'complexNPRelative'],
 ['subjacency_relative_clause_trace', 'complexNPRelative'],
 ['subjacency_relative_clause_op',    'complexNPRelative'],
 ['subjacency_adjunct_after',         'adjunctIsland'],
 ['subjacency_adjunct_when',          'adjunctIsland'],
 ['subjacency_sentential_subject',    'sententialSubject'],
 ['subjacency_no_intermediate_trace', null],
 ['subjacency_dp_shell',              null],
 ['subjacency_italian_np_bounding',   'complexNPComplement'],
 // Drawn on the canvas rather than imported: the subordinator carries a word
 // and no label, and the clause hangs off VP. The kind still follows, because
 // it is read from the attachment and not from how the word was labelled.
 ['subjacency_adjunct_unlabelled',    'adjunctIsland']].forEach(function (row) {
  const f = path.join(__dirname, '..', 'examples', row[0] + '.json');
  const vs = load(f).api.checkSubjacency();
  const got = vs.length ? (vs[0].island || null) : null;
  const pass = got === row[1];
  console.log((pass ? '  正确  ' : '  不符  ') + ('孤岛类型 ' + row[0]).padEnd(44) +
    ' ' + String(got) + (pass ? '' : '   应为 ' + String(row[1])));
  pass ? ok++ : bad++;
});

// THE ROSS-STYLE CONSTRAINTS, reported under their own names rather than
// attributed to Subjacency or the CED. The last pair is the one that matters:
// the same extraction is fine until the containing phrase is topicalised, and
// then it is not — the constraint is about the phrase having MOVED, and nothing
// else in the two trees differs.
[['island_left_branch_possessive', 'leftBranch'],
 ['island_left_branch_adjective',  'leftBranch'],
 ['island_coordinate_first',       'coordinate'],
 ['island_coordinate_second',      'coordinate'],
 ['island_freezing_topicalised',   'freezing'],
 ['island_freezing_baseline',      null],
 // Drawn as the handout draws it: the trace under N-bar carries no label at
 // all. A bare label reads as a head, so the modifier's own trace was being
 // excluded as though it were the noun — the same shape of fault as the
 // unlabelled subordinator in v222b.
 ['island_left_branch_unlabelled',  'leftBranch']].forEach(function (row) {
  const f = path.join(__dirname, '..', 'examples', row[0] + '.json');
  const vs = load(f).api.checkOtherIslands();
  const got = vs.length ? vs[0].island : null;
  const pass = got === row[1];
  console.log((pass ? '  正确  ' : '  不符  ') + ('其他孤岛 ' + row[0]).padEnd(44) +
    ' ' + String(got) + (pass ? '' : '   应为 ' + String(row[1])));
  pass ? ok++ : bad++;
});

// THE ECP CONTRASTS, as trees a reader can open. The three-way split is the
// point: an object trace is theta-governed and never violates, a subject and an
// adjunct have only the antecedent route and die when the intermediate Spec-CP
// is taken. The last two are the Relativized Minimality payoff — `that` is a
// head and does not block an A-bar dependency.
[['ecp_object_extraction',    0, null],
 ['ecp_subject_extraction',   1, 'what'],
 ['ecp_adjunct_extraction',   1, 'who'],
 ['ecp_adjunct_across_that',  0, null],
 ['ecp_subject_across_that',  0, null]].forEach(function (row) {
  const f = path.join(__dirname, '..', 'examples', row[0] + '.json');
  const r = load(f);
  const v = r.api.checkECP();
  const blocker = v.length && v[0].blockerId !== null && r.store[String(v[0].blockerId)]
    ? (r.store[String(v[0].blockerId)].word || r.store[String(v[0].blockerId)].label) : null;
  const pass = v.length === row[1] && blocker === row[2];
  console.log((pass ? '  正确  ' : '  不符  ') + ('ECP ' + row[0]).padEnd(44) +
    ' 违规=' + v.length + (blocker ? ' 拦路者=' + blocker : '') +
    (pass ? '' : '   应为 ' + row[1] + (row[2] ? '/' + row[2] : '')));
  pass ? ok++ : bad++;
});

// THE CED, and the handout's own six-way list is the acceptance test. The
// subject of the condition is the DOMAIN — the container extracted out of — not
// the element taken from it, which is the ECP's business. Proper government of
// a domain is complement-hood, so the whole condition reduces to a question
// already answered: is the domain a complement, or a specifier or an adjunct?
// This is the weak/strong island split that Subjacency cannot draw, since
// Subjacency counts the same for all six.
[['subjacency_complement_of_noun',   0, '名词补语从句：N⁰ 的补语'],
 ['subjacency_wh_island',            0, 'wh-孤岛：动词的补语'],
 ['subjacency_successive_cyclic_ok', 0, '动词补语从句：非孤岛'],
 ['subjacency_sentential_subject',   1, '句子性主语：Spec-TP'],
 ['subjacency_adjunct_after',        1, '附加语从句：附加于 V′'],
 ['subjacency_relative_clause',      1, '关系从句：附加于 N′'],
 ['subjacency_relative_clause_op',   1, '关系从句（Op 分析）'],
 // The two island types held back from section 5, which the CED turns out to
 // cover without a line of their own: a nominal in Spec-TP and a PP adjoined to
 // V-bar are improperly governed domains for exactly the reason a sentential
 // subject and an adjunct clause are. The second is the more telling — it
 // crosses only one bounding node, so Subjacency says nothing and the CED is
 // the whole of the explanation.
 ['island_subject_nonclausal',       1, '主语孤岛（非小句）：Spec-TP 的 NP'],
 ['island_adjunct_nonclausal',       1, '附加语孤岛（非小句）：附加于 V′ 的 PP'],
 // (20a-c): the STRONG island row. All three extractions out of one relative
 // clause, and the point is that they come out alike — an object no better than
 // a subject or an adjunct. That is what the CED contributes and Subjacency
 // cannot: Subjacency counts the same for a weak island, where the object IS
 // better. Each of the three violates Subjacency and the CED and nothing else.
 ['island_relclause_object',         1, '(20a) 关系从句·提取宾语'],
 ['island_relclause_subject',        1, '(20b) 关系从句·提取主语'],
 ['island_relclause_adjunct',        1, '(20c) 关系从句·提取状语']].forEach(function (row) {
  const f = path.join(__dirname, '..', 'examples', row[0] + '.json');
  const v = load(f).api.checkCED();
  const pass = v.length === row[1];
  console.log((pass ? '  正确  ' : '  不符  ') + ('CED ' + row[2]).padEnd(44) +
    ' ' + v.length + (pass ? '' : '   应为 ' + row[1]));
  pass ? ok++ : bad++;
});

// THE CED NAMES THE ISLAND TOO, since it is the only reporter for two of the
// five in section 5 — a nominal in Spec-TP and a phrase adjoined to V-bar are
// caught by nothing else, and one of them crosses too few bounding nodes for
// Subjacency to say anything at all. The names are positions, which is what the
// handout's names for these islands are. A subject with a clause in it is the
// sentential subject, as the clause classifier also calls it; one island keeps
// one name whichever route names it.
[['island_subject_nonclausal',      'subjectIsland'],
 ['island_adjunct_nonclausal',      'adjunctIsland'],
 ['subjacency_sentential_subject',  'sententialSubject'],
 ['subjacency_adjunct_after',       'adjunctIsland'],
 ['subjacency_relative_clause',     'complexNPRelative']].forEach(function (row) {
  const f = path.join(__dirname, '..', 'examples', row[0] + '.json');
  const v = load(f).api.checkCED();
  const got = v.length ? v[0].island : null;
  const pass = got === row[1];
  console.log((pass ? '  正确  ' : '  不符  ') + ('CED 域类型 ' + row[0]).padEnd(44) +
    ' ' + String(got) + (pass ? '' : '   应为 ' + row[1]));
  pass ? ok++ : bad++;
});

// A SISTERLESS BAR LEVEL IS NOTATION, NOT STRUCTURE. Writing V-bar under a VP
// that has no specifier is strict X-bar bookkeeping; leaving it out does not
// claim it is absent, only that it was not worth drawing. So every judgement
// must come out the same either way, and this checks it over every example
// tree by stripping the sisterless bar levels and re-judging.
//
// A bar level WITH a sister is a different matter and must not be touched: in
// [N-bar [N-bar books] [CP ...]] the inner one is what makes the clause a
// relative clause rather than a complement of the noun, and removing it flips
// the CED. The test below removes only nodes that are their parent's only child.
{
  let same = 0; const drifted = [];
  fs.readdirSync(path.join(__dirname, '..', 'examples'))
    .filter(f => f.endsWith('.json')).sort().forEach(function (f) {
    const file = path.join(__dirname, '..', 'examples', f);
    const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
    const mk = () => { const o = {}; Object.keys(doc.data.nodes)
      .forEach(k => o[k] = JSON.parse(JSON.stringify(doc.data.nodes[k]))); return o; };
    const A = mk(), B = mk();
    let n = 0;
    Object.keys(B).slice().forEach(function (k) {
      const nd = B[k]; if (!nd) return;
      if (!/[\u2032\u2033']$/.test(String(nd.label || ''))) return;
      const par = B[String(nd.parentId)];
      if (!par || (par.children || []).length !== 1) return;   // only child: no sister
      (nd.children || []).forEach(c => { B[String(c)].parentId = par.id; });
      par.children = nd.children.slice();
      delete B[k]; n++;
    });
    if (!n) return;
    const judge2 = st => {
      const api2 = new Function('nodes','specialLexicon','LEXICAL_CATEGORIES','bindingDomainMode','localityFramework',
        BODY + '\nreturn {checkSubjacency, checkCED, checkECP, checkOtherIslands};')(
        st, Object.assign({}, DEFAULTS),
        ['V','N','A','Adj','P','Adv'], 'gc', 'bounding');
      return [api2.checkSubjacency().length, api2.checkCED().length,
              api2.checkECP().length, api2.checkOtherIslands().length].join('/');
    };
    const a4 = judge2(A), b4 = judge2(B);
    if (a4 === b4) same++; else drifted.push(f + ' ' + a4 + '→' + b4);
  });
  const pass = drifted.length === 0;
  console.log((pass ? '  正确  ' : '  不符  ') + '省略无姐妹的杠层不改变任何判定'.padEnd(40) +
    ' ' + same + ' 棵一致' + (pass ? '' : '   变了：' + drifted.join(', ')));
  pass ? ok++ : bad++;
}

// THE HANDOUT'S OWN TABLE, section 4. Ten rows of three columns and a total,
// and the best acceptance test there is: it fixes not only how many constraints
// each sentence violates but WHICH, so a total that comes out right for the
// wrong reasons is caught.
//
// A caveat that belongs with it. The table is stated before Relativized
// Minimality is introduced, so its ECP column assumes the rigid version, under
// which C-that blocks. The program follows section 6 instead. The two agree on
// every row here anyway, because a relative clause has an operator in Spec-CP
// and an operator blocks under either version — but a bare complement clause
// with nothing in its specifier would part company, and that is the that-trace
// effect, which the handout itself says needs another account.
[['island_relclause_object',       1, 1, 0, 2, '(20a) 关系从句·宾语'],
 ['island_relclause_subject',      1, 1, 1, 3, '(20b) 关系从句·主语'],
 ['island_relclause_adjunct',      1, 1, 1, 3, '(20c) 关系从句·状语'],
 ['subjacency_wh_island',          1, 0, 1, 2, '(18b) wh-孤岛·主语'],
 ['subjacency_complement_of_noun', 1, 0, 0, 1, '(19a) 名词补语从句·宾语'],
 ['subjacency_adjunct_when',       1, 1, 1, 3, '(21b) 附加语从句·主语'],
 ['subjacency_sentential_subject', 1, 1, 0, 2, '(22a) 句子性主语·宾语']].forEach(function (row) {
  const f = path.join(__dirname, '..', 'examples', row[0] + '.json');
  const a3 = load(f).api;
  const sj = a3.checkSubjacency().length, ced = a3.checkCED().length, ecp = a3.checkECP().length;
  const pass = sj === row[1] && ced === row[2] && ecp === row[3] && (sj + ced + ecp) === row[4];
  console.log((pass ? '  正确  ' : '  不符  ') + ('教案表 ' + row[5]).padEnd(40) +
    ' S-j=' + sj + ' CED=' + ced + ' ECP=' + ecp + ' 合计=' + (sj + ced + ecp) +
    (pass ? '' : '   应为 ' + row[1] + '/' + row[2] + '/' + row[3] + ' 共 ' + row[4]));
  pass ? ok++ : bad++;
});

// HOW MANY CONSTRAINTS EACH TREE VIOLATES. Three is the handout's `horrible`
// band: extraction of a subject out of an adjunct clause violates Subjacency
// (two bounding nodes), the CED (an adjoined domain) and the ECP (a subject is
// not theta-governed and the specifier it would have escaped through is taken). This is the raw material of the
// handout's grading in section 4 — one violation is marginal, two is out — and
// the reason the checks have to stay separate rather than merge into a single
// locality verdict. The grammatical long extraction must come out at zero, and
// it is the case worth guarding: an earlier version had `that` blocking its
// antecedent-government, which is precisely what Relativized Minimality exists
// to prevent.
[['island_relclause_object',  2],
 ['island_relclause_subject', 3],
 ['island_relclause_adjunct', 3],
 ['subjacency_successive_cyclic_ok', 0],
 ['subjacency_wh_island',            2],
 ['subjacency_adjunct_when',         3],
 ['subjacency_relative_clause_op',   3],
 ['island_coordinate_first',         1],
 ['island_freezing_topicalised',     3]].forEach(function (row) {
  const f = path.join(__dirname, '..', 'examples', row[0] + '.json');
  const a2 = load(f).api;
  // Every constraint, CED included — it was added after this counter was
  // written and the totals were quietly short by one wherever a strong island
  // was involved.
  const n = a2.checkSubjacency().length + a2.checkECP().length +
            a2.checkOtherIslands().length + a2.checkCED().length;
  const pass = n === row[1];
  console.log((pass ? '  正确  ' : '  不符  ') + ('违规条数 ' + row[0]).padEnd(44) +
    ' ' + n + (pass ? '' : '   应为 ' + row[1]));
  pass ? ok++ : bad++;
});

// (17a) and (17b): the two arguments for what bounds in Italian. Between them
// they are why the collapse rule needs the functional-projection clause — the
// complement clause of a noun is a domain of its own, not a layer of the noun,
// and where CP bounds that decides the verdict and not merely the count.
[['subjacency_italian_cp_bounding', 'i', ['TP, TP, TP', 'CP, CP']],
 ['subjacency_italian_np_bounding', 'j', ['NP, TP',     'CP, NP']]].forEach(function (row) {
  const f = path.join(__dirname, '..', 'examples', row[0] + '.json');
  const en = load(f).api.checkSubjacency();
  const it = load(f, ['NP', 'DP', 'CP']).api.checkSubjacency();
  const pass = en.length === 1 && it.length === 1 &&
               en[0].crossedLabels === row[2][0] && it[0].crossedLabels === row[2][1];
  console.log((pass ? '  正确  ' : '  不符  ') + row[0].padEnd(36) +
    ' 英语 [' + (en[0] ? en[0].crossedLabels : '') + ']' +
    '   意大利语 [' + (it[0] ? it[0].crossedLabels : '') + ']');
  pass ? ok++ : bad++;
});

// the parameter, on the wh-island tree
const it = load(path.join(__dirname, '..', 'examples', 'subjacency_wh_island.json'), ['NP','DP','CP']);
const itn = it.api.checkSubjacency().length;
console.log((itn === 0 ? '  正确  ' : '  不符  ') + '换成 NP/DP/CP 名单后 wh-孤岛'.padEnd(30) + ' Subjacency ' + itn);
itn === 0 ? ok++ : bad++;

console.log('例句树检查：通过 ' + ok + '，不符 ' + bad);
process.exit(bad ? 1 : 0);
