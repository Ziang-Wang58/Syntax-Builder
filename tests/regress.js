// Regression suite for the binding / government engine. Every case is taken
// from the course handout on Binding Theory, and is identified by its example
// number there. The
// scripts named in the project document were lost with the container, so this
// rebuilds them from the lecture text, which is what they were built from.
const fs = require('fs');
const { parseTree } = require('./treeparse.js');
const FILE = process.argv[2] || '../syntax_builder.html';
const LINES = fs.readFileSync(FILE, 'utf8').split('\n');

function grab(name) {
  const start = LINES.findIndex(l => new RegExp('^  function ' + name + '\\s*\\(').test(l));
  if (start < 0) throw new Error('function not found: ' + name);
  for (let i = start + 1; i < LINES.length; i++) if (LINES[i] === '  }') return LINES.slice(start, i + 1).join('\n');
  throw new Error('unterminated: ' + name);
}
const NAMES = [
  'isAncestor', 'getRoot', 'plainLabelOf', 'categoryLetterOf', 'sameCategory', 'plainWordOf',
  'maxProjectionOf', 'mCommands', 'isSyntacticHead', 'isContentfulGovernor', 'cpBlocksGovernment',
  'lowestCommonNode', 'governorOf', 'governorDisplayName', 'isSpecifierSubject', 'specifierSubjectOf',
  'domainContainsSubject', 'isGCDomainCandidate', 'closestSubjectInDomain', 'governingCategoryId',
  'bareSymbolOf', 'isProNode', 'isClauseNode', 'simpleBindingDomainId', 'bindingDomainId', 'cCommands', 'findCoindexedCCommander',
  'findChainAntecedent', 'movementKindOf', 'checkBindingConditions', 'propagateLabelAcrossChain', 'gcEligible'
];
const BODY = NAMES.map(grab).join('\n\n');
const LEXICON = { nonfiniteT: ['to'], bindingLabels: ['DP','NP','D','N','PRO','pro'], bindingDomainLabels: ['TP','IP'] };
const LEXICAL_CATEGORIES = ['V','N','A','Adj','P','Adv'];

function load(text, mode, switches) {
  const { store, rootId } = parseTree(text);
  const f = new Function('nodes','specialLexicon','LEXICAL_CATEGORIES','bindingDomainMode',
    'bindingCheckEnabled','proTheoremCheckEnabled',
    BODY + '\nreturn {' + NAMES.join(',') + '};');
  const api = f(store, LEXICON, LEXICAL_CATEGORIES, mode || 'gc',
    switches ? switches.abc !== false : true, switches ? switches.pro !== false : true);
  return {
    api: api, store: store, rootId: rootId,
    word: w => Object.values(store).find(n => n.word === w),
    trace: () => Object.values(store).find(n => n.isTrace),
    name: id => (id === null || id === undefined) ? 'null' : (store[id].word || store[id].label),
    gov: w => Object.values(store).find(n => n.word === w) ? api.governorOf(Object.values(store).find(n => n.word === w).id) : null,
    violations: () => api.checkBindingConditions()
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


console.log('\n' + '='.repeat(62));
if (failures.length) failures.forEach(f => console.log(f));
console.log((fail ? 'REGRESSION FAILED — ' : 'REGRESSION PASSED — ') +
            pass + ' passed, ' + fail + ' failed, ' + (pass + fail) + ' checks');
process.exit(fail ? 1 : 0);
