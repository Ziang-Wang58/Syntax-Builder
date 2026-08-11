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
const file = process.argv[2] || path.join(__dirname, '..', 'syntax_builder.html');
const S = fs.readFileSync(file, 'utf8');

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
t('四套皮肤都定义了域色（找到 ' + skins.length + ' 套）', skins.length === 4);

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

console.log('\n域底纹检查：通过 ' + ok + '，失败 ' + bad);
process.exit(bad === 0 ? 0 : 1);
