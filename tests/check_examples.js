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
const NAMES = ['isAncestor','getRoot','plainLabelOf','categoryLetterOf','sameCategory','plainWordOf',
'maxProjectionOf','mCommands','isSyntacticHead','isContentfulGovernor','cpBlocksGovernment','lowestCommonNode',
'governorOf','governorDisplayName','bareSymbolOf','isProNode','isSpecifierSubject','specifierSubjectOf',
'domainContainsSubject','isGCDomainCandidate','closestSubjectInDomain','governingCategoryId','isClauseNode',
'simpleBindingDomainId','bindingDomainId','cCommands','findCoindexedCCommander','findChainAntecedent',
'landingKindOf','depthOf','chainLandingKinds','isNullOperatorNode','hasOvertContent','headHoldsMovedElement',
'isComplementiserWord','movementKindOf','isBoundingNode','crossedBoundingNodes','collapseExtendedProjections',
'freeIntermediateSpec','blockingSpecId','checkSubjacency','checkBindingConditions','checkImproperMovement',
'checkDoublyFilledComp','checkNullOperators','barLevelOfLabel','propagateLabelAcrossChain','gcEligible'];
const BODY = NAMES.map(grab).join('\n');

function load(file, bounding) {
  const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (doc.app !== 'merge-syntax-tree' || doc.version !== 1) throw new Error('存档头不对: ' + file);
  const store = {};
  Object.keys(doc.data.nodes).forEach(k => { store[k] = doc.data.nodes[k]; });
  const api = new Function('nodes','specialLexicon','LEXICAL_CATEGORIES','bindingDomainMode',
    'bindingCheckEnabled','proTheoremCheckEnabled','improperCheckEnabled','dfcCheckEnabled',
    'opCheckEnabled','subjacencyCheckEnabled',
    BODY + '\nreturn {checkSubjacency, checkBindingConditions, checkImproperMovement,' +
    ' checkDoublyFilledComp, checkNullOperators};')(
    store,
    { nonfiniteT: ['to'], complementisers: ['that','if','whether','for'], abarHeads: ['C','Top','Foc'],
      boundingNodes: bounding || ['TP','IP','NP','DP'],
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

// the parameter, on the wh-island tree
const it = load(path.join(__dirname, '..', 'examples', 'subjacency_wh_island.json'), ['NP','DP','CP']);
const itn = it.api.checkSubjacency().length;
console.log((itn === 0 ? '  正确  ' : '  不符  ') + '换成 NP/DP/CP 名单后 wh-孤岛'.padEnd(30) + ' Subjacency ' + itn);
itn === 0 ? ok++ : bad++;

console.log('例句树检查：通过 ' + ok + '，不符 ' + bad);
process.exit(bad ? 1 : 0);
