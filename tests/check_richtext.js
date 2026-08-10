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

const target = process.argv[2] || path.join(__dirname, '..', 'syntax_builder.html');
const S = fs.readFileSync(target, 'utf8');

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
  const pal = S.match(/var NODE_COLORS = \[[^\]]+\]/)[0];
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

// --- formatting that existed before must be unharmed -----------------------
// 700, not "bold" — the first version of this expected the word and was wrong
// about the code, not the other way round.
t('粗体仍然存活', /font-weight="700"/.test(chain('<b>NP</b>')));
t('上标仍然存活', /baseline-shift|dy=/.test(chain('NP<sup>i</sup>')));

console.log('\n富文本链检查：通过 ' + ok + '，失败 ' + bad);
process.exit(bad === 0 ? 0 : 1);
