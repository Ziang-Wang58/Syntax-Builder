// THE AUTHOR'S OWN TREES, AS A BASELINE.
//
// Ninety-two documents drawn while working through the course, saved from the
// program in the ordinary way. They differ from everything in examples/ in one
// respect that matters: nobody wrote down what they OUGHT to report. They are
// not a statement about the theory — they are a record of what this engine
// says today about trees a reader actually drew.
//
// That makes them useless for asking whether a verdict is right and very good
// for asking whether it CHANGED. Every fixture written for a gate is written by
// someone who already knows which rule they are testing, and so exercises the
// shapes that rule expects; these were drawn to finish an assignment, and they
// go through configurations no fixture author would think to build. A change
// that alters one of them has done something to a real tree, and the author is
// the one who can say whether that was the intention.
//
// SO A DIFFERENCE HERE IS A QUESTION, NOT A FAILURE. When this gate reports, the
// answer is either `yes, that is the fix working` — and the baseline is
// regenerated in the same commit, with the changelog saying which trees moved
// and why — or `no`, in which case something was broken that no other gate
// noticed. What must not happen is regenerating it to make the gate quiet.
//
// Regenerate with:  node check_corpus_trees.js --bless

const fs = require('fs');
const path = require('path');

const target = process.argv[2] && process.argv[2].indexOf('--') !== 0
  ? process.argv[2]
  : path.join(__dirname, '..', 'index.html');
const BLESS = process.argv.indexOf('--bless') >= 0;

const SRC = require('./srcprep.js').loadSource(target);
const DEFAULTS = require('./srcprep.js').lexiconDefaults(SRC);
const LINES = SRC.split('\n');

function grab(n) {
  const s = LINES.findIndex(l => new RegExp('^  function ' + n + '\\s*\\(').test(l));
  if (s < 0) throw new Error('missing function: ' + n);
  for (let i = s + 1; i < LINES.length; i++) if (LINES[i] === '  }') return LINES.slice(s, i + 1).join('\n');
  throw new Error('unterminated: ' + n);
}

// Taken from the regression harness rather than restated, so a function added
// to the engine is added here once. A list of its own would be a second thing
// to remember, and the thing forgotten.
const NAMES = (function () {
  const rg = fs.readFileSync(path.join(__dirname, 'regress.js'), 'utf8');
  const m = rg.match(/NAMES = (\[[\s\S]*?\n\];)/);
  if (!m) throw new Error('cannot read NAMES from regress.js');
  return eval('(' + m[1].replace(/;$/, '') + ')');
})().concat(['chainOrderCompare', 'checkCrossover','isOperatorLanding']);

const BODY = NAMES.map(grab).join('\n');
const DIR = path.join(__dirname, '..', 'corpus-trees');
const BASELINE = path.join(__dirname, 'corpus-trees.baseline.json');

// EVERY CHECK ON, including the ones that default off. The point is to notice
// movement in any of them, and a check left off here is a check whose changes
// this gate would not see.
function verdictsFor(nodes) {
  const api = new Function(
    'nodes', 'specialLexicon', 'LEXICAL_CATEGORIES', 'bindingDomainMode',
    'bindingCheckEnabled', 'proTheoremCheckEnabled', 'improperCheckEnabled',
    'dfcCheckEnabled', 'opCheckEnabled', 'subjacencyCheckEnabled', 'crossoverCheckEnabled', 'reconstructionEnabled','localityFramework',
    BODY + '\nreturn { binding: checkBindingConditions, ecp: checkECP, hmc: checkHMC,' +
           ' subjacency: checkSubjacency, ced: checkCED, other: checkOtherIslands,' +
           ' crossover: checkCrossover };'
  )(nodes, DEFAULTS, ['V', 'N', 'A', 'Adj', 'P', 'Adv'], 'gc',
    true, true, true, true, true, true, true, true, 'bounding');

  const all = [].concat(api.binding(), api.ecp(), api.hmc(),
                        api.subjacency(), api.ced(), api.other(), api.crossover());
  // Node ids are stable within a saved document, so they identify a position
  // without depending on how anything is worded.
  return all.map(v => v.condition + '@' + v.nodeId).sort();
}

const files = fs.readdirSync(DIR).filter(f => f.endsWith('.json')).sort();
const current = {};
let broken = 0;

files.forEach(function (f) {
  const doc = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
  if (['syntax-builder', 'merge-syntax-tree'].indexOf(doc.app) < 0) {
    console.log('  失败  ' + f + '：存档头不是本程序的');
    broken++;
    return;
  }
  const nodes = doc.data && doc.data.nodes;
  if (!nodes) { console.log('  失败  ' + f + '：没有 nodes'); broken++; return; }
  try {
    current[f] = verdictsFor(nodes);
  } catch (e) {
    // A tree that cannot be judged at all is the loudest thing this gate can
    // find: the reader has it on disk and would meet the same error.
    console.log('  失败  ' + f + '：判定时抛错 — ' + e.message.slice(0, 70));
    broken++;
  }
});

if (BLESS) {
  fs.writeFileSync(BASELINE, JSON.stringify(current, null, 1) + '\n');
  console.log('已记录基线：' + Object.keys(current).length + ' 棵');
  process.exit(broken ? 1 : 0);
}

if (!fs.existsSync(BASELINE)) {
  console.log('  失败  没有基线文件，先跑一次 --bless');
  process.exit(1);
}

const base = JSON.parse(fs.readFileSync(BASELINE, 'utf8'));
let changed = 0, added = 0, removed = 0;

Object.keys(current).forEach(function (f) {
  if (!(f in base)) { console.log('  新增  ' + f); added++; return; }
  const a = base[f].join('|'), b = current[f].join('|');
  if (a === b) return;
  changed++;
  console.log('  变了  ' + f);
  console.log('        原: ' + (a || '（无违反）'));
  console.log('        今: ' + (b || '（无违反）'));
});
Object.keys(base).forEach(function (f) {
  if (!(f in current)) { console.log('  少了  ' + f); removed++; }
});

const bad = broken + changed + removed;
if (bad) {
  console.log('\n树库基线：' + files.length + ' 棵，' + changed + ' 棵判定变化，' +
              broken + ' 棵判不了，' + removed + ' 棵缺失');
  console.log('若变化是有意为之，用 --bless 重记基线，并在变更记录里写明哪几棵为何改变。');
  process.exit(1);
}
console.log('树库基线：' + files.length + ' 棵，判定与基线一致' + (added ? '（新增 ' + added + ' 棵）' : ''));
