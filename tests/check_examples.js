// Loads each generated file the way the app loads a saved document, then runs
// the real checker over it. Generating a file is not evidence that it opens.
const fs = require('fs');
const path = require('path');
const target = process.argv[2] || path.join(__dirname, '..', 'syntax_builder.html');
const SRC = fs.readFileSync(target, 'utf8');
const LINES = SRC.split('\n');
function grab(n) {
  const s = LINES.findIndex(l => new RegExp('^  function ' + n + '\\s*\\(').test(l));
  for (let i = s + 1; i < LINES.length; i++) if (LINES[i] === '  }') return LINES.slice(s, i + 1).join('\n');
}
const NAMES = ['isAncestor','getRoot','plainLabelOf','stripZeroMarks','categoryLetterOf','sameCategory','plainWordOf',
'maxProjectionOf','mcommandProbeEligible','mCommands','isSyntacticHead','isContentfulGovernor','cpBlocksGovernment','lowestCommonNode',
'governorOf','governorDisplayName','bareSymbolOf','isProNode','isSpecifierSubject','specifierSubjectOf',
'domainContainsSubject','isGCDomainCandidate','closestSubjectInDomain','governingCategoryId','isClauseNode',
'simpleBindingDomainId','bindingDomainId','cCommands','findCoindexedCCommander','findChainAntecedent',
'landingKindOf','depthOf','chainLandingKinds','isNullOperatorNode','hasOvertContent','headHoldsMovedElement',
'isComplementiserWord','movementKindOf','isBoundingNode','isLexicalCategoryLetter','crossedBoundingNodes','collapseExtendedProjections','pathNodesBetween','clauseAttachment','islandKindOf',
'freeIntermediateSpec','blockingSpecId','isLeftBranchNode','leftBranchContaining','isCoordinationNode','conjunctContaining','frozenHostOf','checkOtherIslands','checkSubjacency','checkBindingConditions','checkImproperMovement',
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
    'opCheckEnabled','subjacencyCheckEnabled',
    BODY + '\nreturn {checkSubjacency, checkOtherIslands, checkBindingConditions, checkImproperMovement,' +
    ' checkDoublyFilledComp, checkNullOperators};')(
    store,
    { nonfiniteT: ['to'], complementisers: ['that','if','whether','for'], abarHeads: ['C','Top','Foc'],
      boundingNodes: bounding || ['TP','IP','NP','DP'],
      coordinationLabels: ['&P','ConjP','CoordP','&'],
      bindingLabels: ['DP','NP','D','N','PRO','pro'], bindingDomainLabels: ['TP','IP'] },
    ['V','N','A','Adj','P','Adv','D','T','C'], 'gc', true, true, true, true, true, true);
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
 ['subjacency_adjunct_after',         'adjunct'],
 ['subjacency_adjunct_when',          'adjunct'],
 ['subjacency_sentential_subject',    'sententialSubject'],
 ['subjacency_no_intermediate_trace', null],
 ['subjacency_dp_shell',              null],
 ['subjacency_italian_np_bounding',   'complexNPComplement'],
 // Drawn on the canvas rather than imported: the subordinator carries a word
 // and no label, and the clause hangs off VP. The kind still follows, because
 // it is read from the attachment and not from how the word was labelled.
 ['subjacency_adjunct_unlabelled',    'adjunct']].forEach(function (row) {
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
