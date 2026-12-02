// Domain shade gate.
//
// The shaded binding domain is drawn with ONE opacity for every skin, which
// only works because the dark skin is given a colour it can carry. At the paper
// blue a filled region on the dark canvas comes out around 1.06 contrast — that
// is invisible — and raising the opacity instead would make the light skins
// heavy enough to compete with the text.
//
// So the promise is not "0.11" but "visible on every skin without shouting",
// and that is arithmetic. This re-derives it rather than trusting the numbers
// to have stayed true.

const fs = require('fs');
const path = require('path');
const file = process.argv[2] || path.join(__dirname, '..', 'index.html');
const S = require('./srcprep.js').loadSource(file);

let ok = 0, bad = 0;
function t(name, cond) {
  if (cond) { ok++; console.log('  通过  ' + name); }
  else { bad++; console.log('  失败  ' + name); }
}

function srgb(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
function hex(h) { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
function lum(h) { const c = hex(h).map(srgb); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
function ratio(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
function over(fg, a, bg) {
  const f = hex(fg), b = hex(bg);
  return '#' + [0, 1, 2].map(i => Math.round(f[i] * a + b[i] * (1 - a))
    .toString(16).padStart(2, '0')).join('');
}

// The opacity actually used, read from the source rather than assumed.
const om = S.match(/fill-opacity="([\d.]+)"[\s\S]{0,120}stroke-opacity/);
const opacity = om ? parseFloat(om[1]) : null;
t('取得到填充不透明度', opacity !== null);

// Each skin's canvas colour and the tint it was given.
const skins = [];
const re = /'--bg-canvas':\s*'(#[0-9A-Fa-f]{6})'[\s\S]{0,700}?'--domain-tint':\s*'(#[0-9A-Fa-f]{6})'/g;
let m;
while ((m = re.exec(S)) !== null) skins.push({ bg: m[1], tint: m[2] });
// Every skin, however many there are. Written as a count of four it went red
// the moment two style skins were added — and the thing worth checking was
// never the number but that no skin is missing its tint.
t('每套皮肤都定义了域色（找到 ' + skins.length + ' 套）', skins.length >= 4);

if (opacity !== null && skins.length) {
  let tooFaint = null, tooHeavy = null;
  skins.forEach(s => {
    const filled = over(s.tint, opacity, s.bg);
    const r = ratio(filled, s.bg);
    // Visible: a plane a reader can see is there at all.
    if (r < 1.15 && (tooFaint === null || r < tooFaint[0])) tooFaint = [r, s.bg, s.tint];
    // Quiet: not so strong that it competes with the text drawn over it.
    if (r > 1.45 && (tooHeavy === null || r > tooHeavy[0])) tooHeavy = [r, s.bg, s.tint];
  });
  t('每套皮肤下都看得见（≥1.15）' +
    (tooFaint ? '（' + tooFaint[1] + ' 只有 ' + tooFaint[0].toFixed(2) + '）' : ''),
    tooFaint === null);
  t('也没有重到压过文字（≤1.45）' +
    (tooHeavy ? '（' + tooHeavy[1] + ' 达 ' + tooHeavy[0].toFixed(2) + '）' : ''),
    tooHeavy === null);

  // The text drawn inside the region must still be readable over it.
  let unread = null;
  skins.forEach(s => {
    const inkM = S.match(new RegExp("'--bg-canvas':\\s*'" + s.bg + "'[\\s\\S]{0,700}?'--ink':\\s*'(#[0-9A-Fa-f]{6})'"));
    if (!inkM) return;
    const filled = over(s.tint, opacity, s.bg);
    const r = ratio(inkM[1], filled);
    if (r < 4.5 && (unread === null || r < unread[0])) unread = [r, s.bg];
  });
  t('底纹之上的树仍然清晰（≥4.5）' +
    (unread ? '（' + unread[1] + ' 只有 ' + unread[0].toFixed(2) + '）' : ''),
    unread === null);
}

// The fill must carry the region, not the border — that is the whole change.
const fo = S.match(/fill-opacity="([\d.]+)"/);
const so = S.match(/stroke-opacity="([\d.]+)"/);
t('面比边框重，域靠面读而不是靠轮廓',
  !!fo && !!so && parseFloat(fo[1]) > 0 && parseFloat(so[1]) < 0.4);

// Colour comes from the skin, never written into the drawing code.
t('域色取自皮肤变量，不写死',
  /fill="' \+ screenDomainTint \+ '"/.test(S) &&
  !/fill="rgba\(37,64,168/.test(S));


// ============================================================
// EVERY SKIN CARRIES ITS TEXT
// ------------------------------------------------------------
// A skin is a palette AND, since the styles were merged into the same list, a
// set of shapes. What must not vary is whether the words can be read. This
// re-derives that per skin rather than trusting whoever mixed the colours.
//
// --ink-faint is EXEMPT and the exemption is honest: three of the original
// skins sit between 2.8 and 3.3 against the canvas, below the 4.5 wanted of
// body text. It is used for hints and disabled captions rather than for
// anything a reader must make out, and tightening it now would change the look
// of skins nobody complained about. Recorded here so it is a known debt and
// not an oversight.
{
  const themesSrc = S.slice(S.indexOf('var THEMES = ['), S.indexOf('\n  ];', S.indexOf('var THEMES = [')));
  const keys = [];
  const re2 = /key: '([a-z0-9]+)'/g;
  let m2;
  while ((m2 = re2.exec(themesSrc)) !== null) keys.push([m2[1], m2.index]);

  let worst = null;
  keys.forEach(function (kv, n) {
    const end = (n + 1 < keys.length) ? keys[n + 1][1] : themesSrc.length;
    const seg = themesSrc.slice(kv[1], end);
    const vars = {};
    const re3 = /'(--[a-z-]+)':\s*'(#[0-9A-Fa-f]{6})'/g;
    let m3;
    while ((m3 = re3.exec(seg)) !== null) vars[m3[1]] = m3[2];
    if (!vars['--ink'] || !vars['--bg-canvas']) return;
    [['--ink', 7], ['--ink-soft', 4.5], ['--accent', 4.5]].forEach(function (pair) {
      if (!vars[pair[0]]) return;
      const r = ratio(vars[pair[0]], vars['--bg-canvas']);
      if (r < pair[1] && (worst === null || r < worst[0])) worst = [r, kv[0], pair[0]];
    });
  });
  t('每套皮肤的正文与强调色都读得清' +
    (worst ? '（' + worst[1] + ' 的 ' + worst[2] + ' 只有 ' + worst[0].toFixed(2) + '）' : ''),
    keys.length >= 6 && worst === null);
}


// ============================================================
// A STYLE SKIN MUST DIFFER IN MORE THAN COLOUR
// ------------------------------------------------------------
// The first attempt at Swiss and Brutalist changed the hues and two pixels of
// corner radius, and the author said, correctly, that it was not worth having.
// A style lives in the weight of the rules, whether the shadow is a blur or a
// hard offset, how heavy the labels sit and what the chrome is set in. This
// requires those to actually differ, so a future skin cannot be a recolour
// wearing a style name.
{
  const themesSrc = S.slice(S.indexOf('var THEMES = ['), S.indexOf('\n  ];', S.indexOf('var THEMES = [')));
  // [a-z0-9], not [a-z]: the y2k skin has a digit in its key and was invisible
  // to every check here — not failing them, absent from them. A skin that no
  // assertion can see is worse than one that fails, since nothing says so.
  const keys = [];
  const re4 = /key: '([a-z0-9]+)'/g;
  let m4;
  while ((m4 = re4.exec(themesSrc)) !== null) keys.push([m4[1], m4.index]);
  const varsOf = function (name) {
    const n = keys.findIndex(function (k) { return k[0] === name; });
    if (n < 0) return null;
    const end = (n + 1 < keys.length) ? keys[n + 1][1] : themesSrc.length;
    const seg = themesSrc.slice(keys[n][1], end);
    const out = {};
    // A value may itself contain the OTHER quote — '--ui-sans': "'Inter', ..."
    // is the ordinary case — so the class must exclude only the delimiter that
    // opened it. Written as [^"']+ it stopped at the first inner apostrophe and
    // returned undefined, and the style-difference check then counted a genuine
    // difference as no difference at all.
    const re5 = /'(--[a-z-]+)':\s*(?:"([^"]*)"|'([^']*)')/g;
    let m5;
    while ((m5 = re5.exec(seg)) !== null) out[m5[1]] = (m5[2] !== undefined) ? m5[2] : m5[3];
    return out;
  };
  // A COUNT OF DIFFERING AXES CANNOT CATCH EVERYTHING. Taking the capsule off
  // the y2k skin left it at five of nine, still over the bar, while removing
  // the one thing that makes it recognisable. Where a skin has a defining
  // property, name it: a threshold measures how MUCH a skin differs, not
  // whether it still is what it claims to be.
  const SIGNATURE = {
    y2k: ['--r-control', '999px', '胶囊圆角'],
    // Matched on the SHAPE of the value, not the number in it: a hard shadow is
    // one with no blur radius, whatever its offset. Pinned to 3px it went red
    // when the offset was brought down to 2 to match the border width, which is
    // a refinement of the signature rather than a loss of it.
    brutal: ['--shadow-panel', '0 var(--ink)', '硬投影'],
    terminal: ['--ui-sans', 'mono', '等宽界面'],
    swiss: ['--shadow-panel', 'none', '无阴影'],
    editorial: ['--ui-display', 'Fraunces', '衬线标题'],
    // Minimalism removes what does not help you read or act, and the dot grid
    // behind the canvas is texture doing neither. Turned off by making the dot
    // colour transparent rather than by changing the CSS, so every other skin
    // keeps its grid.
    plain: ['--canvas-dot', 'transparent', '无点阵画布'],
    // The dual shadow IS the style: a light from one side and a shade from the
    // other, which is what makes a surface read as pressed out of the ground
    // rather than laid on it. A single shadow would leave it an ordinary panel
    // in a blue-grey palette.
    neumorph: ['--shadow-panel', 'rgba(255,255,255', '双阴影'],
    // Three solid rings drawing back from the edge with no blur — the setback
    // of a tower rather than a cast shadow. A blurred shadow here would make it
    // an ordinary dark panel wearing gold, which the style guidance warns is
    // precisely not this style.
    deco: ['--shadow-panel', '0 0 0 1px', '阶梯轮廓']
  };

  // And the radiating ground, which is why the canvas pattern had to become a
  // token rather than only its colour.
  {
    const v = varsOf('deco');
    if (v) t('风格皮肤 deco 保有它的标志：放射纹样',
      /conic-gradient/.test(String(v['--canvas-pattern'] || '')));
  }

  // AN ACTIVE CONTROL IS PRESSED IN, NOT INVERTED, under this style. Every skin
  // said the same thing before — ink behind, paper in front — which is a good
  // convention and the wrong one for a language built out of light and depth.
  // Required to be an inset shadow here and NOT one anywhere else, since a
  // pressed look on a flat skin would read as a rendering fault.
  {
    const n = varsOf('neumorph');
    t('新拟态的开启态是凹陷',
      !!n && /inset/.test(String(n['--active-shadow'] || '')));
    // AN INSET SHADOW IS NOT NECESSARILY A PRESSED LOOK. Several skins use one
    // to draw a rule inside the edge of a control — swiss underlines the active
    // item, editorial does the same more faintly — and that is a flat mark, not
    // depth. What makes a control look pressed is a BLUR: light falling into a
    // recess. Matching the word `inset` reported the underline as a sunken
    // button, which is a different thing entirely.
    const looksPressed = function (val) {
      const v = String(val || '');
      if (!/inset/.test(v)) return false;
      return /inset[^,]*\s\d+(\.\d+)?px\s+\d+(\.\d+)?px\s+[1-9]/.test(v);
    };
    const wrong = keys.map(function (kv) { return kv[0]; })
      .filter(function (name) {
        if (name === 'neumorph') return false;
        const v = varsOf(name);
        return v && looksPressed(v['--active-shadow']);
      });
    t('其余皮肤的开启态不凹陷' + (wrong.length ? '（' + wrong[0] + ' 凹了）' : ''),
      wrong.length === 0);

    // PRESSING IS NOT THE SAME AS BEING ON. A two-value switch — the merge-side
    // control is always on one side or the other — has no off state to show, so
    // what it wants is feedback while the finger is down. Flat skins nudge it;
    // this one sinks it, since in a language made of depth that is what a press
    // is. Every skin must say which, so a new one cannot arrive with no
    // feedback at all.
    const noPress = keys.map(function (kv) { return kv[0]; }).filter(function (name) {
      const v = varsOf(name);
      return !v || (!v['--press-transform'] && !v['--press-shadow']);
    });
    t('每套皮肤都写明了按下的反馈' + (noPress.length ? '（' + noPress[0] + ' 没写）' : ''),
      noPress.length === 0);
    t('新拟态按下时是凹陷而非位移',
      !!n && /inset/.test(String(n['--press-shadow'] || '')) &&
      String(n['--press-transform']) === 'none');
  }
  // The console skin is defined by LAYERING rather than by any one value: its
  // depth comes from each surface sitting a step above the one behind it, which
  // is why it can carry no panel shadow at all. Flatten the layers and it stops
  // being that style, so the check is that the three greys are distinct and in
  // order rather than that some token equals a string.
  {
    const v = varsOf('console');
    if (v) {
      const lum2 = function (h) { return lum(h); };
      // A LAYER MAY BE A GRADIENT, so take the first colour stop as its value.
      // Written to read a bare hex, this reported the layering as broken the
      // moment the surfaces were given gradients — the layering was intact and
      // the parser was not. Whichever end is first is the one that meets the
      // layer behind it, which is the comparison that matters.
      const firstColour = function (x) {
        const m = String(x || '').match(/#[0-9A-Fa-f]{6}/);
        return m ? m[0] : null;
      };
      const bg = firstColour(v['--bg']), canvas = firstColour(v['--bg-canvas']),
            surface = firstColour(v['--surface']);
      const ok = bg && canvas && surface &&
        lum2(bg) < lum2(canvas) && lum2(canvas) < lum2(surface);
      t('风格皮肤 console 保有它的标志：分层灰度', !!ok);
    }
  }
  Object.keys(SIGNATURE).forEach(function (name) {
    const v = varsOf(name);
    if (!v) return;
    const spec = SIGNATURE[name];
    const got = String(v[spec[0]] || '');
    t('风格皮肤 ' + name + ' 保有它的标志：' + spec[2],
      got.indexOf(spec[1]) >= 0);
  });

  // THE WORDMARK IS THE ONE PIECE OF THE INTERFACE WITH A VOICE. Its face and
  // size followed the skin already; the slant, weight, tracking and case did
  // not, so every skin wore the same italic whether or not italic suited it —
  // a console labels its build upright, a brutalist one shouts in caps, and a
  // magazine is the only place the italic genuinely belongs.
  //
  // Required of every skin, so a new one cannot inherit an italic by saying
  // nothing, which is how this went unnoticed for ten of them.
  {
    const missing = keys.map(function (kv) { return kv[0]; }).filter(function (name) {
      const v = varsOf(name);
      return !v || !v['--brand-style'] || !v['--brand-weight'] ||
             v['--brand-track'] === undefined || !v['--brand-case'];
    });
    t('每套皮肤都写明了软件名的字形与字重' +
      (missing.length ? '（' + missing[0] + ' 没写）' : ''), missing.length === 0);
    // And they are not all the same: a token nobody varies is a constant with
    // extra steps.
    const styles = new Set(keys.map(function (kv) {
      const v = varsOf(kv[0]); return v ? v['--brand-style'] + '/' + v['--brand-case'] : '';
    }));
    t('软件名的写法确实因皮肤而异（' + styles.size + ' 种）', styles.size >= 3);
  }

  // PAPER is the baseline, not plain. plain was the reference while it was the
  // neutral colour scheme; now that it is a style in its own right, comparing
  // it against itself scored it zero out of nine. The default skin is the right
  // thing for a style to be measured against.
  // HOW FAST A CONTROL ANSWERS is felt rather than seen, and was one number for
  // every skin. A brutalist interface should snap — no duration at all, the
  // state is simply the other one now — and a neumorphic surface should take
  // its time, because a soft material does.
  {
    const eases = new Set(keys.map(function (kv) {
      const v = varsOf(kv[0]); return v ? String(v['--ease-control']) : '';
    }));
    t('控件反馈的节奏因皮肤而异（' + eases.size + ' 种）', eases.size >= 5);
    const instant = ['brutal', 'terminal'].filter(function (n) {
      const v = varsOf(n);
      return v && /^0s/.test(String(v['--ease-control'] || ''));
    });
    t('粗野与终端是瞬时的', instant.length === 2);
  }

  // THE HELP DOCUMENT is the only extended prose in the program and the place a
  // reader spends longest inside a style, and it was set identically under all
  // of them. A magazine opens its text out; a terminal sets it tight.
  {
    const settings = new Set(keys.map(function (kv) {
      const v = varsOf(kv[0]);
      return v ? String(v['--doc-size']) + '/' + String(v['--doc-leading']) : '';
    }));
    t('帮助文档的版式因皮肤而异（' + settings.size + ' 种）', settings.size >= 5);
    // Legibility is not a style: the accessibility skin sets the largest text.
    const c = varsOf('contrast'), t2 = varsOf('terminal');
    // THE READING FACE IS SEPARATE FROM THE CHROME FACE, and has to be: the
    // brutalist skin sets its interface in a display weight, and a page of
    // prose in Arial Black is exhausting. Most skins point it at the chrome
    // face and say nothing more.
    // The accent doubles as the link colour in dialogs, so it has to clear the
    // reading threshold and not merely be visible as a highlight.
    let dimLink = null;
    keys.forEach(function (kv) {
      const v2 = varsOf(kv[0]);
      if (!v2 || !v2['--accent'] || !v2['--bg-canvas']) return;
      const r = ratio(v2['--accent'], v2['--bg-canvas']);
      if (r < 4.5 && (dimLink === null || r < dimLink[0])) dimLink = [r, kv[0]];
    });
    t('每套皮肤的链接色都读得清' +
      (dimLink ? '（' + dimLink[1] + ' 只有 ' + dimLink[0].toFixed(2) + '）' : ''),
      dimLink === null);

    const brut = varsOf('brutal');
    t('粗野的正文不用它的标题字',
      !!brut && !/Arial Black/.test(String(brut['--doc-face'] || '')));
    const ed = varsOf('editorial');
    t('杂志的正文用衬线',
      !!ed && /Georgia|serif/.test(String(ed['--doc-face'] || '')));

    t('高对比的正文最大，终端最紧',
      !!c && !!t2 && parseFloat(c['--doc-size']) >= 15 && parseFloat(t2['--doc-size']) <= 13);
  }

  const plain = varsOf('paper');
  // Every skin whose name is not one of the four original colour schemes is a
  // STYLE and must earn that by differing in more than hue. Listed by exclusion
  // rather than by name, so a skin added later cannot slip past this the way
  // terminal did when the list said only swiss and brutal.
  // plain became a STYLE at v258c — it was renamed Minimal, given a real accent
  // instead of a grey one, had its dot grid removed and its radii opened up —
  // so it belongs under the same requirement as the rest rather than exempt
  // from it. Leaving it on this list would have been using the exemption to
  // avoid the check, which is the thing the check exists to prevent.
  const colourOnly = ['paper', 'dark', 'contrast'];
  keys.map(function (kv) { return kv[0]; })
      .filter(function (n) { return colourOnly.indexOf(n) < 0; })
      .forEach(function (name) {
    const v = varsOf(name);
    if (!v || !plain) { t('风格皮肤 ' + name + ' 存在', false); return; }
    // Seven properties, not four. --ui-sans alone was too narrow a test of
    // typography: the editorial skin deliberately keeps the BODY face and
    // changes only the display face, which is the whole of what a serif-heading
    // style does, and would have scored as unchanged on that axis.
    // Radius belongs on this list. Removing the capsule from the y2k skin — the
    // single most characteristic thing about it — left the check still passing,
    // because the axes named typography and weight but not shape.
    const AXES = ['--bd-line', '--shadow-panel', '--fw-label', '--ui-sans',
                  '--ui-display', '--fs-display', '--label-track',
                  '--r-control', '--r-surface'];
    const differs = AXES
      .filter(function (k) { return v[k] && plain[k] && v[k] !== plain[k]; });
    // Five of nine, not three. Three was set when there were four axes and is
    // now a third of the list — low enough that a skin could drop its most
    // characteristic property and still pass, which is what happened when the
    // capsule was taken off y2k as a test. The five skins here sit between six
    // and eight, so the bar is where they already are rather than an aspiration.
    t('风格皮肤 ' + name + ' 在颜色之外也有区别（' + differs.length + '/' + AXES.length + ' 项）',
      differs.length >= 5);
  });

  // The tree is NOT part of a style. Its serif, its line weight and its
  // spacing belong to the figure; a reader switching skins must not find the
  // diagram they are drawing has changed shape underneath them.
  const treeTokens = ['--tree-serif', '--tree-line-width', '--tree-gap'];
  const leaked = treeTokens.filter(function (k) {
    const vals = keys.map(function (kv) { const v = varsOf(kv[0]); return v ? v[k] : null; })
      .filter(function (x) { return x !== null && x !== undefined; });
    return vals.length > 1 && new Set(vals).size > 1;
  });
  t('树的字体与线宽不随皮肤改变' + (leaked.length ? '（' + leaked[0] + ' 变了）' : ''),
    leaked.length === 0);
}


// ============================================================
// THE NODE COLOURS MUST READ ON EVERY CANVAS
// ------------------------------------------------------------
// The six colours a reader can give a node were one fixed set of dark inks:
// right on paper and unreadable on the four dark skins, where five of the six
// sat between 1.2 and 3.6. Someone who coloured a node and then changed skin
// found it had vanished. There are two sets now, the same six hues in a dark
// and a light rendering, chosen by the luminance of the canvas rather than by a
// list of skin names — so a skin added later is covered without being listed.
{
  const lightSet = (S.match(/var NODE_COLORS_LIGHT = \[([^\]]+)\]/) || [])[1];
  const darkSet = (S.match(/var NODE_COLORS_DARK\s*= \[([^\]]+)\]/) || [])[1];
  const parse = function (x) { return (String(x || '').match(/#[0-9A-Fa-f]{6}/g) || []); };
  const L = parse(lightSet), D = parse(darkSet);
  t('两套节点色板都取得到且各六色', L.length === 6 && D.length === 6);

  const themesSrc2 = S.slice(S.indexOf('var THEMES = ['), S.indexOf('\n  ];', S.indexOf('var THEMES = [')));
  const ks = [];
  const reK = /key: '([a-z0-9]+)'/g;
  let mk;
  while ((mk = reK.exec(themesSrc2)) !== null) ks.push([mk[1], mk.index]);

  let worstSkin = null;
  ks.forEach(function (kv, n) {
    const end = (n + 1 < ks.length) ? ks[n + 1][1] : themesSrc2.length;
    const seg = themesSrc2.slice(kv[1], end);
    const bgM = seg.match(/'--bg-canvas':\s*'(#[0-9A-Fa-f]{6})'/);
    if (!bgM) return;
    const bg = bgM[1];
    const pal = (lum(bg) < 0.25) ? D : L;
    pal.forEach(function (c) {
      const r = ratio(c, bg);
      if (r < 4.5 && (worstSkin === null || r < worstSkin[0])) worstSkin = [r, kv[0], c];
    });
  });
  t('每套皮肤上六个节点色都读得清' +
    (worstSkin ? '（' + worstSkin[1] + ' 的 ' + worstSkin[2] + ' 只有 ' + worstSkin[0].toFixed(2) + '）' : ''),
    worstSkin === null);
}


// ============================================================
// EVERY WEIGHT A SKIN ASKS FOR MUST BE PRESENT
// ------------------------------------------------------------
// A weight that is not in the font request does not fail visibly. The browser
// SYNTHESISES it — thickening a lighter face by its own arithmetic — and the
// arithmetic differs between browsers and platforms, so the same file comes out
// at two different weights in two places. That is how the wordmark ended up
// looking different locally and on the deployed copy: the skins ask for 400,
// 500, 600, 700 and 800, and only 400 and 500 were being fetched.
// From v297c the fonts are bundled, so the weights are read from the
// @font-face rules themselves: a weight is present when EVERY Inter rule (one
// per character subset) covers it, single weight or variable range.
{
  const interFaces = (S.match(/@font-face\s*\{[^}]*\}/g) || []).filter(function (f) {
    return /font-family:\s*'Inter'/.test(f);
  }).map(function (f) {
    const w = ((f.match(/font-weight:\s*([0-9 ]+);/) || [])[1] || '').trim().split(/\s+/).map(Number);
    return [w[0], w.length > 1 ? w[1] : w[0]];
  });
  const have = { has: function (w) {
    const n = Number(w);
    return interFaces.length > 0 && interFaces.every(function (r) { return r[0] <= n && n <= r[1]; });
  } };
  const themesSrc3 = S.slice(S.indexOf('var THEMES = ['), S.indexOf('\n  ];', S.indexOf('var THEMES = [')));
  const want = new Set();
  ['--brand-weight', '--fw-label', '--fw-strong'].forEach(function (k) {
    const re6 = new RegExp("'" + k + "':\\s*'([0-9]+)'", 'g');
    let m6;
    while ((m6 = re6.exec(themesSrc3)) !== null) want.add(m6[1]);
  });
  const missing = [...want].filter(function (w) { return !have.has(w); });
  t('皮肤用到的字重都有字体文件提供' +
    (missing.length ? '（缺 ' + missing.join(', ') + '）' : '（' + [...want].sort().join(', ') + '）'),
    want.size > 0 && missing.length === 0);
}

// A HOVER STATE HAS TO STAY READABLE, and none of the thirteen gates could see
// that one did not. The drawer toggles in the node popup are painted by
// `.popup button` — solid ink, inverse label — and a leftover rule turned the
// label to `--ink` on hover while `.popup button:hover` turned the fill to
// `--surface-strong`, which in most skins IS the ink. Every skin: between 1.00
// and 1.91, and 1.00 is the same colour twice. The label vanished under the
// pointer, in all twelve, and the author found it by using the program.
//
// What is pinned is the PAIR the control actually shows when hovered, read out
// of the stylesheet rather than restated here, so changing either half of it
// re-runs the arithmetic instead of quietly passing.
{
  const themesSrcH = S.slice(S.indexOf('var THEMES = ['), S.indexOf('\n  ];', S.indexOf('var THEMES = [')));
  const keysH = [];
  const reH = /key: '([a-z0-9]+)'/g;
  let mH;
  while ((mH = reH.exec(themesSrcH)) !== null) keysH.push([mH[1], mH.index]);

  // The winning declarations for `.popup button.binding-toggle:hover`, taken
  // from the CSS. A rule that stops setting one of them shows up as null and
  // fails below rather than being silently skipped.
  const hoverRule = (S.match(/\.popup button\.binding-toggle:hover \{([\s\S]*?)\}/) || [])[1] || '';
  const tokenOf = function (prop) {
    const m = new RegExp(prop + ':\\s*var\\((--[a-z-]+)\\)').exec(hoverRule);
    return m ? m[1] : null;
  };
  const fillTok = tokenOf('background');
  const inkTok = tokenOf('color');

  let worstH = null, missing = [];
  keysH.forEach(function (kv, n) {
    const end = (n + 1 < keysH.length) ? keysH[n + 1][1] : themesSrcH.length;
    const seg = themesSrcH.slice(keysH[n][1], end);
    const vars = {};
    const re = /'(--[a-z-]+)':\s*'(#[0-9A-Fa-f]{6})'/g;
    let m;
    while ((m = re.exec(seg)) !== null) vars[m[1]] = m[2];
    if (!fillTok || !inkTok) return;
    if (!vars[fillTok] || !vars[inkTok]) { missing.push(kv[0]); return; }
    const r = ratio(vars[inkTok], vars[fillTok]);
    if (worstH === null || r < worstH[0]) worstH = [r, kv[0]];
  });

  t('抽屉开关悬停时文字仍读得出' +
    (fillTok && inkTok
      ? '（最差 ' + (worstH ? worstH[0].toFixed(2) + '，' + worstH[1] : '?') + '）'
      : '（悬停规则没有同时设底色与文字色）') +
    (missing.length ? '；这些皮肤缺 token：' + missing.join('、') : ''),
    !!fillTok && !!inkTok && missing.length === 0 && worstH !== null && worstH[0] >= 4.5);
}

console.log('\n域底纹检查：通过 ' + ok + '，失败 ' + bad);
process.exit(bad === 0 ? 0 : 1);
