// Rich-text chain gate — the only check here that RUNS the code.
//
// Colouring text was broken for four builds. Every one of those builds passed
// every gate, because the gates read the source and the source looked right:
// the format bar wrote a coloured span, richToRuns knew how to read one, and
// runsToSvgTspans knew how to emit one. What no gate could see was that
// sanitizeRichHtml sat between them and threw the span away on its way back
// into the node, so the colour existed only inside the editable and never
// reached the canvas.
//
// A pattern-matching gate cannot catch a missing link between two links that
// are both present. This one lifts the functions out of the file and executes
// them end to end against a DOM, so the chain is checked as a chain.
//
// Needs jsdom. If it is not installed the gate SKIPS rather than fails, since
// the repository is meant to run from a bare checkout — but it says so, because
// a check that quietly does nothing is worse than no check.

const fs = require('fs');
const path = require('path');

const target = process.argv[2] || path.join(__dirname, '..', 'index.html');
const S = require('./srcprep.js').loadSource(target);

let JSDOM;
try {
  JSDOM = require('jsdom').JSDOM;
} catch (e) {
  console.log('  跳过  富文本链检查：未安装 jsdom（npm i jsdom 后可启用）');
  console.log('\n富文本链检查：跳过');
  process.exit(0);
}

const dom = new JSDOM('<!doctype html><body></body>');
global.document = dom.window.document;

function grab(name) {
  const i = S.indexOf('  function ' + name + '(');
  if (i < 0) throw new Error('missing function: ' + name);
  const j = S.indexOf('\n  }', i);
  return S.slice(i, j + 4);
}

let ok = 0, bad = 0;
function t(name, cond, detail) {
  if (cond) { ok++; console.log('  通过  ' + name); }
  else { bad++; console.log('  失败  ' + name + (detail ? '（' + detail + '）' : '')); }
}

const NEEDED = ['escapeXml', 'richColorOf', 'sanitizeRichHtml', 'richToRuns', 'runsToSvgTspans'];
try {
  eval(NEEDED.map(grab).join('\n'));
} catch (e) {
  console.log('  失败  取不出富文本函数：' + e.message);
  console.log('\n富文本链检查：通过 0，失败 1');
  process.exit(1);
}

function chain(html, suppress) {
  return runsToSvgTspans(richToRuns(sanitizeRichHtml(html)), 15, false, !!suppress);
}

// --- the fault that went unnoticed for four builds -------------------------
t('颜色能活着走完 编辑区 → 消毒 → run → tspan',
  /fill="/.test(chain('<span style="color:#537FAC">N</span>P')));

// The browser rewrites style.color to rgb() the moment it is assigned, so the
// shape that comes back is never the hex that was written.
t('浏览器规范化后的 rgb() 也认得',
  /fill="/.test(chain('<span style="color: rgb(83, 127, 172);">NP</span>')));
t('粘贴进来的 FONT 也认得',
  /fill="/.test(chain('<font color="#B3617C">DP</font>')));
t('颜色能与其它格式共存', (function () {
  const out = chain('<b><span style="color:#61833F">V</span></b>');
  return /fill="/.test(out) && /font-weight="700"/.test(out);
})());

// --- the sanitiser must stay a sanitiser -----------------------------------
t('夹带的其它 CSS 被丢掉',
  !/background/i.test(sanitizeRichHtml('<span style="color:#537FAC;background:url(x)">N</span>')));
t('事件属性被丢掉',
  !/onclick/i.test(sanitizeRichHtml('<span onclick="x()" style="color:#917846">N</span>')));
t('没有颜色的 span 仍然被拆掉',
  !/<span/i.test(sanitizeRichHtml('<span class="x">X</span>')));
t('无法识别的颜色值不予保留',
  !/<span/i.test(sanitizeRichHtml('<span style="color:var(--accent)">X</span>')));

// --- the analytic colours still win, one level down ------------------------
t('诊断生效时 run 上的颜色被压制',
  !/fill="/.test(chain('<span style="color:#537FAC">N</span>P', true)));
t('压制的是颜色，不是文字',
  />N<\/tspan>/.test(chain('<span style="color:#537FAC">N</span>P', true)));

// --- applying a colour repeatedly, which is what dragging the wheel does ----
// The wheel fires on every movement of the pointer, so applyRunColor runs
// dozens of times over the same selection. Both faults below were invisible
// while a colour was applied once per click.
{
  const d = new JSDOM('<!doctype html><body><div id="e" contenteditable>NP node</div></body>');
  const doc = d.window.document;
  const saveDoc = global.document, saveWin = global.window;
  global.document = doc; global.window = d.window;
  let richEditFocusedEl = doc.getElementById('e');
  eval(grab('applyRunColor'));

  const el = richEditFocusedEl, sel = d.window.getSelection();
  const r = doc.createRange();
  r.setStart(el.firstChild, 0); r.setEnd(el.firstChild, 2);
  sel.removeAllRanges(); sel.addRange(r);
  ['#537FAC', '#B3617C', '#61833F', '#917846'].forEach(function (c) { applyRunColor(c); });

  const html = el.innerHTML;
  // Selection used to be reset to the whole field, so the second event
  // coloured everything on the line.
  t('反复上色不会蔓延到整个字段', sel.toString() === 'NP', '选区成了 ' + JSON.stringify(sel.toString()));
  // Each pass used to leave the stripped span behind, nesting one inside the
  // next for every movement of the pointer.
  t('反复上色不会套出多层 span', (html.match(/<span/g) || []).length === 1, html);
  t('最后一次选的颜色胜出', /145, 120, 70/.test(html), html);

  applyRunColor(null);
  t('清除颜色后不留残骸', el.innerHTML === 'NP node', el.innerHTML);

  global.document = saveDoc; global.window = saveWin;
}

// --- the colour validator, which decides what can be stored ----------------
// A custom colour used to be discarded on reload, because the loader tested
// membership of the six presets rather than validity. The preference appeared
// to forget what had been chosen.
{
  // The palette is pulled in as well: a lifted function that reaches for a
  // module-level name it was not given throws, and a throw takes the whole
  // gate down rather than failing one line.
  //
  // Built with Function rather than eval, and NOT pre-declared. Declaring the
  // name first and then evaluating a function of the same name is a redeclare
  // — it throws, and the first version of this caught that throw and replaced
  // the function with a stub, so three real assertions failed against a good
  // file while the one checking it existed passed. The gate lied about the
  // program because the gate was wrong.
  const palm = S.match(/var NODE_COLORS = \[[^\]]+\]/);
  let normalizeHexColor = null, liftError = null;
  try {
    normalizeHexColor = new Function(
      (palm ? palm[0] + ';\n' : '') + grab('normalizeHexColor') +
      '\nreturn normalizeHexColor;')();
  } catch (e) { liftError = e.message; }
  t('颜色校验器取得出且能运行' + (liftError ? '（' + liftError + '）' : ''),
    typeof normalizeHexColor === 'function' && normalizeHexColor('#537FAC') === '#537fac');
  t('合法十六进制被接受并归一化',
    normalizeHexColor('#537FAC') === '#537fac' &&
    normalizeHexColor('#abc') === '#aabbcc' &&
    normalizeHexColor('  #A1B2C3  ') === '#a1b2c3');
  t('色板以外的自定义色同样被接受',
    normalizeHexColor('#123456') === '#123456');
  // Still a validator: nothing arbitrary may reach the stylesheet or the SVG.
  t('非颜色值一律拒绝',
    ['rgb(1,2,3)', 'var(--accent)', 'red', '', '#12345', '#1234567', 'url(x)']
      .every(function (v) { return normalizeHexColor(v) === null; }));
}

// --- where the selected mark lands, for every swatch in the row ------------
// Two faults here were only visible by looking. The palette was written in
// upper case while every comparison against it lower-cases, so it matched only
// the one entry with no letters in it — choosing any other preset moved the
// mark onto the wheel, as though a custom colour had been picked. And the row
// is deliberately not redrawn while the wheel is in use, which left the mark
// wherever it had been and told the reader they had chosen nothing.
{
  const d2 = new JSDOM('<!doctype html><body><div id="host"></div></body>');
  const saveDoc = global.document;
  global.document = d2.window.document;
  // The palette is two arrays now, one per ground, with NODE_COLORS pointing at
  // whichever suits the canvas. Taking only the assignment gave a variable with
  // no array in it.
  const pal = S.match(/var NODE_COLORS_LIGHT = \[[^\]]+\]/)[0] + ';\n' +
              S.match(/var NODE_COLORS_DARK\s*= \[[^\]]+\]/)[0] + ';\n' +
              'var NODE_COLORS = NODE_COLORS_LIGHT';
  let M = null, err = null;
  try {
    M = new Function('t',
      pal + ';\n' + grab('normalizeHexColor') + grab('colorSwatchRow') + grab('markRowSelection') +
      '\nreturn { NODE_COLORS: NODE_COLORS, colorSwatchRow: colorSwatchRow, markRowSelection: markRowSelection };'
    )(function (k) { return k; });
  } catch (e) { err = e.message; }

  t('色板行取得出且能运行' + (err ? '（' + err + '）' : ''), M !== null);

  if (M) {
    const host = d2.window.document.getElementById('host');
    const marked = function (row) {
      const on = Array.prototype.slice.call(row.querySelectorAll('.is-on'));
      return on.map(function (e) {
        return e.classList.contains('node-color-wheel') ? 'wheel'
             : (e.getAttribute('data-color') || 'default');
      }).join(',');
    };

    let wrongRender = null;
    M.NODE_COLORS.forEach(function (c) {
      host.innerHTML = M.colorSwatchRow('label', c, 'x');
      if (marked(host.firstChild) !== c) wrongRender = c + ' → ' + marked(host.firstChild);
    });
    t('每个预设色渲染后标记都落在自己身上' + (wrongRender ? '（' + wrongRender + '）' : ''),
      wrongRender === null);

    host.innerHTML = M.colorSwatchRow('label', null, 'x');
    t('未设置时标记在默认那格', marked(host.firstChild) === 'default');
    host.innerHTML = M.colorSwatchRow('label', '#123456', 'x');
    t('自定义色的标记落在色轮上', marked(host.firstChild) === 'wheel');

    // The wheel path: the mark has to move without the row being rebuilt.
    host.innerHTML = M.colorSwatchRow('label', null, 'x');
    const row = host.firstChild;
    let wrongMove = null;
    M.NODE_COLORS.concat(['#123456']).forEach(function (c) {
      M.markRowSelection(row, c);
      const want = M.NODE_COLORS.indexOf(c) >= 0 ? c : 'wheel';
      if (marked(row) !== want) wrongMove = c + ' → ' + marked(row);
    });
    M.markRowSelection(row, null);
    if (marked(row) !== 'default') wrongMove = 'null → ' + marked(row);
    t('标记能被移动到任一格并移回默认' + (wrongMove ? '（' + wrongMove + '）' : ''),
      wrongMove === null);
    t('移动标记不重建这一行', /classList\.toggle/.test(grab('markRowSelection')) &&
      !/innerHTML/.test(grab('markRowSelection')));
  }

  global.document = saveDoc;
}

// --- what a coordination counts as -----------------------------------------
// `and` is the HEAD of the coordination, so by ordinary projection the phrase
// is an &P and nothing else — yet [DP and DP] is selected and theta-marked as a
// DP. The rule adopted is that a coordination answers with the category of its
// FIRST conjunct, and it is confined to the binding domain: a bounding node is
// read off the label actually written, or an extraction from a coordinate
// structure would be reported as a Subjacency violation too, which the handout
// does not claim.
{
  const names = ['plainLabelOf', 'isCoordinationNode', 'effectiveLabelOf'];
  const body = names.map(grab).join('\n');
  const lex = { coordinationLabels: ['&P', 'ConjP', 'CoordP'] };

  const dp = { 1: { id: 1, label: '&P', children: [2, 3] }, 2: { id: 2, label: 'DP', children: [] },
               3: { id: 3, label: '&\u2032', children: [4, 5] }, 4: { id: 4, label: '&', children: [] },
               5: { id: 5, label: 'DP', children: [] } };
  const vp = { 1: { id: 1, label: 'ConjP', children: [2, 3] }, 2: { id: 2, label: 'VP', children: [] },
               3: { id: 3, label: 'Conj\u2032', children: [4, 5] }, 4: { id: 4, label: 'Conj', children: [] },
               5: { id: 5, label: 'VP', children: [] } };
  const mk = function (ns) {
    return new Function('nodes', 'specialLexicon',
      body + '\nreturn { effectiveLabelOf: effectiveLabelOf, isCoordinationNode: isCoordinationNode };')(ns, lex);
  };
  let A = null, B = null, err = null;
  try { A = mk(dp); B = mk(vp); } catch (e) { err = e.message; }

  t('并列范畴函数取得出且能运行' + (err ? '（' + err + '）' : ''), A !== null);
  if (A) {
    t('DP 的并列答 DP', A.effectiveLabelOf(dp[1]) === 'DP');
    t('VP 的并列答 VP', B.effectiveLabelOf(vp[1]) === 'VP');
    // The head carries the label &, which was in the coordination list until
    // now. The walk that asks which conjunct a position sits in stops at the
    // first coordination node it meets, so a head answering yes would make it
    // stop at the head and read the head as the coordination itself.
    t('中心语 & 不再被当成并列结构', A.isCoordinationNode(dp[4]) === false);
    t('&P 仍然是并列结构', A.isCoordinationNode(dp[1]) === true);
  }
}

// --- the number keys that pick out holding-area items ----------------------
// They call the same toggleSelect a click does, so what is checked here is that
// toggleSelect really has the three properties the shortcut relies on: pressing
// twice deselects, at most two are ever held, and the ORDER survives — Merge
// reads it to decide which piece goes on the left.
{
  let toggleSelect = null, err = null, sel = null;
  try {
    sel = [];
    toggleSelect = new Function('selectedIds', 'render',
      grab('toggleSelect') + '\nreturn toggleSelect;')(sel, function () {});
  } catch (e) { err = e.message; }
  t('选中切换取得出且能运行' + (err ? '（' + err + '）' : ''), toggleSelect !== null);

  if (toggleSelect) {
    const stash = [101, 102, 103];
    const press = n => { toggleSelect(stash[n - 1]); return sel.join(','); };
    t('按一次选中', press(1) === '101');
    t('按第二个后两个都在，且保持按下顺序', press(3) === '101,103');
    t('再按已选的会取消', press(1) === '103');
    t('顺序是按下的顺序，不是暂存区顺序', press(2) === '103,102');
    // Merge takes exactly two, so a third press must not quietly make three.
    sel.length = 0;
    press(1); press(2); press(3);
    t('最多两个，第三个挤掉最早的', sel.join(',') === '102,103');
  }
}

// --- an arrow is drawn in the tree its chain belongs to --------------------
// An internal merge made INSIDE a holding-area piece put its arrow on the
// canvas: the arrow renderer gathered every chain in the document and the
// canvas was the only place it was called from, so a chain laid out in the
// pane's coordinates was drawn in the canvas's. The renderer is lifted here
// with stubs around it and asked for one root at a time; what is counted is
// which chains reach the arrow builder, which is the fact the fix is about.
{
  const body = grab('getRoot') + grab('renderMovementArrows') + grab('chainLinkTargets');
  const SENTINEL = { keep: true };
  // c-command over the scene, for the link targets: a commands b when the
  // parent of a dominates b and a does not.
  const dominates = (ns, a, b) => { let c = ns[b]; while (c && c.parentId !== null) { if (c.parentId === a) return true; c = ns[c.parentId]; } return false; };
  const run = (ns, rootId, opts) => {
    const calls = [], links = [];
    const f = new Function('nodes', 'arrowDefaults', 'inWordTracePoints', 'movementArrowDefs',
      'getMovementMeta', 'showHiddenArrows', 'hasCollapsedAncestor', 'getLeafTotalHeight',
      'outermostCollapsedAncestor', 'buildArrowMarkup', '_arrowExtent', '_steppedRuns', 'lastArrowBounds',
      'cCommands', 'commandingPositionOf',
      body + '\nreturn {run: function (r, o) { return renderMovementArrows(false, r, o); },' +
             ' bounds: function () { return lastArrowBounds; }};')(
      ns, { arrowVisible: true }, () => ({}), () => '<defs/>',
      () => ({ arrowVisible: true }), false, () => false, () => 10, () => null,
      function (lo, hi, meta, gk) { calls.push(gk); links.push(lo.id + '>' + hi.id); return '<g data-group="' + gk + '"/>'; },
      null, [], SENTINEL,
      (a, b) => ns[a] && ns[a].parentId !== null && dominates(ns, ns[a].parentId, b) && !dominates(ns, a, b),
      id => id);
    const out = f.run(rootId, opts);
    return { calls: calls, links: links, out: out, bounds: f.bounds() };
  };
  // A canvas tree with chain i, and a holding-area piece with chain j.
  const scene = () => ({
    1:  { id: 1,  label: 'TP', parentId: null, children: [2, 3], isLeaf: false, x: 100, y: 0 },
    2:  { id: 2,  label: 'DP', parentId: 1, children: [], isLeaf: true, isCopy: true, movementGroup: 'i', x: 60, y: 40 },
    3:  { id: 3,  label: 'VP', parentId: 1, children: [4], isLeaf: false, x: 140, y: 40 },
    4:  { id: 4,  label: 'DP', parentId: 3, children: [], isLeaf: true, isTrace: true, movementGroup: 'i', x: 140, y: 80 },
    10: { id: 10, label: 'CP', parentId: null, children: [11, 12], isLeaf: false, isStashRoot: true, x: 50, y: 0 },
    11: { id: 11, label: 'AdvP', parentId: 10, children: [], isLeaf: true, isCopy: true, movementGroup: 'j', x: 20, y: 40 },
    12: { id: 12, label: 'AdvP', parentId: 10, children: [], isLeaf: true, isTrace: true, movementGroup: 'j', x: 80, y: 80 }
  });
  const onCanvas = run(scene(), 1);
  t('画布只画主树的链', onCanvas.calls.join(',') === 'i');
  const inPane = run(scene(), 10, { inert: true });
  t('暂存件只画自己的链', inPane.calls.join(',') === 'j');
  t('不给根就什么都不画', run(scene(), null).calls.length === 0 && run(scene(), null).out === '');
  // The pane must not write the record the canvas is sized from.
  t('暂存区的箭头不动画布的尺寸记录', inPane.bounds === SENTINEL);
  t('画布的箭头会写尺寸记录', onCanvas.bounds !== SENTINEL);

  // WHERE EACH LINK POINTS. A successive-cyclic chain is a relay: base to
  // intermediate to mover. An across-the-board chain is not — its two base
  // traces sit in different conjuncts and neither commands the other — and it
  // used to be drawn as a relay all the same, trace to trace to mover.
  const linear = () => ({
    1: { id: 1, label: 'CP', parentId: null, children: [2, 3], isLeaf: false, x: 100, y: 0 },
    2: { id: 2, label: 'DP', parentId: 1, children: [], isLeaf: true, isCopy: true, movementGroup: 'i', x: 40, y: 40 },
    3: { id: 3, label: "C'", parentId: 1, children: [4, 5], isLeaf: false, x: 160, y: 40 },
    4: { id: 4, label: 'DP', parentId: 3, children: [], isLeaf: true, isTrace: true, movementGroup: 'i', x: 120, y: 80 },
    5: { id: 5, label: 'TP', parentId: 3, children: [6], isLeaf: false, x: 200, y: 80 },
    6: { id: 6, label: 'DP', parentId: 5, children: [], isLeaf: true, isTrace: true, movementGroup: 'i', x: 200, y: 120 }
  });
  t('接力链：基位 → 中间语迹 → 移动者', run(linear(), 1).links.join(',') === '6>4,4>2');
  const atb = () => ({
    1: { id: 1, label: 'CP', parentId: null, children: [2, 3], isLeaf: false, x: 100, y: 0 },
    2: { id: 2, label: 'DP', parentId: 1, children: [], isLeaf: true, isCopy: true, movementGroup: 'i', x: 40, y: 40 },
    3: { id: 3, label: '&P', parentId: 1, children: [4, 5], isLeaf: false, x: 160, y: 40 },
    4: { id: 4, label: 'TP', parentId: 3, children: [6], isLeaf: false, x: 120, y: 80 },
    5: { id: 5, label: 'TP', parentId: 3, children: [7], isLeaf: false, x: 200, y: 80 },
    6: { id: 6, label: 'DP', parentId: 4, children: [], isLeaf: true, isTrace: true, movementGroup: 'i', x: 120, y: 120 },
    7: { id: 7, label: 'DP', parentId: 5, children: [], isLeaf: true, isTrace: true, movementGroup: 'i', x: 200, y: 120 }
  });
  const atbLinks = run(atb(), 1).links.slice().sort().join(',');
  t('ATB 链：两个基位语迹各自指向移动者，不接力', atbLinks === '6>2,7>2');
}

// --- which tree is the main one, across a merge ----------------------------
// A merge deleted the holding-area flag from both of its inputs and set nothing
// on its output, so anything assembled INSIDE the holding area came out
// unflagged. Which root is the main tree was then worked out by taking the
// first unflagged non-leaf root in id order — and an unflagged holding-area
// piece has a LOWER id than a freshly merged one, so it took the canvas and the
// merge result was pushed into the pane. The two swapped places.
{
  const body = grab('getRootIds') + grab('setMainTree') + grab('stashIdsInOrder') +
    '\nfunction findMainTreeId(){var r=getRootIds(),m=null;' +
    'for(var i=0;i<r.length;i++){var n=nodes[r[i]];' +
    'if(n&&!n.isLeaf&&!n.isStashRoot&&m===null)m=r[i];}return m;}';
  const api = ns => new Function('nodes',
    body + '\nreturn {stashIdsInOrder:stashIdsInOrder,findMainTreeId:findMainTreeId,setMainTree:setMainTree};')(ns);

  // The merge as the program now performs it.
  const merge = (ns, f, a2, b2, id) => {
    const mainBefore = f.findMainTreeId();
    const isMain = (mainBefore === null || a2 === mainBefore || b2 === mainBefore);
    ns[id] = { id: id, label: 'X', parentId: null, children: [a2, b2], isLeaf: false };
    ns[a2].parentId = id; ns[b2].parentId = id;
    delete ns[a2].isStashRoot; delete ns[b2].isStashRoot;
    if (isMain) f.setMainTree(id); else ns[id].isStashRoot = true;
  };

  const scene = () => ({
    10: { id: 10, label: 'DP', parentId: null, children: [], isLeaf: false, isStashRoot: true },
    11: { id: 11, label: 'PP', parentId: null, children: [], isLeaf: false, isStashRoot: true },
    20: { id: 20, label: 'VP', parentId: null, children: [], isLeaf: false },
    21: { id: 21, label: 'T',  parentId: null, children: [], isLeaf: true }
  });

  const ns = scene(), f = api(ns);
  t('合并前主树是画布上那棵', f.findMainTreeId() === 20);

  // Editing a holding-area piece by merging must not move it to the canvas.
  merge(ns, f, 10, 11, 12);
  t('暂存区内部合并，结果留在暂存区', f.findMainTreeId() === 20);
  t('合并结果带上了暂存标记', ns[12].isStashRoot === true);

  // Merging a piece INTO the canvas tree makes the result the canvas tree.
  merge(ns, f, 21, 20, 22);
  t('并入画布树后，结果成为主树', f.findMainTreeId() === 22);
  t('原暂存件仍留在暂存区，没有互换', f.stashIdsInOrder().join(',') === '12');

  // Exactly one root may be unflagged, or the answer depends on id order again.
  const unflagged = Object.keys(ns).filter(k => !ns[k].isStashRoot && !ns[k].isLeaf && ns[k].parentId === null);
  t('任何时刻只有一个未标记的根', unflagged.length === 1);
}

// --- one rule for which root is the main tree ------------------------------
// render, stashIdsInOrder and findMainTreeId all answer the same question, and
// the third of them did not skip holding-area roots. A piece sent to the
// holding area was therefore drawn in the pane, counted as a holding-area item,
// and reported as the main tree at the same time — so Shift+M found that the
// piece it meant to merge and the tree it meant to merge into were one node,
// refused, and explained itself.
{
  const body = grab('getRootIds') + grab('findMainTreeId') + grab('stashIdsInOrder') +
               grab('stashNodeForQuickMerge');
  const mk = (ns, sel) => new Function('nodes', 'selectedIds',
    body + '\nreturn {findMainTreeId:findMainTreeId,stashIdsInOrder:stashIdsInOrder,' +
    'stashNodeForQuickMerge:stashNodeForQuickMerge};')(ns, sel || []);

  // The reported state: a DP sent to the holding area, a T-bar on the canvas.
  const ns = {
    10: { id: 10, label: 'DP', parentId: null, children: [], isLeaf: false, isStashRoot: true },
    12: { id: 12, label: "T'", parentId: null, children: [], isLeaf: false }
  };
  const f = mk(ns);
  t('主树跳过暂存区的根', f.findMainTreeId() === 12);
  t('暂存件与主树不是同一个节点', f.stashNodeForQuickMerge() !== f.findMainTreeId());
  t('Shift+M 取得到那个暂存件', f.stashNodeForQuickMerge() === 10);

  // A lone leaf on the canvas is something to merge into; one deliberately put
  // in the holding area is not.
  const solo = { 5: { id: 5, label: 'T', parentId: null, children: [], isLeaf: true } };
  t('画布上只有一个叶子时，它就是主树', mk(solo).findMainTreeId() === 5);
  const soloStashed = { 5: { id: 5, label: 'T', parentId: null, children: [], isLeaf: true, isStashRoot: true } };
  t('被放进暂存区的孤叶不算主树', mk(soloStashed).findMainTreeId() === null);
}

// --- which branch Shift+M takes --------------------------------------------
// The risk in this shortcut is not what it does but WHEN it does it: three
// behaviours now share one key. The selection used to be ignored entirely when
// it pointed inside the tree, so selecting a node and pressing this merged
// holding-area piece 1 instead.
{
  const body = grab('getRootIds') + grab('getRoot') + grab('findMainTreeId') +
               grab('stashIdsInOrder') + grab('stashNodeForQuickMerge');
  const decide = (ns, sel) => {
    const f = new Function('nodes', 'selectedIds',
      body + '\nreturn {findMainTreeId:findMainTreeId,getRoot:getRoot,' +
      'stashNodeForQuickMerge:stashNodeForQuickMerge};')(ns, sel);
    const mainId = f.findMainTreeId();
    if (mainId !== null && sel.length === 1) {
      const s2 = ns[sel[0]], r = s2 ? f.getRoot(s2.id) : null;
      if (r && r.id === mainId) return s2.id === mainId ? 'root-itself' : 'internal';
    }
    if (mainId === null) return 'join-two';
    const st = f.stashNodeForQuickMerge();
    return (st === null || st === mainId) ? 'unavailable' : 'from-stash';
  };
  const scene = () => ({
    10: { id: 10, label: 'DP', parentId: null, children: [], isLeaf: false, isStashRoot: true },
    12: { id: 12, label: "T'", parentId: null, children: [3, 11], isLeaf: false },
    3:  { id: 3,  label: 'VP', parentId: 12, children: [2], isLeaf: false },
    2:  { id: 2,  label: 'V',  parentId: 3,  children: [], isLeaf: true },
    11: { id: 11, label: 'T',  parentId: 12, children: [], isLeaf: true }
  });

  t('选中树内的节点 → 内部合并', decide(scene(), [3]) === 'internal');
  t('选中树内的叶子也算', decide(scene(), [2]) === 'internal');
  // Merging the root with itself is not a thing; saying so beats doing nothing.
  t('选中树根 → 提示，不静默', decide(scene(), [12]) === 'root-itself');
  // Internal merge wins over the holding area, which is what having selected
  // something in the tree means.
  t('内部合并优先于暂存区', decide(scene(), [3]) !== 'from-stash');
  t('没有选中 → 仍然并入暂存区 1 号', decide(scene(), []) === 'from-stash');
  t('选中暂存区的部件 → 走暂存区那条', decide(scene(), [10]) === 'from-stash');
  // Two selected is what plain M is for; this must not hijack it.
  t('选中两个时不走内部合并', decide(scene(), [3, 2]) !== 'internal');

  const empty = {
    10: { id: 10, label: 'DP', parentId: null, children: [], isLeaf: false, isStashRoot: true },
    11: { id: 11, label: 'T',  parentId: null, children: [], isLeaf: true,  isStashRoot: true }
  };
  t('画布为空时仍然合并暂存区两件', decide(empty, []) === 'join-two');
}

// --- the label the merge popup proposes ------------------------------------
// suggestProjectLabel keeps the markup of the label it was given, so an
// italicised head proposes an italicised bar level. The candidate buttons
// escaped that markup, so a reader who had italicised v was offered the literal
// string back — which reads as the prediction being broken rather than as a
// display fault.
{
  const sug = new Function('projectionMode',
    ['plainLabelOf', 'stripZeroMarks', 'barLevelOfLabel', 'suggestProjectLabel'].map(grab).join('\n') +
    '\nreturn suggestProjectLabel;')('xbar');
  t('斜体的中心语提议斜体的 bar 层', sug('<i>v</i>') === "<i>v</i>'");
  t('再一步提议斜体的短语层', sug("<i>v</i>'") === '<i>v</i>P');
  t('不带格式的标签不受影响', sug('V') === "V'" && sug("T'") === 'TP');

  // Rendered, not escaped — but through the sanitiser, which is what decides
  // what may appear in a label anywhere else.
  const san = new Function(['richColorOf', 'sanitizeRichHtml'].map(grab).join('\n') +
    '\nreturn sanitizeRichHtml;')();
  t('候选保留斜体', san("<i>v</i>'") === "<i>v</i>'");
  t('候选不会成为注入口',
    san('<img src=x onerror=alert(1)>') === '' &&
    san('<script>bad()<\/script>v').indexOf('script') < 0);
}

// --- deleting from the holding area ----------------------------------------
// The delete button asked findMainTreeId whether the node was the main tree.
// That function has a fallback treating a lone root as the tree even when it is
// a leaf, so that Shift+M has something to merge into on an empty canvas —
// while render never promotes a leaf. A single new leaf was therefore drawn in
// the holding area and reported as the main tree at the same time, and its
// cross did nothing at all.
{
  const body = grab('getRootIds') + grab('findMainTreeId') + grab('stashIdsInOrder') +
               grab('_deleteStashSubtreeRaw');
  const del = (ns, id) => {
    const sel = [], meta = {};
    const f = new Function('nodes', 'selectedIds', 'movementMeta',
      body + '\nreturn _deleteStashSubtreeRaw;')(ns, sel, meta);
    let ok = false;
    try { ok = f(id); } catch (e) { ok = 'threw: ' + e.message; }
    return { ok: ok, left: Object.keys(ns).join(',') };
  };

  const lone = () => ({ 1: { id: 1, label: 'T', parentId: null, children: [], isLeaf: true } });
  const r1 = del(lone(), 1);
  t('暂存区只有一个新建叶子时，删得掉', r1.ok === true && r1.left === '');

  const flagged = { 1: { id: 1, label: 'T', parentId: null, children: [], isLeaf: true, isStashRoot: true } };
  t('带暂存标记的孤叶同样删得掉', del(flagged, 1).ok === true);

  const pair = () => ({
    1: { id: 1, label: 'DP', parentId: null, children: [], isLeaf: false, isStashRoot: true },
    2: { id: 2, label: 'VP', parentId: null, children: [], isLeaf: false }
  });
  const r3 = del(pair(), 1);
  t('画布有树时，暂存件删得掉', r3.ok === true && r3.left === '2');
  // The guard still has to refuse the canvas tree — that is what it is for.
  const r4 = del(pair(), 2);
  t('画布上的树仍然删不掉', r4.ok === false && r4.left === '1,2');
}

// --- a chain setting must survive being stored ----------------------------
// getMovementMeta is a WHITELIST: it picks each field out of the stored entry
// and validates it, so a field written but not listed there is silently dropped
// on the way back. The chain colour was stored and then rebuilt away, so the
// line never changed and the popup reopened with nothing selected — and every
// wiring assertion passed, because the code that reads it and the code that
// writes it were both present and correct.
{
  const defs = S.match(/var arrowDefaults = \{[\s\S]*?\};/)[0];
  const consts = ['ARROW_SHAPES', 'ARROW_LINE_STYLES', 'ARROW_HEADS']
    .map(n => S.match(new RegExp('var ' + n + ' = \\[[^\\]]*\\];'))[0]).join('\n');
  const get = new Function('movementMeta',
    defs + consts + grab('normalizeHexColor') + grab('getMovementMeta') +
    '\nreturn getMovementMeta;');

  const mm = { i: { color: '#b5471f' }, j: { color: 'bogus' }, k: {} };
  const g = get(mm);
  t('链色存得住、读得回', g('i').color === '#b5471f');
  t('非法的颜色值被拒', g('j').color === null);
  t('没设过颜色的链答 null', g('k').color === null);

  // The other per-chain settings must not have been disturbed by adding it.
  const mm2 = { i: { lineWidth: 2.4, arrowHead: 'dot', label: 'Move' } };
  const g2 = get(mm2);
  t('其余逐链设置照旧',
    g2('i').lineWidth === 2.4 && g2('i').arrowHead === 'dot' && g2('i').label === 'Move');
}

// --- one chain, several hops, styled apart ---------------------------------
// A successive-cyclic chain is several movements. The curve handle has been
// per hop since it was written, keyed by the id of the link's lower endpoint;
// everything else followed the whole chain, which was an inconsistency rather
// than a decision — a reader could bend one hop away from the other but not
// colour it differently.
{
  const defs = S.match(/var arrowDefaults = \{[\s\S]*?\};/)[0];
  const consts = ['ARROW_SHAPES', 'ARROW_LINE_STYLES', 'ARROW_HEADS']
    .map(n => S.match(new RegExp('var ' + n + ' = \\[[^\\]]*\\];'))[0]).join('\n');
  const body = defs + consts + grab('normalizeHexColor') + grab('getMovementMeta') +
               grab('getLinkMeta') + grab('setLinkMeta') + grab('setChainMeta');
  const mm = {};
  const f = new Function('movementMeta', 'render',
    body + '\nreturn {getLinkMeta:getLinkMeta,setLinkMeta:setLinkMeta,' +
    'setChainMeta:setChainMeta,getMovementMeta:getMovementMeta};')(mm, function () {});

  f.setLinkMeta('i', '10', 'color', '#b5471f');
  f.setLinkMeta('i', '20', 'color', '#205070');
  t('同一条链的两段可以有不同的颜色',
    f.getLinkMeta('i', '10').color === '#b5471f' &&
    f.getLinkMeta('i', '20').color === '#205070');
  // Writing a hop must not write the chain, or applying to the chain later
  // would have nothing to distinguish.
  t('写某一段不会污染链级设置', f.getMovementMeta('i').color === null);

  f.setLinkMeta('i', '10', 'lineStyle', 'dashed');
  t('线型也逐段',
    f.getLinkMeta('i', '10').lineStyle === 'dashed' &&
    f.getLinkMeta('i', '20').lineStyle === 'solid');

  // Applying to the chain has to clear the per-hop overrides of THAT field, or
  // the hop that had one would ignore what was just asked for.
  f.setChainMeta('i', 'color', '#3c6e47');
  t('应用到本链后两段一致',
    f.getLinkMeta('i', '10').color === '#3c6e47' &&
    f.getLinkMeta('i', '20').color === '#3c6e47');
  // And only that field: the hop keeps everything else it was given.
  t('应用到本链只统一被应用的那一项',
    f.getLinkMeta('i', '10').lineStyle === 'dashed');

  // A hop with nothing of its own reads the chain, which is every existing file.
  t('没有逐段设置的链照旧读链级值',
    f.getLinkMeta('j', '99').lineStyle === f.getMovementMeta('j').lineStyle);
}

// --- formatting that existed before must be unharmed -----------------------
// 700, not "bold" — the first version of this expected the word and was wrong
// about the code, not the other way round.
t('粗体仍然存活', /font-weight="700"/.test(chain('<b>NP</b>')));
t('上标仍然存活', /baseline-shift|dy=/.test(chain('NP<sup>i</sup>')));

console.log('\n富文本链检查：通过 ' + ok + '，失败 ' + bad);
process.exit(bad === 0 ? 0 : 1);
