// Replicates the call sites the seven gates cannot reach: the menu markup,
// the toggle handler, the pipeline, and the tag/message layer.
const fs=require('fs'),path=require('path');
const target=process.argv[2]||path.join(__dirname,'..','index.html');
const S=require('./srcprep.js').loadSource(target);
let ok=0,bad=0;
function t(name,cond){ if(cond){ok++;console.log('  通过  '+name);} else {bad++;console.log('  失败  '+name);} }

t('菜单渲染读的是 subjacencyCheckEnabled',
  /data-toggle="subjacency-check"[\s\S]{0,200}subjacencyCheckEnabled \? /.test(S));
t('菜单项文案键存在于两语', (S.match(/'menu\.movement\.subjacencyCheck': /g)||[]).length >= 2);
t('局部性分节标题两语', (S.match(/'menu\.movement\.locality\.section': /g)||[]).length >= 2);
// The Locality heading must not name islands. CED is about islands, but ECP and
// Relativized Minimality are not — ECP is the asymmetry INSIDE an island, and
// intervention is not an impenetrable domain at all. A heading that said islands
// would go stale the day the next item lands under it, which is what the
// Binding prefix on the violation notice did (§5.5). The phenomenon belongs on
// the item, where it stays true.
t('Locality 小标题不写死「孤岛」',
  !/'menu\.movement\.locality\.section': '[^']*([Ii]sland|孤岛)/.test(S));
// Written when the four checks sat side by side and each had to say what it
// was for. The heading above them reads `check for islands` now, so a
// parenthesis on each sub-item repeated it three times over.
// What this guards is that a sub-item does not repeat the heading above it —
// three parentheses each saying `island` under a heading that already says
// `check for islands`. It banned every parenthesis, which also banned spelling
// an abbreviation out: CED and ECP are initials, and a reader meeting them for
// the first time has nothing to go on. Full name plus initials is how the
// handout itself introduces them.
t('子项不重复上级标题里的「孤岛」',
  !/'menu\.movement\.(subjacency|ced|ecp|hmc)Check': '[^']*([Ii]sland|孤岛)/.test(S));
t('缩写在菜单里都写出全称',
  /'menu\.movement\.cedCheck': '[^']*\(CED\)'/.test(S) &&
  /'menu\.movement\.ecpCheck': '[^']*\(ECP\)'/.test(S) &&
  /'menu\.movement\.hmcCheck': '[^']*\(HMC\)'/.test(S));
t('点击处理调用 setSubjacencyCheckEnabled',
  /closest\('\[data-toggle="subjacency-check"\]'\)[\s\S]{0,120}setSubjacencyCheckEnabled\(!subjacencyCheckEnabled\)/.test(S));
t('op-check 分支已补 return（否则会连带触发下一分支）',
  /setOpCheckEnabled\(!opCheckEnabled\);\s*\n\s*return;/.test(S));
// THE PREDICATE THAT GUARDS THE REPORTING BLOCK. Two facts about it, each of
// which has been broken. It consults the island MASTER switch and none of the
// three principles under it (the sub-switches decide what is listed, never
// whether anything is looked for). And it names EVERY switch that can produce
// a violation: the HMC was left out while its call sat inside the block, so
// the HMC alone had a ticked menu item and no judgement -- a menu promising
// what the pipeline did not do, found by the author, not by a gate. Stated as
// a rule over the declared switches, so the next one added cannot be left out
// quietly either. Reconstruction has no Check in its name and is rightly
// absent: it rescues and never reports.
{
  const predM = /var anyBindingCheck = ([\s\S]*?);/.exec(S);
  const pred = predM ? predM[1] : '';
  const declared = [];
  const reDecl = /var (\w+CheckEnabled) = \(function/g;
  let dm;
  while ((dm = reDecl.exec(S)) !== null) declared.push(dm[1]);
  // Subjacency and the CED are LISTING sub-switches of islandCheckEnabled and
  // belong outside the predicate -- the assertion just above requires their
  // absence. The ECP is not one of them, though it sits in the same menu
  // group: it has a second entry of its own under Intervention and can be on
  // alone, so it must be IN the predicate. v282 excluded it and the ECP alone
  // coloured the tree, filled the legend, and reported that no checks were
  // on. The exclusion is therefore pinned to the menu fact it rests on, just
  // below, rather than asserted from memory.
  const ISLAND_SUBSWITCHES = ['subjacencyCheckEnabled', 'cedCheckEnabled'];
  const required = declared.filter(function (name) { return ISLAND_SUBSWITCHES.indexOf(name) < 0; });
  const missing = required.filter(function (name) { return pred.indexOf(name) < 0; });
  t('管线在 anyBindingCheck 里只问孤岛总开关，不问只能随它开的两条',
    pred.indexOf('islandCheckEnabled') >= 0 &&
    !/subjacencyCheckEnabled|cedCheckEnabled/.test(pred));
  // The menu fact: a switch excluded above has no entry outside the greyed
  // island group; a switch required above has one. Read from the menu markup
  // so the list cannot drift from what a reader can actually click.
  {
    const liveEntries = function (id) {
      const re = new RegExp('menu-dropdown-item([^"]*)" data-toggle="' + id + '"', 'g');
      let mm, live = 0, sub = 0;
      while ((mm = re.exec(S)) !== null) { if (/menu-dropdown-sub/.test(mm[1])) sub++; else live++; }
      return { live: live, sub: sub };
    };
    const subj = liveEntries('subjacency-check'), ced = liveEntries('ced-check'), ecp = liveEntries('ecp-check');
    t('被排除的两条只有随总开关变灰的入口，ECP 另有独立入口（subj ' + subj.live + '/' + subj.sub +
      '，ced ' + ced.live + '/' + ced.sub + '，ecp ' + ecp.live + '/' + ecp.sub + '）',
      subj.live === 0 && subj.sub >= 1 && ced.live === 0 && ced.sub >= 1 && ecp.live >= 1);
  }
  t('每一个会报违反的开关都在 anyBindingCheck 里（应在 ' + required.length + ' 个' +
    (missing.length ? '，缺 ' + missing.join('、') : '') + '）',
    required.length >= 9 && missing.length === 0);
}
t('Subjacency 在画树前先算（标签要用）',
  /if \(islandCheckEnabled &&\s*\n\s*typeof mainTreeId/.test(S));
// Subjacency and the ECP are computed before the tree is drawn, because the
// labels need to know which nodes to colour; the pipeline reuses those
// results so what is coloured and what is reported cannot drift apart.
t('管线复用那次结果，不重算', /var allIsland = subjViolations/.test(S));
// TWO renderers draw labels: renderSubtreeSVG is the live canvas, and
// buildPresentInnerSVG is Present mode. v219 shipped having changed only the
// second, so nothing appeared on screen and all nine gates passed. Both are
// asserted separately now, by name, because "the code is somewhere in the file"
// was exactly the evidence that misled.
// A FUNCTION'S BODY, NOT A FIXED NUMBER OF CHARACTERS AFTER ITS NAME. This
// took a window of 12000, and adding sixty lines near the top of
// buildPresentInnerSVG pushed two targets past the end of it — both assertions
// red, neither feature touched. That is §5.16 twice over, so the window is
// gone: the body is sliced at its own closing brace, and how far into it a
// thing sits stops mattering.
//
// The end is found the way check_richtext.js already finds it: these functions
// are declared at two spaces of indent inside the one IIFE, so the brace that
// closes one is the first "\n  }" after it. Nested functions close deeper and
// are stepped over. Counting braces would be the general answer, but it would
// have to skip strings, comments and regex literals to be right, and this file
// has a settled shape that answers the question without any of that.
function functionBody(name) {
  const i = S.indexOf('  function ' + name + '(');
  if (i < 0) return null;
  const end = S.indexOf('\n  }', i);
  if (end < 0) return null;
  return S.slice(i, end + 4);
}
function inFunction(name, re) {
  const body = functionBody(name);
  if (body === null) return false;
  return re.test(body);
}
// The variable holding the diagnostic colour was renamed to diag in v238, when
// a reader-set colour became the base it overrides. What these three assertions
// exist to guard is that the RELATION still gets ITS colour, so they name the
// colour and the set, not the variable that happened to carry it.
t('主画布着色链含被跨界限节点',
  inFunction('renderSubtreeSVG', /subjacencyCrossedIds\[n\.id\]\) \{\s*\n\s*diag = '#C0392B'/));
// No tooltip anywhere on a node. v219a hung one on the label and had to give
// the label pointer events to open it; the label then covered the invisible
// hit rectangle that every node is selected by, and the node stopped being
// clickable exactly where its own text is. The colour is explained once in the
// legend instead. Both halves of that are held here.
t('标签一律穿透，不抢点击',
  inFunction('renderSubtreeSVG', /pointer-events:none;user-select:none;">' \+ labelTspans/));
t('节点上没有为被跨界限节点加任何 title',
  !/crossedTip/.test(S) && !/movement\.crossed\.tip/.test(S));
t('命中矩形是自闭合的，没被塞进子元素',
  inFunction('renderSubtreeSVG', /class="node-hit"[\s\S]{0,400}stroke-width="1" style="cursor:pointer;"\/>/));
t('图例里有 Subjacency 一节，且措辞按需切换', (function () {
  const body = functionBody('reportLegendSections') || '';
  if (!/legend\.subjacency\.title[\s\S]{0,600}legend\.subjacency\.note/.test(body)) return false;
  // Subjacency counts different things in the two frameworks, so its caption
  // reads the mode. The ECP caption does NOT: under barriers a violation may
  // come from an intervener or from a barrier, and captioning by mode called
  // every intervener a barrier. It reads the KIND instead, a row for each that
  // is actually present.
  return /legend\.subjacency\.crossed\.barriers/.test(body) &&
         /legend\.subjacency\.note\.barriers/.test(body) &&
         /if \(blockerAny\) ecpRows\.push/.test(body) &&
         /if \(barrierAny\) ecpRows\.push/.test(body) &&
         !/legend\.ecp\.blocker[\s\S]{0,80}localityFramework/.test(body);
})());
t('图例分节渲染，不写死某一类的名字',
  /tree-legend-section/.test(S) && !/gc-legend/.test(S) && !/updateGcLegend/.test(S));
// PRESENT COLOURS BY THE STEP. The build used to bake the canvas red into a
// crossed node, so it was red from the first step it was shown, before the
// step whose verdict crossed it. Now the build gives every label its own ink
// and a class, no report colour, and the caption update colours the labels
// from the verdicts standing at the step through the one ink rule the canvas
// chooser and the presentation share; a verdict not yet made colours nothing.
t('Present 按步着色：构建不烙报告色，每步由当步判定经同一条墨色规则上色', (function () {
  // the content (legend included) is rendered by renderPresentCaptionInto; the colours are applied by updatePresentCaption
  const build = functionBody('buildPresentInnerSVG') || '', cap = functionBody('updatePresentCaption') || '', content = functionBody('renderPresentCaptionInto') || '';
  return /class="present-label" data-ink="' \+ screenInk \+ '"/.test(build) && !/wasCrossed/.test(build) &&
    !/#C0392B/.test(build) &&
    /var sets = reportSetsFromVerdicts\(now\);/.test(cap) &&
    /reportInkFor\(sets, host\.getAttribute\('data-node-id'\)\)/.test(cap) &&
    /setAttribute\('fill', ink \|\| labels\[li2\]\.getAttribute\('data-ink'\)/.test(cap) &&
    /reportLegendSections\(reportSetsFromVerdicts\(now\)\)/.test(content);
})());
// ONE INK RULE. The canvas chooser decides a report colour by set and
// priority; the presentation asks reportInkFor. Every (set, colour) pair the
// chooser names must be in reportInkFor with the same colour and in the same
// order, or a screenshot of the two would disagree about what a colour means.
t('画布着色链与 reportInkFor 的（集合，颜色）对一致且同序', (function () {
  const chooser = functionBody('renderSubtreeSVG') || '', ink = functionBody('reportInkFor') || '';
  const pairs = []; let m; const re = /(\w+Ids)\[n\.id\][^\n]*\n\s*diag = '(#[0-9A-F]{6})'/g;
  while ((m = re.exec(chooser)) !== null) pairs.push([m[1], m[2]]);
  const order = []; const re2 = /sets\.(\w+Ids)\[id\][^\n]*return '(#[0-9A-F]{6})'/g;
  while ((m = re2.exec(ink)) !== null) order.push([m[1], m[2]]);
  return pairs.length >= 5 && order.length === pairs.length &&
    pairs.every(function (p, i) { return order[i][0] === p[0] && order[i][1] === p[1]; });
})());
// The sets the presentation builds from verdicts read the same fields render
// reads when it fills the canvas sets: crossedIds, blockerId with blockedBy,
// the crossover reason and traceId. And the canvas legend is built from the
// same function the presentation uses, over the canvas sets.
t('按判定建集读的字段与 render 一致，画布图例走同一个 reportLegendSections', (function () {
  const fromV = functionBody('reportSetsFromVerdicts') || '', leg = functionBody('updateTreeLegend') || '';
  return ['crossedIds', "blockedBy === 'barrier'", "reason === 'crossover.violation.variableBound'", 'traceId != null'].every(function (f) {
    return fromV.indexOf(f) >= 0 && S.indexOf(f) !== S.lastIndexOf(f);   // render reads the same field
  }) && /sections = sections\.concat\(reportLegendSections\(canvasReportSets\(\)\)\);/.test(leg);
})());
// Colour only. Enumerated rather than pattern-matched: the set is consumed
// for colour and its legend and nothing else, and a further use would mean
// something other than colour started depending on it.
{
  const uses = (S.match(/subjacencyCrossedIds/g) || []).length;
  t('跨越集合的用处仍是十处（声明、建集两处、画布着色、图例、集合对象两处、按判定建集两处、演示墨色）', uses === 10);
  t('没有为它引入任何几何',
    !/subjacencyCrossedIds\[[^\]]+\][\s\S]{0,200}(<polygon|<rect|<circle|<line)/.test(S));
}
t('跨越集合只收主树的违规', /vr\.id !== mainTreeId\) continue;/.test(S));
t('违规标签认得 subjacency', /v\.condition === 'subjacency'\) \{/.test(S));
// The kind is appended only when islandKindOf settled it. A relative clause and
// a complement clause of a noun are drawn alike unless the specifier holds a
// relative pronoun or an operator, so an unconditional label would sometimes be
// false — and a reader cannot tell that the program was guessing.
t('孤岛类型只在判定出来时才附上',
  /v\.island\s*\n?\s*\? t\('movement\.tag\.subjacency'\) \+ t\('movement\.island\.sep'\)/.test(S));
t('判不出来时退回通用的 Subjacency', /: t\('movement\.tag\.subjacency'\);/.test(S));
// Anchored inside the function rather than on whatever follows it: the previous
// form broke the moment anything was inserted between it and the next section.
t('islandKindOf 判不出来时返回 null',
  inFunction('islandKindOf', /\n    return null;\n  \}/));
// ONE ISLAND, ONE NAME, AND EVERY NAME PRODUCED BY SOMETHING. The adjunct
// island carried two: Subjacency named it adjunct and the CED named it
// adjunctIsland, one configuration under two headings, listed twice whenever
// both principles were silenced. Neither key was dead and neither producer
// was wrong, so nothing could see it. Stated as a correspondence: every kind
// the engine can return has a text, and every text has a producer. A second
// name for an existing island now has no producer and fails here; a new kind
// with no text fails here too, where before it would have rendered its own
// key on screen. Read from the engine directory, so a new engine file is held
// to it without being registered anywhere.
{
  const engDir2 = path.join(__dirname, '..', 'src', 'engine');
  const engSrc2 = fs.readdirSync(engDir2).filter(function (f) { return /\.js$/.test(f); })
    .map(function (f) { return fs.readFileSync(path.join(engDir2, f), 'utf8'); }).join('\n');
  const kinds = new Set();
  // The two functions that classify an island, sliced from the assembled
  // source so a helper returning 'adjunct' as an ATTACHMENT is not mistaken
  // for an island name.
  ['islandKindOf', 'cedIslandKindOf'].forEach(function (fn) {
    const body = functionBody(fn) || '';
    let rm; const reR = /return '(\w+)';/g;
    while ((rm = reR.exec(body)) !== null) kinds.add(rm[1]);
  });
  // The configurational constraints state their island as a literal field.
  let im; const reI = /island: '(\w+)'/g;
  while ((im = reI.exec(engSrc2)) !== null) kinds.add(im[1]);
  const texts = new Set();
  let km; const reK = /'movement\.island\.(\w+)':/g;
  while ((km = reK.exec(S)) !== null) if (km[1] !== 'sep') texts.add(km[1]);
  const noText = [...kinds].filter(function (k) { return !texts.has(k); });
  const noProducer = [...texts].filter(function (k) { return !kinds.has(k); });
  t('孤岛类型与文案一一对应（类型 ' + kinds.size + '，文案 ' + texts.size + '）' +
    (noText.length ? '；缺文案：' + noText.join('、') : '') +
    (noProducer.length ? '；无产出者：' + noProducer.join('、') : ''),
    kinds.size >= 8 && noText.length === 0 && noProducer.length === 0);
}
t('五种类型的文案中英各一份',
  (S.match(/'movement\.island\.(whIsland|adjunctIsland|sententialSubject|complexNP|complexNPRelative)': /g)||[]).length >= 10);
t('文案层解析 blockerId', /v\.blockerId !== undefined && v\.blockerId !== null/.test(S));
t('引擎不含 DOM 调用', !/function (isBoundingNode|crossedBoundingNodes|freeIntermediateSpec|blockingSpecId|checkSubjacency)[\s\S]{0,1600}?document\./.test(S));
t('开关有 localStorage 键并默认关',
  /SUBJACENCY_CHECK_KEY = 'merge\.syntaxtree\.subjacencyCheck\.v1'/.test(S) &&
  /getItem\(SUBJACENCY_CHECK_KEY\)[\s\S]{0,80}v === '1' \? true : false/.test(S));
t('理论设定注册了 boundingNodes 且默认四项',
  /key: 'boundingNodes'[\s\S]{0,400}defaults: \['TP', 'IP', 'NP', 'DP'\]/.test(S));
t('A′ 长注释已移到 abarHeads 头上',
  /Anything NOT on this list projects an A-position[\s\S]{0,120}key: 'abarHeads'/.test(S));
t('折叠规则含标志语例外', /children \|\| \[\]\)\[0\] === c\) \{ same = false; break; \}/.test(S));
t('设定说明不再指名具体语言',
  !/(Italian|意大利语)/.test(S.split("lexicon.boundingNodes.desc")[1].slice(0,600)));
// Every setting says what it affects. Written as a count of seven until the
// eighth setting arrived and turned it red with nothing wrong; the fact is the
// correspondence, not the number.
t('每一项理论设定都挂上 affects',
  (function () {
    const blk = S.slice(S.indexOf('var LEXICON_CATEGORIES = ['), S.indexOf('\n  ];', S.indexOf('var LEXICON_CATEGORIES = [')));
    const keys = (blk.match(/key: '[a-zA-Z]+', group:/g) || []).length;
    const aff = (blk.match(/affects: 'lexicon\.[a-zA-Z]+\.affects'/g) || []).length;
    return keys >= 7 && aff === keys;
  })());
t('对话框渲染 affects 一行', /cfg\.affects[\s\S]{0,200}t\(cfg\.affects\)/.test(S));
t('设定搜索覆盖 affects', /cfg\.affects && t\(cfg\.affects\)\.toLowerCase\(\)/.test(S));
t('标签用平实说法，不用「读取者」', !/'theory\.affects': '(Read by|读取者)/.test(S));
// Alt+T. None of this can be exercised without a browser; what CAN be held is
// that the handler is scoped to the popup (not the document), that it refuses
// the modifier combinations that belong to other things, that it calls
// preventDefault (on a Mac, Option+T would otherwise type a dagger into the
// field), and that Tab out of the word field lands on the button.
t('Alt+T 挂在弹窗上，不是全局', /popup\.addEventListener\('keydown'[\s\S]{0,400}data-role="triangle"/.test(S));
t('Alt+T 排除 Ctrl/Cmd 同按', /if \(!e\.altKey \|\| e\.metaKey \|\| e\.ctrlKey\) return;/.test(S));
t('Alt+T 认 Mac 上的 † 以防输入穿透', /e\.key !== '\\u2020'/.test(S));
t('Alt+T 阻止默认行为并停止冒泡',
  /if \(!btn\) return;[^\n]*\n\s*e\.preventDefault\(\);\s*\n\s*e\.stopPropagation\(\);\s*\n\s*btn\.click\(\);/.test(S));
t('无三角按钮时不吞按键', /var btn = popup\.querySelector\('\[data-role="triangle"\]'\);\s*\n\s*if \(!btn\) return;/.test(S));
t('词框 Tab 落到三角按钮', /onTab: function\(\) \{\s*\n\s*var btn = popup\.querySelector\('\[data-role="triangle"\]'\);/.test(S));
t('帮助里列出了 Alt+T', /\['Alt\+T', 'help\.k\.triangle'\]/.test(S));
t('shortcutKeys 认识 Alt', /k === 'Alt'\) out\.push\(mac \? '\\u2325' : 'Alt'\)/.test(S));
// Shift+M with an empty canvas, and Tab in Help. The keystrokes cannot be
// pressed here; what is held is that the branch exists, is guarded on there
// being no main tree, and that Help lists both meanings of Tab — they are not
// the same in the two popups, and one line would be wrong about one of them.
t('画布为空时 Shift+M 走新分支',
  /if \(mainId === null\) \{[\s\S]{0,600}stashIdsInOrder\(\)/.test(S));
t('新分支选中优先，否则取前两个',
  /if \(picked\.length < 2\) picked = stash\.slice\(0, 2\);/.test(S));
t('不足两个时仍然只是提示', /if \(picked\.length < 2\) \{ showNotice/.test(S));
t('帮助列出 Tab 的两种含义',
  /\['Tab', 'help\.k\.tabFields'\], \['Tab', 'help\.k\.tabCandidates'\]/.test(S));
// The shortcut does two different things depending on whether there is a tree
// on the canvas, and both have to be stated or half of it is undiscoverable.
// Pinned to the two cases rather than to one phrasing, which is what broke when
// the wording changed in v247a.
t('Shift+M 的说明交代了两种情形',
  /help\.k\.quickmerge': '[^']*empty canvas/.test(S) &&
  /help\.k\.quickmerge': '[^']*selected/.test(S));
// The remembered save folder. Whether the browser honours the id cannot be
// checked here; that every save path asks for one, and that they are grouped
// by kind rather than sharing one, can be.
t('选择器同时收到 id 与 startIn',
  /pickerOpts\.id = opts\.rememberAs;[\s\S]{0,200}pickerOpts\.startIn = known;/.test(S));
t('保存成功后记住句柄', /if \(opts\.rememberAs\) rememberSaveLocation\(opts\.rememberAs, handle\);/.test(S));
t('句柄失效时忘掉，不永久卡住',
  /if \(opts\.rememberAs && pickerOpts\.startIn\) forgetSaveLocation\(opts\.rememberAs\);/.test(S));
t('启动时预读句柄', /loadRememberedSaveLocations\(\);/.test(S));
// The gesture constraint. showSaveFilePicker needs live user activation, so the
// click path must not await anything before it. Reading IndexedDB inside
// saveBlob would spend the gesture and the picker would be refused outright.
{
  const i = S.indexOf('function saveBlob(');
  const body = S.slice(i, i + 3000);
  t('saveBlob 里不读 IndexedDB（否则手势失效）',
    !/withSaveLocStore\('readonly'/.test(body) && !/indexedDB\.open/.test(body));
  t('saveBlob 只查内存缓存', /rememberedSaveHandles\[opts\.rememberAs\]/.test(body));
}
{
  const kinds = (S.match(/rememberAs: '(sb[A-Za-z]+)'/g) || []);
  t('五个保存点全部带上记忆键', kinds.length === 5);
  t('树与图像、设定各记各的',
    kinds.filter(k => k.includes('sbTree')).length === 1 &&
    kinds.filter(k => k.includes('sbImage')).length === 3 &&
    kinds.filter(k => k.includes('sbSettings')).length === 1);
}
// m-command. The two relations colour the same nodes from the same probe by
// different definitions, so both on at once would put two answers on one node.
// The exclusion is asserted in BOTH directions: one-way would let the older
// switch quietly override the newer one.
t('m-统制有开关且默认关', /getItem\(MCOMMAND_SHOW_KEY\)[\s\S]{0,80}v === '1' \? true : false/.test(S));
t('开 m-统制会关掉 c-统制',
  /if \(mcommandShowEnabled && ccommandShowEnabled\) setCcommandShowEnabled\(false\);/.test(S));
t('开 c-统制会关掉 m-统制',
  /if \(ccommandShowEnabled && mcommandShowEnabled\) setMcommandShowEnabled\(false\);/.test(S));
t('Analysis 菜单有这一项', /data-toggle="mcommand-show"/.test(S));
// PAIRED FEATURES NEED PAIRED WORDING. The m-command strings were written from
// scratch instead of from the c-command ones beside them: the menu item was
// phrased the other way round, the context-menu entry said something different
// again, and the hint ran to four sentences next to a neighbour of one, which
// made the panel twice the height of everything around it. A reader scanning a
// menu reads the shape before the words.
{
  const pick = k => { const m = new RegExp("'" + k + "': '((?:[^'\\\\]|\\\\.)*)'").exec(S); return m ? m[1] : null; };
  const cItem = pick('menu.analysis.ccommand'), mItem = pick('menu.analysis.mcommand');
  const cHint = pick('menu.analysis.ccommand.hint'), mHint = pick('menu.analysis.mcommand.hint');
  const cShow = pick('nodemenu.ccommand.show'), mShow = pick('nodemenu.mcommand.show');
  t('菜单项与 c-统制同句式',
    !!cItem && !!mItem && mItem === cItem.replace(/c-command/g, 'm-command'));
  t('右键项与 c-统制同句式',
    !!cShow && !!mShow && mShow === cShow.replace(/c-command/g, 'm-command'));
  // Not identical wording — they say different things — but the same order of
  // magnitude, which is what keeps the panel from going lopsided.
  t('提示长度与邻居相当', !!cHint && !!mHint && mHint.length < cHint.length * 2);
}
t('右键菜单有这一项', /data-action="toggle-mcommand"/.test(S));
// Declining, not guessing. A later reader will see a node that offers nothing
// and be tempted to "fix" it; the gate says the silence is deliberate. The
// wordings of m-command agree on a head and a bar level and part company on a
// maximal projection, and nothing in the literature settles that case because
// government, its only consumer, asks only about heads.
t('探针资格＝不是最大投射',
  /function mcommandProbeEligible[\s\S]{0,300}maxProjectionOf\(nodeId\) !== nodeId/.test(S));
t('右键项只对合资格节点给出', /if \(mcommandProbeEligible\(id\)\) \{[\s\S]{0,300}toggle-mcommand/.test(S));
t('悬停也受资格限制', /mcommandShowEnabled && isInMainTree\(id\) && mcommandProbeEligible\(id\)/.test(S));
t('域函数对不合资格者返回空', /!nodes\[probeId\] \|\| !mcommandProbeEligible\(probeId\)\) return out;/.test(S));
t('引擎里不再留有争议的取法', !/dominatingMaxProjectionOf/.test(S));
t('悬停两侧都处理了',
  /mcommandHoverId = id; need = true;/.test(S) &&
  /if \(mcommandHoverId === id\) \{ mcommandHoverId = null; need = true; \}/.test(S));
t('被 m-统制的用另一种颜色，截图可自辨',
  /mcommandDomainSet\[n\.id\]\) \{\s*\n\s*diag = '#0F8A7E'/.test(S));
// One attachment test, used twice: over V it separates an adjunct clause from a
// complement clause, over N a relative clause from a complement clause of a
// noun. Two copies would drift apart, and the second copy is how the adjunct
// case came to depend on a label the reader had not written.
t('挂法判据只有一份', (S.match(/function clauseAttachment/g)||[]).length===1);
t('复杂 NP 用它分两类',
  /clauseAttachment\(clauseInside\);[\s\S]{0,220}complexNPRelative/.test(S));
t('附加语孤岛也用它判挂法', /clauseAttachment\(blockedCP\) === 'adjunct'\) return 'adjunctIsland';/.test(S));
t('读不出挂法时退回通用档', /if \(kids\.length < 2\) return null;/.test(S));
t('六种孤岛文案中英各一份',
  (S.match(/'movement\.island\.(whIsland|adjunctIsland|sententialSubject|complexNP|complexNPRelative|complexNPComplement)': /g)||[]).length >= 12);
// The Ross-style constraints. One switch, not three: they are one body of
// description, and three menu items would give a display detail more weight in
// the interface than it carries in the theory (the lesson of v207/v208).
// An island is a phenomenon; the three principles explain it. One master switch
// with the principles beneath it, rather than four side by side — which had put
// phenomenon and explanation on one level and left the fourth item named by
// exclusion from its neighbours, though all four were about islands.
t('孤岛是总开关且默认关', /getItem\(ISLAND_CHECK_KEY\)[\s\S]{0,80}v === '1' \? true : false/.test(S));
// THE ISLAND IS FOUND UNDER THE MASTER SWITCH, whatever the sub-switches say.
// Turning all three principles off asks to see the island without the reasons,
// not to see nothing — the island is the phenomenon, they are accounts of it.
// The first version gated detection on the sub-switches and a tree with a
// plain relative-clause island reported nothing at all.
// The island list holds the checks that exist ONLY as accounts of islands.
// The ECP left it when it started judging super-raising, which is not an island
// at all; it is still found under the master switch for island cases, but it is
// computed and reported whether or not that switch is on.
t('孤岛列表收的是只属于孤岛的那几项，构型识别殿后',
  /var allIsland = subjViolations\s*\n\s*\.concat\(checkCED\(\)\)\s*\n\s*\.concat\(checkOtherIslands\(\)\)\s*\n\s*\.concat\(islandConfigurations\(\)\);/.test(S));
// ISLANDS ARE NAMED WHICHEVER FRAMEWORK IS IN FORCE. Under barriers the classic
// islands count one barrier or none, Subjacency stays silent, the CED is folded
// into it, and the notice said nothing at all about an adjunct clause or a
// complex NP that had just been crossed. The configuration is a fact about the
// tree and is reported as one, by a walk that consults no framework.
t('孤岛构型逐步按形状识别，不问框架',
  inFunction('islandConfigurations', /islandKindOf\(low\.id, high\.id, n\.movementGroup\)/) &&
  !inFunction('islandConfigurations', /localityFramework|crossedBarriers|crossedBoundingNodes/));
t('构型行只报树上判定得了的孤岛',
  inFunction('islandConfigurations', /if \(!kind\) continue;/));
// A NON-CLAUSAL ADJUNCT OR SUBJECT IS AN ISLAND TOO, under any framework. The
// domain shape the CED reads is asked where the clause classifier had no
// answer, and only there, so one island keeps one name; it reads no framework.
// ONE NAME FOR THE SENTENTIAL SUBJECT on both routes: the CED asks whether
// the specifier holds a clause before it names the island.
t('CED 给含小句的主语起的名字与从句分类器一致',
  inFunction('cedIslandKindOf', /if \(isSpec\) \{\s*if \(specifierHoldsClause\(d\)\) return 'sententialSubject';\s*return 'subjectIsland';/) &&
  inFunction('specifierHoldsClause', /categoryLetterOf\(n\) === 'C' && barLevelOfLabel\(plainLabelOf\(n\)\) === 2/));
t('构型识别在从句分类器无答案时按域的形状补问，且只在那时',
  inFunction('islandConfigurations', /var kind = islandKindOf\(low\.id, high\.id, n\.movementGroup\);[\s\S]{0,300}if \(!kind\) kind = domainIslandKindOf\(low\.id, high\.id\);\s*if \(!kind\) continue;/) &&
  inFunction('domainIslandKindOf', /if \(isComplementOfHead\(domains\[d\]\.id\)\) continue;\s*return cedIslandKindOf\(domains\[d\]\.id\);/) &&
  !inFunction('domainIslandKindOf', /localityFramework|crossedBarriers|crossedBoundingNodes/));
t('构型行不受任何子开关支配', /av\.condition === 'island' \|\|/.test(S));
// EVERY VIOLATION CARRIES A REASON, because the marker on the tree shows it
// and t(undefined) took the whole render down. Found in a browser, not by a
// gate: no gate runs render. Stated over every producer in the engine, so the
// next new kind of row is held to it too.
{
  // Read from the directory rather than from a list, so a new engine file is
  // held to the rule without anyone remembering to register it.
  const engDir = path.join(__dirname, '..', 'src', 'engine');
  const engineSrc = fs.readdirSync(engDir).filter(function (f) { return /\.js$/.test(f); })
    .map(function (f) { return fs.readFileSync(path.join(engDir, f), 'utf8'); }).join('\n');
  const bare = [];
  const rePush = /push\(\{([^}]*)\}\)/g;
  let pm;
  while ((pm = rePush.exec(engineSrc)) !== null) {
    if (/condition:/.test(pm[1]) && !/reason:/.test(pm[1])) bare.push(pm[1].trim().slice(0, 50));
  }
  t('引擎产生的每条违反都带 reason' + (bare.length ? '（缺：' + bare[0] + '）' : ''), bare.length === 0);
}
t('红星提示对没有 reason 的行退回短标签，不崩',
  inFunction('violationTextWith', /if \(!v\.reason\) return violationTagText\(v\);/));
// One extraction out of one island is one row, however many things name it.
// AN ISLAND IS A PHENOMENON, LISTED ONCE; A VIOLATION IS A RULE BROKEN. An
// island goes to its own block keyed by kind and chain, whichever route
// named it; a configuration row or a silenced principle adds the island
// and no violation row; the count is the violations alone; the Ross
// constraints stay among the violations under their names.
t('孤岛单列一块、每岛一条，构型行与静默原则只添孤岛不添违反，计数只算违反',
  inFunction('updateBindingNotice', /if \(islandName\) \{\s*mergeIsland\(islands, \{ island: islandName, kind: vk\.island, group: vk\.group,/) &&
  inFunction('updateBindingNotice', /if \(!tagk\) continue;\s*mergeRow\(rows, \{/) &&
  inFunction('mergeIsland', /if \(islands\[i\]\.kind !== r\.kind \|\| islands\[i\]\.group !== r\.group\) continue;/) &&
  inFunction('updateBindingNotice', /var tagk = vk\.silent \? '' : pk\.principle;\s*var islandName = pk\.island;/) &&
  !inFunction('updateBindingNotice', /otherIsland/) &&
  inFunction('updateBindingNotice', /renderNoticeBody\(notice, headText, rows, rows\.length > 0, islands\);/) &&
  inFunction('renderNoticeBody', /if \(rows\.length\) notice\.appendChild\(buildList\(rows\)\);\s*if \(islands\.length\) \{\s*notice\.appendChild\(sectionLabel\(t\('binding\.notice\.section\.islands'\)\)\);\s*notice\.appendChild\(buildList\(islands\)\);/) &&
  inFunction('updateBindingNotice', /var headText = rows\.length \? t\('binding\.notice\.count', \{ n: rows\.length \}\) : '';/) &&
  inFunction('renderNoticeBody', /if \(headText \|\| marked\) notice\.appendChild\(head\);/));
// THE PANEL SENTENCE DROPS THE TERM THE ROW NAMES; the tooltip keeps it.
t('面板里的句子去掉行上已有的术语前缀，红星提示保留',
  inFunction('renderNoticeBody', /appendMarkedText\(line, panelSentence\(texts\[d\]\)\);/) &&
  inFunction('panelSentence', /\^\[\^:\\uFF1A\\uE000\\uE001\]\{1,40\}\[:\\uFF1A\]\\s\*/) &&
  !inFunction('violationTextWith', /panelSentence/));
// A BAR LEVEL IS NOT A CP: only a maximal projection of C has a specifier
// that can be occupied.
t('被占的 Spec-CP 只在 CP 最大投射上找，C′ 不算',
  inFunction('islandKindOf', /categoryLetterOf\(n\) === 'C' && barLevelOfLabel\(plainLabelOf\(n\)\) === 2 && \(n\.children \|\| \[\]\)\.length > 1/));
t('ECP 与 HMC 不受孤岛总开关支配',
  /reportable = reportable\.concat\(ecpViolations\)\.concat\(hmcViolations\)\.concat\(beckViolations\);/.test(S) &&
  /if \(typeof mainTreeId !== 'undefined' && mainTreeId !== null &&\s*\n\s*placeholderCount\(mainTreeId\) === 0\) \{\s*\n\s*ecpViolations = checkECP\(\);/.test(S));
t('子开关只决定列不列', /av\.silent = !wanted;/.test(S));
t('构型性约束无独立开关',
  /av\.condition === 'otherIsland';/.test(S) && !/otherIslandsCheckEnabled/.test(S));
t('静默的不画星号', /violations = violations\.filter\(function\(v\) \{ return !v\.silent; \}\);/.test(S));
// THE ECP APPEARS TWICE ON PURPOSE, ONE FLAG BEHIND BOTH. It is one of the
// three accounts of an island and belongs in that list; it also rules out
// super-raising, where there is no island, and belongs outside it. Two entries
// that each kept their own state would be much worse than one awkward place —
// the arrangement is the one the language control already uses, and what makes
// it safe is that there is a single key and a single setter.
// Three sub-items, each greyed with the master switch. This was written
// against the exact expression and broke when the CED gained a second reason
// to grey — under barriers the Blocking Category has taken its job. What is
// pinned now is the count and that each consults islandCheckEnabled, however
// it is spelled.
t('孤岛下仍有三个子项，且都随主开关变灰', (function () {
  const subs = S.match(/menu-dropdown-item menu-dropdown-sub'[\s\S]{0,300}?data-toggle="[a-z-]+"/g) || [];
  const island = subs.filter(function (b) { return b.indexOf('islandCheckEnabled') >= 0; });
  return island.length === 3;
})());
// A RULE FOR EVERY SUB-ITEM: it greys with SOME master switch. The Case
// Filter has a parameter under it now, and the next group to grow one is
// held to the same shape without this being rewritten.
t('每个子项都随某个总开关变灰', (function () {
  const subs = S.match(/menu-dropdown-item menu-dropdown-sub'[\s\S]{0,300}?data-toggle="[a-z-]+"/g) || [];
  return subs.length >= 4 && subs.every(function (b) { return /\w+CheckEnabled[^;]{0,60}\? '' : ' is-inactive'/.test(b); });
})());
// Two entries DRAWN (the closing bracket of the attribute in menu markup);
// the handler and the features registry name the toggle too and are not
// entries.
t('ECP 在孤岛内外各有一个入口',
  (S.match(/data-toggle="ecp-check">/g)||[]).length===2 &&
  /'<div class="menu-dropdown-item" data-toggle="ecp-check">'/.test(S) &&
  /menu-dropdown-sub' \+ \(islandCheckEnabled \? '' : ' is-inactive'\) \+ '" data-toggle="ecp-check"/.test(S));
  t('干预效应一节收 ECP 与 HMC，且没有自造的小节名',
    /t\('menu\.movement\.intervention\.section'\)[\s\S]{0,500}data-toggle="ecp-check"[\s\S]{0,500}data-toggle="hmc-check"/.test(S) &&
    !/menu\.movement\.principles\.section/.test(S));
  // The binding conditions fell through to the condition field, which holds a
  // single letter, so the notice said (A) and left the reader to remember what
  // A is. That field is an internal identifier — the same fallback that printed
  // a lower-case hmc. PRO Theorem beside them had a proper label all along.
  t('约束条件 A/B/C 有全称标签，不掉回字段名',
    /if \(v\.condition === 'A' \|\| v\.condition === 'B' \|\| v\.condition === 'C'\)/.test(S) &&
    // AT LEAST the two complete languages. Written as exactly two it broke the
    // moment a third dictionary defined the same label — which is the intended
    // direction of travel, not a fault.
    ['binding.tag.conditionA','binding.tag.conditionB','binding.tag.conditionC']
      .every(function (k) { return S.split("'" + k + "': ").length - 1 >= 2; }));
  t('HMC 有自己的标签文案，不掉回字段名',
    /if \(v\.condition === 'hmc'\) return t\('movement\.tag\.hmc'\);/.test(S) &&
    S.split("'movement.tag.hmc': ").length - 1 >= 2);
  t('菜单项写出 HMC 这个缩写',
    S.split("'menu.movement.hmcCheck': ").length - 1 >= 2 && /HMC\)/.test(S));
t('两个入口共用一个开关与一个 setter',
  (S.match(/var ECP_CHECK_KEY = /g)||[]).length===1 &&
  (S.match(/function setEcpCheckEnabled\(/g)||[]).length===1 &&
  (S.match(/setEcpCheckEnabled\(!ecpCheckEnabled\)/g)||[]).length===1);
// A tick that stays crisp while the master switch is off reads as `in effect`.
// Greyed, it still records the choice — it returns when islands come back on —
// while saying plainly that it is doing nothing at the moment.
t('总开关关掉时子项变灰', /\.menu-dropdown-sub\.is-inactive \{ opacity/.test(S));
t('灰显随总开关状态', /\(islandCheckEnabled \? '' : ' is-inactive'\)/.test(S));
// One rendered menu item. The attribute appears twice for any switch — once
// where the item is drawn, once where the click is caught — so what is counted
// is the drawn item, and that there is no per-constraint switch beside it.
t('没有按约束名分出来的开关',
  !/data-toggle="(left-branch|coordinate|freezing|other-islands)"/.test(S));
t('三条约束各用自己的名字，不挂在别的原则下',
  /v\.condition === 'otherIsland'\) return t\('movement\.island\.' \+ v\.island\);/.test(S));
t('三条名称与文案中英各一份',
  (S.match(/'movement\.island\.(leftBranch|coordinate|freezing)': /g)||[]).length >= 6 &&
  (S.match(/'movement\.violation\.(leftBranch|coordinate|freezing)': /g)||[]).length >= 6);
t('左分支排除杠层', /barLevelOfLabel\(plainLabelOf\(n\)\) !== 1;/.test(S));
t('并列结构标签是理论设定', /key: 'coordinationLabels'/.test(S));
// A HARNESS MUST NOT CARRY ITS OWN COPY OF THE THEORY SETTINGS. It used to,
// three times over, and the check that guarded it required every setting key to
// APPEAR in each harness file — which caught an omission but not a stale value,
// and turned into an obstacle the moment the copies were replaced by a read.
// The settings are now read out of the program, so the guarantee is structural
// rather than checked: there is nothing left to drift.
//
// What is held instead: no harness restates the table, and each one reads it.
{
  const fs2 = require('fs');
  const HARNESSES = ['regress.js', 'corpus.js', 'check_examples.js'];
  const notReading = [], restating = [];
  HARNESSES.forEach(f => {
    const t2 = fs2.readFileSync(path.join(__dirname, f), 'utf8');
    if (t2.indexOf('lexiconDefaults(') < 0) notReading.push(f);
    // A literal settings table is recognisable by two or more setting keys
    // written as object properties in one place.
    if (/(bindingDomainLabels|coordinationLabels|boundingNodes)\s*:\s*\[/.test(t2)) {
      // boundingNodes may legitimately be overridden for the parameter tests;
      // what must not appear is the whole table restated.
      const hits = (t2.match(/(nonfiniteT|abarHeads|complementisers|bindingLabels|bindingDomainLabels|coordinationLabels)\s*:\s*\[/g) || []).length;
      if (hits > 0) restating.push(f + '(' + hits + ')');
    }
  });
  t('三套 harness 都从程序读理论设定' + (notReading.length ? '（' + notReading[0] + ' 没读）' : ''),
    notReading.length === 0);
  t('没有 harness 自建设定表' + (restating.length ? '（' + restating.join(', ') + '）' : ''),
    restating.length === 0);

  // The parser has to actually find something, or reading would return an empty
  // table and every harness would run against no settings at all while passing.
  const parsed = require('./srcprep.js').lexiconDefaults(S);
  t('读出的设定表非空且含并列标签',
    Object.keys(parsed).length >= 5 &&
    Array.isArray(parsed.coordinationLabels) && parsed.coordinationLabels.length === 3);
}
// Relativized Minimality. Nothing judges on it yet; what is held is that the
// intervener test is TYPED — the whole point — and that the rigid version has
// not crept back in.
t('干预者按类型筛选', /if \(!isPotentialAntecedentFor\(id, kind\)\) continue;/.test(S));
t('三类：中心语、A、A′', /landingKindOf\(nodeId\) === 'A-bar' \? 'A-bar' : 'A';/.test(S));
// A moved head is still a head — `have` in C must be blocked by `could`. What
// must not count as one is a trace that merely looks like it: an intermediate
// trace drawn with the bare label `Spec` has no prime and no P, so it reads as
// a head position, and every head in the tree then became a potential
// intervener — `that` blocked the handout's own grammatical long extraction.
// The same shape of fault as v229a, and the same lesson: ask what a node IS.
t('移走的中心语仍算中心语', /if \(n\.isCopy && isSyntacticHead\(n\)\) return 'head';/.test(S));
t('语迹按它所在的位置归类，不按标签',
  /if \(n\.isTrace\) \{[\s\S]{0,400}barLevelOfLabel\(plainLabelOf\(par\)\) === 1/.test(S));
t('只有标志语能当干预者，且须在最大投射之下',
  /if \(barLevelOfLabel\(plainLabelOf\(par\)\) !== 2\) return false;/.test(S));
// C-COMMAND AND NO CLOSER GOVERNOR, PLUS A BARRIER IN THE OTHER ACCOUNT.
// Relativized minimality is not withdrawn under barriers — the handout's own
// wh-island case turns on an intervener, not on a barrier — so both apply
// there and only the first applies under bounding nodes.
t('先行词管辖＝c-统制且无同类干预，屏障模式再加一道',
  /if \(typedInterveners\(antecedentId, traceId\)\.length\) return false;/.test(S) &&
  /localityFramework === 'barriers' &&\s*\n\s*crossedBarriers\(traceId, commandingPositionOf\(antecedentId\)\)\.length\) return false;/.test(S));
// The ECP. Two routes, and the first one is why an object trace never violates
// it — theta-government is complement-hood, which is on the page, so no lexicon
// of theta grids was needed. The second route is Relativized Minimality, which
// is why this could not have been built before v230.
t('ECP 有开关且默认关', /getItem\(ECP_CHECK_KEY\)[\s\S]{0,80}v === '1' \? true : false/.test(S));
// Computed before the tree is drawn, like Subjacency, because the labels need
// to know which node blocks; the pipeline then reuses that result so what is
// coloured and what is reported cannot drift apart.
t('ECP 在画树前先算', /ecpViolations = checkECP\(\);/.test(S));
t('题元管辖＝是中心语的补语', /function isComplementOfHead[\s\S]{0,600}sister is a phrase: adjoined/.test(S));
t('标志语不算补语', /if \(kids\[0\] === n\.id\) return false;\s*\/\/ a specifier is not a complement/.test(S));
t('先行词管辖走相对最简性', /if \(antecedentGoverns\(up\.id, traceId\)\) return \{ ok: true, via: 'antecedent' \};/.test(S));
// A-traces are the ECP's business too. Section 6.2 gives super-raising two
// violations — Condition A because the trace is unbound in its governing
// category, and the ECP because the intervening subject blocks
// antecedent-government — and only the first was ever reported. Head traces go
// to the HMC, which states the same principle under its own name.
t('只把中心语语迹让给 HMC，其余都查',
  /if \(isHeadTrace\(n\.id\)\) continue;/.test(S) &&
  !/if \(movementKindOf\(n\.id\) !== 'A-bar'\) continue;/.test(S));
t('两种措辞：被拦 vs 够不着',
  /'movement\.violation\.ecpBlocked': /.test(S) && /'movement\.violation\.ecpUngoverned': /.test(S));
// Naming a violated node. A trace has no word; falling back to its label named
// it `AdvP`, which is both uninformative and inconsistent with the violation
// beside it — Subjacency reports on the landing site and says `why` while the
// ECP reports on the trace, though both concern one movement.
// A trace is called what the canvas calls it — `t` with the chain's index as a
// subscript — not after the word that moved. Naming it after the word read fine
// but matched nothing on screen, and the notice exists to send a reader to a
// node. An index with no subscript mapping falls back to `t_j`, never blank.
t('先用自己的词，没有才另想办法',
  /var own = richToPlain\(n\.word \|\| ''\);\s*\n\s*if \(own\) return own;/.test(S));
t('语迹称作 t 加下标',
  /if \(n\.isTrace && n\.movementGroup\)[\s\S]{0,400}SUBSCRIPT_MAP\[g\[c\]\]/.test(S));
t('下标无映射时退回 t_j，不留空',
  /return sub\.length === g\.length \? 't' \+ sub : 't_' \+ g;/.test(S));
t('提示条不再直接用 word 或 label',
  !/var w = n \? \(richToPlain\(n\.word \|\| ''\) \|\| richToPlain\(n\.label \|\| ''\) \|\| '\?'\) : '\?';/.test(S));
// The star hugs the LABEL, not the node footprint. The footprint is
// max(label, word, 24) and can carry a triangle's base, so on a trace — just
// `t` and a subscript — it sat out in empty space to the left.
// The star is placed by the width of what is DRAWN. node.label is wrong for a
// trace under the `t` style — the canvas draws one italic t while the stored
// label may still be AdvP — and the footprint is wrong for everything narrow.
// Placing this star took three builds. The footprint was too wide, then
// labelWidth was measured on the stored label rather than the drawn one, then
// an estimate plus a guessed subscript allowance came back only nearly right.
// It is measured now, on the text the canvas will actually put there.
t('星号按实际绘制的文本定位',
  /if \(n\.isTrace && currentTraceStyle === 't'\) \{ drawnLabel = 't'; drawnItalic = true; \}/.test(S));
t('用实测宽度，不用估算',
  /var lw = measureTextReal\(drawnLabel, LABEL_FONT_SIZE, drawnItalic, false\);/.test(S));
t('下标也实测，不用固定补偿',
  /lw \+= measureTextReal\(String\(n\.movementGroup\), LABEL_FONT_SIZE \* 0\.7, false, false\);/.test(S));
t('不再退回节点占位宽度或估算',
  !/lHalf = \(n\.nodeFootprint/.test(S) && !/lHalf = \(estimateRichWidth/.test(S));
// The ECP gets its own legend section, so a tree violating both does not show
// only the Subjacency one, and the blocker the message names is visible.
// Interveners and barriers are both what stood in the way, so they share the
// colour; what differs is the sentence the legend puts beside it.
t('拦路者与屏障都被标色',
  /\(ecpBlockerIds\[n\.id\] \|\| ecpBarrierIds\[n\.id\]\) \{\s*\n\s*diag = '#8E44AD'/.test(S));
t('拦路者集合每次渲染重算', /ecpBlockerIds = \{\};/.test(S));
t('ECP 有自己的图例一节',
  /out\.push\(\{\s*\n\s*title: t\('legend\.ecp\.title'\)/.test(S));
t('图例文案中英各一份',
  (S.match(/'legend\.ecp\.(title|blocker|note)': /g)||[]).length >= 6);
// The CED. Its subject is the DOMAIN, not the extracted element — the easiest
// confusion here — and proper government of a domain is complement-hood, so it
// reuses the test the ECP's theta-government already uses.
t('CED 有开关且默认关', /getItem\(CED_CHECK_KEY\)[\s\S]{0,80}v === '1' \? true : false/.test(S));
t('域必须是最大投射，杠层不算',
  /barLevelOfLabel\(plainLabelOf\(nodes\[c\]\)\) === 2\) out\.push/.test(S));
t('先行词所在的投射不算被跨出', /if \(c !== landingHost &&/.test(S));
t('恰当管辖复用补语判据', /if \(isComplementOfHead\(domains\[d\]\.id\)\) continue;/.test(S));
t('每条链只报一次', /for \(var k = 0; k < chain\.length - 1 && !reported; k\+\+\)/.test(S));
t('标志语与附加语两种措辞',
  /'movement\.violation\.cedSpecifier': /.test(S) && /'movement\.violation\.cedAdjunct': /.test(S));
// The CED names the island it found, but only where Subjacency has not — the
// two constraints are about one island and naming it twice in one line would
// read as two. It is the sole reporter for two of the five in section 5.
t('CED 判域的类型', /function cedIslandKindOf/.test(S));
t('违规带上域类型', /island: cedIslandKindOf\(domains\[d\]\.id\),/.test(S));
t('Subjacency 已点名时不重复',
  /!namedBySubjacency && v\.island/.test(S));
t('主语位→主语孤岛，附加→附加语孤岛',
  /if \(isSpec\) \{\s*if \(specifierHoldsClause\(d\)\) return 'sententialSubject';\s*return 'subjectIsland';\s*\}/.test(S) && /return 'adjunctIsland';/.test(S));
t('名词内的附加从句仍叫关系从句',
  /sameCategory\(categoryLetterOf\(host\), 'N'\) && categoryLetterOf\(d\) === 'C'/.test(S));
t('两条新名称中英各一份',
  (S.match(/'movement\.island\.(subjectIsland|adjunctIsland)': /g)||[]).length >= 4);
// The notice reads island, then principles, then nodes. One island read as
// several problems when every violation was listed side by side, and its name
// was repeated once per constraint.
// The prefix matters: without it a reader saw `complex NP, relative clause`
// and had no way to know the line was about an island at all.
// THE ISLAND IS NAMED WHERE THE NODE IS. It used to head the notice, so a
// reader with two islands and two principles had to work the pairing out from
// the tree. Each row states its own island: a row is a whole problem — where,
// which island, which principle.
// THE ISLAND IS NAMED ONCE: the islands block prints the name, a violation
// row keeps it only as identity, so the same rule on two islands is two rows.
t('孤岛名只在孤岛块里印一次，违反行只拿它作身份',
  /island: islandName,/.test(S) &&
  inFunction('renderNoticeBody', /if \(items\[i\]\.kind && items\[i\]\.island\) row\.appendChild\(chip\('binding-notice-island', items\[i\]\.island\)\);/) &&
  inFunction('mergeRow', /if \(rows\[i\]\.island !== r\.island \|\| rows\[i\]\.tag !== r\.tag\) continue;/) &&
  inFunction('mergeIsland', /island: r\.island, kind: r\.kind, group: r\.group/));
// A configurational constraint states no principle — its name IS the island —
// so that column stays empty rather than repeating the island beside itself.
t('构型性约束不列原则，只留孤岛名',
  /else if \(v\.condition === 'otherIsland'\) principle = '';/.test(S));
// Counted over what is SHOWN rather than over everything collected: a silenced
// violation contributes no item, so the unfiltered count introduced a list
// shorter than the number in front of it.
// THE NUMBER AND THE LIST MUST AGREE. Counting everything collected while
// listing only some of it put a number in front of a shorter list. Counting the
// rows states that property directly, whatever the rows turn out to be.
t('计数与所列的行数一致',
  /var headText = rows\.length \? t\('binding\.notice\.count', \{ n: rows\.length \}\)/.test(S));
// A LOCALITY VIOLATION MUST NAME ITS PRINCIPLE SOMEWHERE. The island summary
// names them itself — `Island: wh-island — violates Subjacency — who` — so the
// list beneath it carries bare node names rather than saying it twice. When
// there is no island to summarise, which happens whenever a principle fires
// outside an island at all, nothing else was left to name it: the notice read
// `1 violation — t` while the legend beside it explained an ECP the notice
// never mentioned. The list carries the tag in that case.
// WHICH NODE BREAKS WHICH PRINCIPLE. Every violation carries its own
// condition, and the heading used to gather them all — leaving the reader to
// work out the pairing from the tree. Each row carries its own now, and the
// heading drops the chip rather than saying it twice.
t('每行带自己的原则，头部只报条数',
  /tag: tagk/.test(S) &&
  /var headText = rows\.length \? t\('binding\.notice\.count', \{ n: rows\.length \}\)/.test(S));
// THE ISLAND SUMMARY IS GONE. It existed to choose the wording of a one-line
// message — lead with the island, or with a count — and there is no one-line
// message to word. Every row names its own island, so nothing needs to decide
// which shape the notice is in.
t('不再有孤岛摘要那套判断',
  !/useIslandSummary/.test(S) && !/localityCount/.test(S));
// The island is named on the row that has it, so there is no separate list of
// names to keep unique.
t('孤岛名逐行给出，不另存名单',
  /island: islandName,/.test(S) && !/seenName/.test(S));
// A ROW IS A PROBLEM AND THE NODE IS ONLY WHERE IT IS REPORTED. Subjacency
// reports at the landing site and the CED at the trace, which is one extraction
// out of one island described twice — different rows while both principles are
// listed, the same sentence twice once they are switched off. Identity is what
// the row SAYS; the positions merge into it.
t('说同一件事的行合并，位置并列',
  /function mergeRow\(rows, r\)/.test(S) &&
  // Same island, same tag: one row. Written as two tests since v283, when a
  // configuration row learned to fold into a principled row naming its island.
  /if \(rows\[i\]\.island !== r\.island \|\| rows\[i\]\.tag !== r\.tag\) continue;/.test(S) &&
  /rows\[i\]\.nodes\.push\(r\.node\)/.test(S) &&
  // and the renderer shows every one of them, not just the first
  /for \(var q = 0; q < items\[i\]\.nodes\.length; q\+\+\)/.test(S));
// THE SUB-SWITCHES NEVER DECIDE WHETHER SOMETHING IS LOOKED FOR, only whether
// it is listed. Twice now a sub-switch has crept into a condition that gates
// the computation — first in the pipeline, then in the pre-render pass that
// the labels depend on — and both times the island went unreported with the
// master switch on. The only place they may appear is the `wanted` test and
// the tick in the menu.
{
  // The lines of the report-block predicate, for the exemption below.
  const predicateLines = ((/var anyBindingCheck = ([\s\S]*?);/.exec(S) || [, ''])[1])
    .split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
  const gates = [];
  const context = S.split('\n');
  context.forEach(function (line, i) {
    if (!/(subjacency|ced|ecp)CheckEnabled/.test(line)) return;
    // A COMMENT IS NOT A DECISION. This scans raw lines, so writing the rule
    // down in prose — naming the switches in order to explain that they must
    // not be consulted — tripped the check that enforces it. Naming a thing is
    // not doing it.
    if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
    if (/av\.condition ===/.test(line)) return;          // choosing what to list
    // THE MENU TICK, WHICH MAY BE SPLIT OVER LINES. A tick expression wrapped
    // onto its own line no longer carries `check">`, and was reported as a
    // calculation gate — a false positive from reading one line at a time. The
    // window is what a tick can span; nothing in the engine is written across
    // a menu row, so widening it here cannot hide a real gate there.
    if (/\\u2713|check">/.test((context[i - 1] || '') + line + (context[i + 1] || ''))) return;
    if (/^\s*(var |function |\s*\w+CheckEnabled = )/.test(line)) return;   // declarations
    if (/localStorage/.test(line)) return;
    if (/set\w*CheckEnabled\(/.test(line)) return;        // flipping the switch itself
    // ONE EXEMPTION, AND IT IS ABOUT THE MENU. armIslandPrinciplesIfAllOff
    // reads the three in order to decide whether to TURN THEM ON when the
    // master switch is ticked — all four default off, so ticking `Check for
    // islands` alone detected the island and listed nothing, and the notice
    // read `Island: wh-island —` and stopped.
    //
    // The rule this check enforces is that a sub-switch decides LISTING and
    // never CALCULATION. Setting the menu is neither: it happens before the
    // engine runs and changes what the reader asked for, not what follows from
    // what they asked. Exempted by function name rather than by pattern, so
    // that a second place reading them still fails.
    if (/^\s*if \(subjacencyCheckEnabled \|\| cedCheckEnabled \|\| ecpCheckEnabled\) return;$/.test(line)) return;
    // A SECOND EXEMPTION, FOR THE PREDICATE THAT OPENS THE REPORT BLOCK. It
    // decides whether the block that LISTS runs, and every calculation inside
    // that block sits under its own switch or under the island master; the
    // ECP itself is computed above the block, unconditionally. So the ECP
    // there is a listing decision, which is what a sub-switch may make. That
    // the two real sub-switches stay out of it is held by its own assertion.
    // The capture stops before the closing semicolon; the last line carries it.
    if (predicateLines.indexOf(line.trim().replace(/;\s*$/, '')) >= 0) return;
    // Colouring is presentation, not computation: a principle that is not being
    // listed should not paint the tree, and the legend explaining those colours
    // then follows without a rule of its own.
    if (/CrossedIds|BlockerIds|BarrierIds/.test(line + (context[i + 1] || ''))) return;
    gates.push('line ' + (i + 1) + ': ' + line.trim().slice(0, 60));
  });
  t('子开关不出现在任何「要不要算」的条件里' + (gates.length ? '（' + gates[0] + '）' : ''),
    gates.length === 0);
}

// Theory settings sidebar. A name says WHAT the list is; the description says
// how it is used. Three of the seven had the explanation inside the name and
// overflowed the sidebar while the description below sat half empty. Searching
// covers name, description, affects and the entries, so shortening a name costs
// nothing in findability.
{
  const names = (S.match(/'lexicon\.\w+\.name': '([^']*)'/g) || [])
    .map(m => m.replace(/^[^:]*: '|'$/g, ''));
  const overlong = names.filter(n => n.length > 24);
  t('设定名称都短到放得下' + (overlong.length ? '（' + overlong[0] + '）' : ''),
    names.length >= 14 && overlong.length === 0);
}
t('搜索覆盖说明与词条，不只是名称',
  /t\(cfg\.desc\)\.toLowerCase\(\)\.indexOf\(q\)/.test(S) &&
  /t\(cfg\.affects\)\.toLowerCase\(\)\.indexOf\(q\)/.test(S));
// The count went; the dot stayed. `How many` is answered by opening the item,
// `has this been changed` is not visible from the entries at all.
t('侧边栏不再显示词条数', !/'<span style="font-size:11px;opacity:\.65;flex:none;">' \+ count/.test(S));
t('改过的红点保留', /t\('theory\.modified'\)[\s\S]{0,160}border-radius:50%/.test(S));
// A MENU ITEM AND ITS HANDLER MUST LIVE IN THE SAME MENU. Moving the
// governing-category display from Binding to Analysis left the click handler
// behind, and the entry then looked perfectly normal while doing nothing —
// which no other gate would have caught, since the item, the switch and the
// setter all still existed. Every data-toggle should appear twice, once drawn
// and once caught, and the two should be near each other.
{
  const far = [];
  const lines = S.split('\n');
  const seen = {};
  // Only keys that are actually DRAWN with data-toggle are checked; a handler
  // may be written as closest('[data-toggle="x"]') or as a dispatch on
  // which === 'x', and either counts.
  const drawn = {};
  lines.forEach(function (line, i) {
    const m = line.match(/class="menu-dropdown-item[^"]*"[^>]*data-toggle="([a-z-]+)"/);
    if (m) drawn[m[1]] = i + 1;
  });
  lines.forEach(function (line, i) {
    let m = line.match(/closest\('\[data-toggle="([a-z-]+)"\]'\)/);
    if (!m) m = line.match(/which === '([a-z-]+)'/);
    if (!m || !(m[1] in drawn)) return;
    (seen[m[1]] = seen[m[1]] || []).push(i + 1);
  });
  Object.keys(drawn).forEach(function (k) {
    if (!seen[k]) far.push(k + ' 有渲染无处理');
    else {
      // Distance is a poor test — a long menu puts its own handler hundreds of
      // lines below. What matters is that no OTHER menu begins in between.
      // The nearest handler, not the first: a switch may be caught both in its
      // own menu and by a dispatch elsewhere, and the one in its own menu is
      // what makes the item work.
      const nearest = seen[k].reduce(function (a2, b2) {
        return Math.abs(b2 - drawn[k]) < Math.abs(a2 - drawn[k]) ? b2 : a2;
      });
      const lo = Math.min(drawn[k], nearest), hi = Math.max(drawn[k], nearest);
      let crossed = 0;
      for (let i = lo; i < hi - 1; i++) {
        if (/^\s*var dropdown = document\.createElement/.test(lines[i])) crossed++;
      }
      if (crossed) far.push(k + ' 的渲染与处理之间隔了 ' + crossed + ' 个菜单');
    }
  });

  t('每个菜单开关的渲染与处理成对且相邻' + (far.length ? '（' + far[0] + '）' : ''),
    far.length === 0);
}

// A NOTE ON COUNTING TRANSLATIONS. Many checks below ask that a string is
// defined in both complete languages by counting how many times its key
// appears. They were written as EXACTLY two, which was right while there were
// two dictionaries and became wrong the moment Spanish and Japanese were
// started: a third definition is the intended direction of travel, not a
// regression. They ask for AT LEAST two now. What they were ever protecting is
// that neither complete language is missing the string, and the i18n gate holds
// the stronger property — full symmetry between English and Chinese.

// ============================================================
// SKINS
// ------------------------------------------------------------
// A skin sets surfaces, chrome and the screen ink. Two things it must never
// touch, and both are asserted here rather than trusted: the analytic colours,
// which the legend explains and which must mean the same under every skin, and
// the export, which goes into a paper and is drawn in paper ink whatever the
// screen shows.
{
  // The eight colours that carry an analytic meaning. Derived by measurement
  // over several builds (v173d-v173i) for separation from the ink and from one
  // another; a skin restating any of them would undo that silently.
  const ANALYTIC = ['#E8730C','#E65100','#D90B91','#008000',
                    '#1565D8','#0F8A7E','#8E44AD','#C0392B'];

  const ti = S.indexOf('var THEMES = [');
  const tEnd = S.indexOf('\n  ];', ti);
  const themesSrc = ti < 0 ? '' : S.slice(ti, tEnd);

  // Six now: the four colour schemes plus two that change shape as well, since
  // a style and its palette were merged into one list rather than offered as
  // two axes. High contrast is among them and therefore cannot be combined with
  // a style — a real cost of merging, accepted deliberately.
  // NOT A FIXED COUNT. This has now gone red twice for the only reason a skin
  // gets added, which means the number was never the thing worth checking —
  // that every skin defines the same variables is, and a separate assertion
  // holds it. Four is the floor because the original colour schemes must not
  // be quietly dropped while adding styles.
  t('皮肤注册表存在，且不少于原有四套',
    (themesSrc.match(/^      key: '/gm) || []).length >= 4);

  // The one that matters most. An analytic colour inside a skin means two
  // screenshots can disagree about what magenta means.
  t('诊断色不得出现在皮肤注册表里',
    themesSrc !== '' && !ANALYTIC.some(function (c) {
      return new RegExp(c, 'i').test(themesSrc);
    }));

  // applyTheme SETS variables and never clears them, so a skin that omits one
  // inherits whatever the previous skin left behind — a fault that shows only
  // after switching, which is the hardest kind to notice.
  let names = null, uneven = [];
  (themesSrc.match(/vars: \{[\s\S]*?\n      \}/g) || []).forEach(function (blk, i) {
    const keys = (blk.match(/'--[\w-]+':/g) || []).map(function (k) { return k.slice(1, -2); }).sort();
    if (names === null) names = keys;
    else if (keys.join(',') !== names.join(',')) uneven.push(i);
  });
  t('每套皮肤定义的变量名完全一致' + (uneven.length ? '（第 ' + uneven[0] + ' 套不同）' : ''),
    names !== null && names.length > 0 && uneven.length === 0);

  // --bg-soft was referenced by the stylesheet and defined nowhere for a long
  // time, surviving only on its inline fallback. This is that class of fault.
  const cssEnd = S.indexOf('</style>');
  const css = S.slice(0, cssEnd);
  // THE WHOLE FILE, not only the stylesheet. Tokens are also used from inline
  // style attributes built in script — the help document sets its size and
  // leading that way — and scanning the CSS alone meant those went unchecked:
  // --doc-size and --doc-leading could have been referenced and defined nowhere
  // without a word from this. That is the class of fault the check exists for.
  const asked = Array.from(new Set((S.match(/var\((--[\w-]+)/g) || [])
    .map(function (m) { return m.slice(4); })))
    // Typefaces and radii are not colours: they are the same on every skin by
    // design, so they live outside the per-skin tables and would be reported
    // here as missing. The exception list is what keeps this check about
    // COLOUR, which is the thing that has to vary and therefore the thing that
    // can be forgotten in one table out of four.
    // NOT COLOURS: typefaces, radii, tracking and the spacing scale. They are
    // the same on every skin by design and live outside the per-skin tables, so
    // they would be reported here as missing. Matched by PREFIX rather than by
    // name — the list had to be extended four separate times as new scales were
    // added, each time after a red gate, which is a sign the rule was written
    // against the members instead of against the category.
    .filter(function (n) {
      return !/^--(serif|tree-serif|sans|mono)$/.test(n) &&
             !/^--(r|sp|label|bd|fw|ui|fs|brand|active|press|ease|canvas-pattern)/.test(n) &&
             // layout state the presentation writes at run time (a measured height), not a skin colour
             !/^--present-/.test(n) &&
             !/^--shadow-(panel|float|modal)$/.test(n);
    });
  const missing = asked.filter(function (n) { return names === null || names.indexOf(n) < 0; });
  t('样式表用到的每个颜色变量，四套皮肤都定义了' + (missing.length ? '（缺 ' + missing[0] + '）' : ''),
    missing.length === 0);

  // The export seam. Both accessors must hand back the frozen paper constant
  // when forExport is set; this is the whole of the guarantee that a figure
  // does not come out in whatever the screen happens to be wearing.
  t('导出取的是冻结的纸面墨色，不是皮肤',
    /function treeInk\(forExport\) \{ return forExport \? PAPER_INK : screenInk; \}/.test(S) &&
    /function treeInkStrong\(forExport\) \{ return forExport \? PAPER_INK_STRONG : screenInkStrong; \}/.test(S));
  t('纸面常量与纸面皮肤的墨色是同一个值',
    /var PAPER_INK = '#2C2A26';/.test(S) &&
    /var PAPER_INK_STRONG = '#1B1A17';/.test(S) &&
    // NOT A CHARACTER WINDOW. This has now failed twice for the only reason the
    // paper skin ever changes — a token being added to it — while the values it
    // checks were untouched, and each time the fix was to make the window
    // bigger. Cut the skin out by its own boundaries instead, so the distance
    // between the key and the value stops mattering at all.
    (function () {
      const start = S.indexOf("key: 'paper'");
      if (start < 0) return false;
      const stop = S.indexOf("key: 'plain'", start);
      const seg = S.slice(start, stop < 0 ? start + 4000 : stop);
      return /'--tree-line': '#2C2A26'/.test(seg) &&
             /'--tree-ink-strong': '#1B1A17'/.test(seg);
    })());

  // The canvas renderer must ask, not restate. A literal here would mean one
  // of the two renderers quietly stayed on paper ink, which is the v219 fault.
  t('主画布的默认墨色走存取器，不写字面量',
    inFunction('renderSubtreeSVG', /var inkColor = diag \|\| labelColorOf\(n, forExport\);/) &&
    inFunction('renderSubtreeSVG', /var lc1 = treeInk\(forExport\)/) &&
    inFunction('renderSubtreeSVG', /var lc2 = treeInk\(forExport\)/));

  // Screen-only colours must not reach the export builder.
  const ei = S.indexOf('function buildExportSVG(');
  const eEnd = S.indexOf('\n  function ', ei + 10);
  const exportSrc = ei < 0 ? '' : S.slice(ei, eEnd);
  t('导出构建里不出现任何屏幕用颜色',
    exportSrc !== '' && !/screen(Ink|InkStrong|Surface|Accent|Ghost|Glass|Faint)/.test(exportSrc));

  t('皮肤开关有 localStorage 键并默认纸面',
    /var THEME_KEY = 'merge\.syntaxtree\.theme\.v1';/.test(S) &&
    /return 'paper';/.test(S));
  // The skin moved from the View menu into Preferences in v235; drawing and
  // handling moved together, which is the fault v233g shipped by leaving a
  // handler behind. Asserted inside the dialog function by name, so that a
  // half-move leaves the rows drawn and inert somewhere else and is caught.
  t('皮肤四行画在偏好对话框里，并在同一个函数里接上 setTheme',
    inFunction('showPreferencesDialog', /choiceRow\('theme'/) &&
    inFunction('showPreferencesDialog', /if \(group === 'theme'\) setTheme\(value\)/));
  t('皮肤已从 View 菜单移走，没有留下失效的行',
    !/data-theme=/.test(S) && !/themeRow\(/.test(S));
  t('四套皮肤名称中英各一份',
    ['paper','plain','dark','contrast'].every(function (k) {
      return S.split("'view.theme." + k + "': ").length - 1 >= 2;
    }));
}


// ============================================================
// PREFERENCES
// ------------------------------------------------------------
// Theory settings say what the grammar is; Preferences says what the program
// looks like and remembers. The line between them is that NOTHING REACHABLE
// FROM PREFERENCES MAY CHANGE A VERDICT. That is not self-enforcing — the
// checks are persisted in localStorage exactly as the skin is, and a reset
// that swept the whole namespace would switch them and quietly alter what a
// tree is reported to violate.
{
  const ri = S.indexOf('var STORAGE_KEY_REGISTRY = [');
  const rEnd = S.indexOf('\n  ];', ri);
  const regSrc = ri < 0 ? '' : S.slice(ri, rEnd);
  // Reads the reset group too. The first version of this parsed only key and
  // kind, so every entry came back with reset undefined and three assertions
  // failed against a correct registry.
  const entries = (regSrc.match(/\{ key: '[^']+',\s*kind: '\w+',\s*reset: (?:'\w+'|null)/g) || [])
    .map(function (m) {
      const p2 = m.match(/\{ key: '([^']+)',\s*kind: '(\w+)',\s*reset: (?:'(\w+)'|null)/);
      return { key: p2[1], kind: p2[2], reset: p2[3] === undefined ? null : p2[3] };
    });

  t('localStorage 键有统一的分类注册表', entries.length > 0);

  // The count in the documentation was wrong for twenty builds because there
  // was nowhere to check it against. Now there is, and this is the check.
  const declared = Array.from(new Set(
    (S.match(/[A-Z_]+KEY = '([^']+)'/g) || []).map(function (m) {
      return m.match(/'([^']+)'/)[1];
    })));
  const unclassified = declared.filter(function (k) {
    return !entries.some(function (e) { return e.key === k; });
  });
  t('每个写进 localStorage 的键都分了类' +
    (unclassified.length ? '（漏 ' + unclassified[0] + '）' : ''),
    declared.length > 0 && unclassified.length === 0);

  // THE LINE IS NOW TWO LINES, because there are two resets and they answer
  // different questions. Appearance is what Preferences itself sets and must
  // never reach a judgement — that is the same guarantee as before. Menu is
  // everything the top menus write and DOES include the judgement switches,
  // which is precisely why it is a separate button rather than a widening of
  // the first one.
  const appearance = entries.filter(function (e) { return e.reset === 'appearance'; }).map(function (e) { return e.key; });
  const menuSet = entries.filter(function (e) { return e.reset === 'menu'; }).map(function (e) { return e.key; });

  const leaked = appearance.filter(function (k) {
    return /(Check|bindingDomainMode|projectionMode|specialLexicon|autosave)/.test(k);
  });
  t('恢复外观碰不到任何判定、理论或文档的键' +
    (leaked.length ? '（混进 ' + leaked[0] + '）' : ''),
    appearance.length > 0 && leaked.length === 0);

  const menuLeak = menuSet.filter(function (k) { return /(specialLexicon|autosave)/.test(k); });
  t('恢复菜单设置碰不到文档与理论设定' +
    (menuLeak.length ? '（混进 ' + menuLeak[0] + '）' : ''),
    menuSet.length > 0 && menuLeak.length === 0);

  // Every key is either in a group or explicitly in neither. A key added
  // without a reset field would silently join no group and never be reset.
  const ungrouped = entries.filter(function (e) {
    return e.reset !== 'appearance' && e.reset !== 'menu' && e.reset !== null;
  });
  t('每个键都明确归入某一组或明确不归' +
    (ungrouped.length ? '（' + ungrouped[0].key + '）' : ''),
    ungrouped.length === 0);

  t('两个重置各取自己那一组，不清整个命名空间',
    /storageKeysForReset\(resetGroup\)/.test(S) &&
    !/localStorage\.clear\(\)/.test(S));

  // Removing the keys and reloading is what keeps the defaults in ONE place.
  t('重置靠删键重载，不第二次抄写默认值',
    inFunction('resetStoredPreferences', /removeItem/) &&
    inFunction('resetStoredPreferences', /location\.reload\(\)/));
  t('重载前先同步存下当前的树，存不下就不重置',
    inFunction('resetStoredPreferences', /serializeState\(\)[\s\S]{0,200}saved = true/) &&
    inFunction('resetStoredPreferences', /if \(!saved[\s\S]{0,120}return;/));

  // Two buttons, armed separately, so confirming one cannot be mistaken for
  // confirming the other.
  t('两个按钮各自独立确认',
    inFunction('showPreferencesDialog', /if \(resetArmed !== g\) \{ resetArmed = g; renderDetail\(\); return; \}/) &&
    inFunction('showPreferencesDialog', /resetStoredPreferences\(g\);/));

  t('语言的两个入口共用 setLang',
    inFunction('showPreferencesDialog', /setLang\(value\)/) &&
    (S.match(/localStorage\.setItem\(LANG_KEY/g) || []).length === 1);

  // THE LINE IS BETWEEN READING AND SETTING. A dialog being read can be
  // dismissed with a stray click and nothing is lost; a dialog where settings
  // are being changed and panes navigated must not vanish from under the
  // reader. Preferences closed on its backdrop while Theory settings did not,
  // which is the same dialog shell behaving two ways. Help and the small
  // include-annotations confirmation still close on their backdrop, which is
  // correct for what they are and is deliberately not swept in here.
  t('设置类对话框不因点击遮罩而关闭',
    !inFunction('showPreferencesDialog', /target === overlay/) &&
    !inFunction('showSpecialLexiconDialog', /target === overlay/));

  t('偏好设置在 File 菜单里画出并在同处接上',
    /data-action="preferences"[\s\S]{0,600}closest\('\[data-action="preferences"\]'\)[\s\S]{0,120}showPreferencesDialog\(\)/.test(S));
  t('偏好设置与理论设定是两个入口，不是一个',
    /t\('menu\.preferences'\)/.test(S) && /t\('menu\.theorySettings'\)/.test(S));
  t('偏好设置的文案中英各一份',
    ['prefs.title','prefs.appearance','prefs.interface','prefs.reset',
     'prefs.reset.appearance','prefs.reset.appearance.what',
     'prefs.reset.menu','prefs.reset.menu.what',
     'prefs.reset.confirm','menu.preferences'
    ].every(function (k) { return S.split("'" + k + "': ").length - 1 >= 2; }));

  // Laid out with a sidebar now, the same shape as Theory settings: one
  // scrolling column had reached the point where a reader had to read all of
  // it to find any of it. The panes are declared rather than written out, so
  // adding one is one entry and cannot be half-added.
  t('偏好设置分版面，且版面是声明式的',
    /var PREF_PANES = \[/.test(S) &&
    inFunction('showPreferencesDialog', /data-navkey="' \+ pane\.key/) &&
    inFunction('showPreferencesDialog', /selectedPane = nav\.getAttribute\('data-navkey'\)/));
  // The wheel lives in the shared row builder, so Preferences and the per-tree
  // defaults get it together and cannot drift on whether a colour outside the
  // presets can be chosen at all.
  t('色板行带色轮，且只有一个构造函数',
    inFunction('colorSwatchRow', /class="node-color-wheel/) &&
    (S.match(/function colorSwatchRow\(/g) || []).length === 1);
  // input, not click, and no redraw while the pointer is still in the picker —
  // redrawing destroys the input being dragged, which is the fault the format
  // bar shipped with in v240.
  t('色轮走 input 且拖动时不重绘',
    /overlay\.addEventListener\('input', function\(ev\) \{[\s\S]{0,320}applyDefaultColor/.test(S) &&
    !/renderDetail\(\);\s*\n\s*\}\);\s*\n\s*overlay\.addEventListener\('input'/.test(S));
  // ONE CONTROL. Setting a default and seeing nothing happen is
  // indistinguishable from a control that does not work, which is how the
  // split into a per-tree entry and a new-document entry was actually
  // experienced. The single control sets both.
  t('默认颜色只有一个入口',
    !/data-action="doc-colors"/.test(S) && !/function showDocColorsDialog/.test(S) &&
    (S.match(/function applyDefaultColor\(/g) || []).length === 1);
  t('设一次同时改当前树与新建初值',
    inFunction('applyDefaultColor', /setNewDocColor\(isLabel \? NEW_LABEL_COLOR_KEY : NEW_WORD_COLOR_KEY, value\);/) &&
    inFunction('applyDefaultColor', /if \(isLabel\) docLabelColor = value; else docWordColor = value;/));

  t('四个版面各有一份中英名称',
    ['prefs.appearance','prefs.newDocColors','prefs.interface','prefs.reset'
    ].every(function (k) { return S.split("'" + k + "': ").length - 1 >= 2; }));
}


// ============================================================
// THE BUILD NUMBER
// ------------------------------------------------------------
// It lived only inside the newest console.log line, where a reader cannot see
// it and nothing else could be checked against it. CITATION.cff, which is what
// GitHub hands to anyone clicking Cite this repository, therefore sat at 210e
// for thirty builds. One declaration now, and everything else compared to it.
{
  const dec = S.match(/var BUILD_VERSION = '(v[\w.]+)';/);
  t('构建号有唯一的声明', !!dec);

  // The newest build note is the FIRST console.log — they are prepended.
  const newest = S.match(/console\.log\('\[Syntax Builder\] build (v[\w.]+) /);
  t('构建号与最新一条变更记录一致' +
    (dec && newest && dec[1] !== newest[1] ? '（声明 ' + dec[1] + '，记录 ' + newest[1] + '）' : ''),
    !!dec && !!newest && dec[1] === newest[1]);

  t('Help 里显示正式版本号与构建号', inFunction('showHelpDialog', /'Syntax Builder ' \+ RELEASE_VERSION \+ ' \(build ' \+ BUILD_VERSION/));

  // The release number is for readers outside the project, so it follows
  // the convention they know: three numbers, nothing else.
  const rel = S.match(/var RELEASE_VERSION = '([^']*)';/g);
  const relVal = rel && rel.length === 1 ? rel[0].match(/'([^']*)'/)[1] : null;
  t('正式版本号有唯一的声明，且是三段数字' + (relVal && !/^\d+\.\d+\.\d+$/.test(relVal) ? '（写着 ' + relVal + '）' : ''),
    !!relVal && /^\d+\.\d+\.\d+$/.test(relVal));

// --- NOTHING SWITCHED ON IS SAID, NOT LEFT SILENT --------------------------
// Every check defaults to off. Silent, that state and "checked, no faults"
// are the same screen, and a fresh install reads its first tree as passing.
t('没有任何检查开启时，管线会告诉提示条',
  inFunction('render', /updateBindingNotice\(\[\], 0, true\);/));
// The panel is a drag handle; a close button that let mousedown through would
// start a drag on every close. Window-bounded because the two lines are
// adjacent by design; if this reddens on an unrelated edit, look here first.
t('空闲提示的关闭钮不会触发拖动',
  inFunction('updateBindingNotice', /binding-notice-dismiss[\s\S]{0,300}mousedown[\s\S]{0,60}stopPropagation/));
t('空闲提示不用报错的配色',
  /\.binding-notice\.notice-quiet \{[^}]*color: var\(--ink\)[^}]*background: var\(--glass-strong\)/.test(S) &&
  inFunction('updateBindingNotice', /classList\.add\('notice-quiet'\)/));

  // --- THE GETTING STARTED DRAWERS ---------------------------------------
  // A drawer that opens nothing has the look of a finished control, which is
  // the failure this file exists for. Pinned: the header is on the path that
  // draws, and clicking one flips its own state and redraws.
  t('抽屉出现在真正被画的那条路径上，且读的是该节自己的正文',
    inFunction('showHelpDialog', /sec\.accordion \? startAccordion\(sec\.body, sec\.key\)/) &&
    inFunction('startAccordion', /wrap\.innerHTML = t\(bodyKey\);/));
  // Two accordions share one open-state map; keyed by section, or the third
  // drawer of one opens the third drawer of the other.
  t('抽屉状态按节区分',
    inFunction('startAccordion', /sectionKey \+ ':' \+ i/));
  t('点抽屉标题会翻转它自己的状态并重画',
    inFunction('showHelpDialog', /closest\('\[data-helpstep\]'\)/) &&
    inFunction('showHelpDialog', /openHelpStep\[sk\] = !openHelpStep\[sk\];[\s\S]{0,120}renderDetail\(\);/));
  // The sections are read out of the body markup rather than out of a second
  // set of i18n keys, so a translation that stops opening its paragraphs with
  // a bold topic must lose the DRAWER and keep the TEXT. Without this branch
  // such a paragraph would vanish from the panel and no gate would notice,
  // because the string it came from is still defined and still symmetric.
  t('段落没有粗体开头时照样把正文画出来',
    inFunction('startAccordion', /tagName !== 'B'[\s\S]{0,200}para\.innerHTML/));

  // Read from the repository, not from the file under test, so that checking a
  // scratch copy still compares against the real citation file.
  let cff = null;
  try { cff = fs.readFileSync(path.join(__dirname, '..', 'CITATION.cff'), 'utf8'); } catch (e) {}
  const cffVer = cff && cff.match(/^version:\s*"([^"]+)"/m);
  // RELEASE+BUILD, the semantic-versioning form for build metadata: the
  // citation names the release a reader can download and still pins the build.
  const relDec = S.match(/var RELEASE_VERSION = '([^']*)';/);
  const cffWant = dec && relDec ? relDec[1] + '+' + dec[1].slice(1) : null;
  t('CITATION.cff 的版本是正式版本号加构建号' +
    (cffWant && cffVer && cffVer[1] !== cffWant ? '（引用文件写着 ' + cffVer[1] + '，应为 ' + cffWant + '）' : ''),
    !!cffWant && !!cffVer && cffVer[1] === cffWant);
}

// ============================================================
// UNEXPORTED CHANGES
// ------------------------------------------------------------
// localStorage survives a reload and little else — Safari clears the storage
// of a site left alone for seven days, and none of it follows a reader to
// another machine. Closing the tab is where an unexported tree is lost.
{
  // ONE PLACE. scheduleAutosave is already the sole route every document change
  // takes, so a new editing command cannot forget to mark the document dirty.
  // Setting the flag anywhere else would mean there are now two routes and the
  // guarantee is gone.
  t('脏标记只设在 scheduleAutosave 一处',
    (S.match(/docDirty = true/g) || []).length === 1 &&
    inFunction('scheduleAutosave', /docDirty = true/));

  t('存成文件与打开文件都会清掉脏标记',
    /onSaved: function\(finalName\) \{ setDocName\(finalName\); markDocumentSaved\(\); \}/.test(S) &&
    /if \(file && file\.name\) setDocName\(file\.name\);\s*\n\s*markDocumentSaved\(\);/.test(S));

  t('启动不算改动',
    /snapshot\(\);\s*\n\s*render\(\);\s*\n\s*\}\s*\n[\s\S]{0,200}markDocumentSaved\(\);/.test(S));

  t('空文档不提示', /if \(Object\.keys\(nodes\)\.length === 0\) return;/.test(S));

  // Restore defaults reloads on purpose and has already written the tree out.
  // Without this it would be met with a browser warning, which would make a
  // deliberate action look like a mistake.
  t('恢复默认时抑制离开提示',
    /if \(suppressUnloadPrompt\) return;/.test(S) &&
    inFunction('resetStoredPreferences', /suppressUnloadPrompt = true;/));
}


// ============================================================
// DESTRUCTIVE CONFIRMATION
// ------------------------------------------------------------
// Deleting a subtree asks in a bubble beside the node rather than in a system
// dialog. The bubble is asynchronous where confirm() was not, so the operation
// is split into an asker and a doer — and the fault that split invites is that
// some later caller reaches the doer directly and the question disappears.
{
  // Comments below discuss confirm() by name, so this has to look at code only
  // — the first version of this assertion failed on its own explanation.
  const codeOnly = require('./srcprep').stripNonCode(S)
    .replace(/confirmAtNode/g, '').replace(/promptForFilename/g, '').replace(/legacyPromptDownload/g, '');
  t('不再使用系统 confirm', !/[^.\w]confirm\s*\(/.test(codeOnly));
  // The last native dialog in the program. It was not an edge case: the API
  // that avoids it is Chromium-only, so this was the save path on Firefox,
  // Safari and every mobile browser.
  t('不再使用系统 prompt', !/[^.\w]prompt\s*\(/.test(codeOnly));

  // The asker must be the only route in. If a call site is ever repointed at
  // performDeleteSubtree, a subtree goes without being asked about.
  const callers = (S.match(/performDeleteSubtree\(/g) || []).length;
  t('删除的执行体只被询问方调用（含定义共 3 处）' + (callers !== 3 ? '（实为 ' + callers + '）' : ''),
    callers === 3 &&
    inFunction('deleteSubtreeFromTree', /if \(descCount === 0\) \{ performDeleteSubtree\(nodeId\); return; \}/) &&
    inFunction('deleteSubtreeFromTree', /confirmAtNode\(nodeId,/));

  // Only when more than the node itself goes. A leaf is cheap and undoable,
  // and asking every time is how a confirmation stops being read.
  t('只有子树才问，单节点直接删', inFunction('deleteSubtreeFromTree', /descCount === 0/));

  // A destructive action must never proceed unasked, so a node that cannot be
  // located on screen gets a centred bubble rather than no bubble.
  t('锚点找不到时仍然弹出气泡，不静默执行',
    inFunction('openBubble', /if \(anchorEl\) \{[\s\S]{0,220}\} else \{[\s\S]{0,200}wrapRect/));

  t('确认文案不经由 innerHTML', inFunction('confirmAtNode', /\.textContent = message;/));
  // The tail is what makes the bubble point rather than merely sit nearby, and
  // it can only be placed after positionPopup has run: that function centres
  // the bubble on the anchor, clamps it to the canvas edges, and flips it above
  // the anchor when there is no room below, so neither the tail's end nor its
  // offset is known before then.
  // The shell is shared by both bubbles now, so these move to it. Two copies of
  // the tail logic would be two places for it to be got wrong.
  t('尾巴在定位之后才计算朝向与位置',
    inFunction('openBubble', /positionPopup\(popup[\s\S]{0,1400}tail-up' : 'tail-down'/));
  t('没有锚点时不画尾巴，不指向空处',
    inFunction('openBubble', /if \(!anchorEl\) \{[\s\S]{0,160}tail-none/));
  t('两个气泡共用同一个外壳与同一套按键',
    (S.match(/openBubble\(/g) || []).length === 3 &&
    (S.match(/wireBubbleKeys\(popup/g) || []).length === 3);
  t('暂存区批量删除也会确认',
    inFunction('deleteStashSubtrees', /confirmAtNode\(rootIds\[0\]/) &&
    inFunction('deleteStashSubtrees', /if \(total <= 1\) \{ performDeleteStashSubtrees/));
  // Pinned to the fact rather than to a number: an exact count of references
  // fails every time a new caller appears, which says nothing about whether the
  // counter is still shared. What matters is that nobody counts a subtree by
  // walking it themselves again.
  t('子树计数只有一个实现，没人再自己走一遍',
    (S.match(/function countSubtreeNodes\(/g) || []).length === 1 &&
    (S.match(/countSubtreeNodes\(/g) || []).length >= 4 &&
    !/c \+= 1 \+ count\(n\.children\[i\]\)/.test(S));
  t('灰色语迹跟着皮肤走，导出仍取纸面值',
    /forExport \? PAPER_TRACE_GREY : screenTraceGrey/.test(S) &&
    /var PAPER_TRACE_GREY = '#888888';/.test(S));
  // .popup caps its height and sets overflow-y:auto, which would cut the tail
  // off, since the tail hangs outside the box on purpose.
  t('气泡的溢出是可见的，否则尾巴会被裁掉',
    /\.popup\.bubble \{[\s\S]{0,400}overflow: visible;/.test(S));
  t('确认按钮两语各一份',
    ["confirm.delete", "confirm.cancel"].every(function (k) {
      return S.split("'" + k + "': ").length - 1 >= 2;
    }));
}


// ============================================================
// TELLING THE READER BEFORE, AND AFTER
// ------------------------------------------------------------
// Two halves of the same idea. Before: an action that cannot work should say so
// rather than be clicked and then apologise. After: an action that did work
// should say what it did and that it can be taken back.
{
  // Greying an item that still answers a click is worse than not greying it —
  // the reader is told the action is unavailable and it happens anyway.
  t('变灰的菜单项真的不可点，不只是看起来灰',
    /\.menu-dropdown-item\.disabled \{[\s\S]{0,260}pointer-events: none;/.test(S));

  // One predicate. Four export routes and Present each used to discover the
  // empty canvas by trying, and five copies of that test would drift.
  t('有没有树只有一个判断依据',
    (S.match(/function hasDrawableTree\(/g) || []).length === 1 &&
    (S.match(/hasDrawableTree\(\)/g) || []).length >= 3);
  t('空画布时导出各项与演示都事先变灰',
    /var noTree = hasDrawableTree\(\) \? '' : ' disabled';/.test(S) &&
    (S.match(/'\+ noTree \+'|' \+ noTree \+ '/g) || []).length === 5 &&
    /btnPresent'\)\.disabled = !hasDrawableTree\(\)/.test(S));

  // The undo hint is what lets the question before a deletion stay rare: a
  // warning and a way back are alternatives, and the way back costs less.
  t('两处删除之后都告知数量与撤销',
    (S.match(/noticeDeleted\(/g) || []).length === 3 &&
    inFunction('performDeleteSubtree', /noticeDeleted\(removed\)/) &&
    inFunction('performDeleteStashSubtrees', /noticeDeleted\(removed\)/));
  // The count has to be taken before the nodes are gone.
  t('删除前先取数，事后取会数到空',
    inFunction('performDeleteSubtree', /var removed = countSubtreeNodes\(nodeId\);[\s\S]{0,4000}noticeDeleted\(removed\)/));
  // Cmd on a Mac, Ctrl elsewhere. The formatter already existed; a second
  // hand-written label would tell half the readers to press a key they lack.
  t('撤销键的写法走既有的平台格式化，不手写',
    inFunction('noticeDeleted', /fmtShortcut\('Mod\+Z'\)/));
  t('删除提示两语各一份', S.split("'notice.deleted': ").length - 1 >= 2);
}


// ============================================================
// THE DIALOG SHELL
// ------------------------------------------------------------
// Two families of floating thing, and they are not two ways of writing one
// thing: the dialog shell is modal and covers the canvas, because it speaks
// about the whole document or the whole program, while a popup sits beside the
// node it speaks about and leaves the canvas visible. That distinction is worth
// keeping, so this checks the shell is coherent, NOT that the two are merged.
{
  // The shell was called brackets-* because the bracket importer was written
  // first and everything else borrowed its styling, which left Preferences
  // wearing a class named after brackets. A rename's only real risk is a missed
  // occurrence leaving one dialog unstyled, so both halves are pinned.
  t('外壳类不再叫 brackets-',
    !/\bbrackets-(overlay|dialog|head|foot|title|x|btn)\b/.test(S));

  // Bracket-specific classes keep their names because they really are about
  // brackets — a rename that swept those too would have been a different and
  // worse change.
  t('括号专属的类保留原名',
    /\bbrackets-report\b/.test(S) && /\bbrackets-seg\b/.test(S) && /\bbr-err\b/.test(S));

  // Every dialog must use the same shell. A missed rename shows up here as a
  // dialog that no longer builds an overlay.
  const shellUsers = ['showBracketImportDialog', 'showBracketExportDialog',
                      'showHelpDialog', 'showPreferencesDialog', 'showSpecialLexiconDialog'];
  const missing = shellUsers.filter(function (fn) {
    return !inFunction(fn, /className = 'dialog-overlay'/);
  });
  t('五个对话框都用同一个外壳' + (missing.length ? '（' + missing[0] + ' 没有）' : ''),
    missing.length === 0);

  // The CSS has to define what the markup asks for. This is the failure a
  // rename actually produces: markup renamed, stylesheet not, dialog unstyled.
  const cssEnd = S.indexOf('</style>');
  const css = S.slice(0, cssEnd);
  const needed = ['dialog-overlay', 'dialog-box', 'dialog-head', 'dialog-foot',
                  'dialog-title', 'dialog-close', 'dialog-btn'];
  const undefinedCls = needed.filter(function (c) { return css.indexOf('.' + c) < 0; });
  t('外壳的每个类样式表里都有定义' + (undefinedCls.length ? '（缺 .' + undefinedCls[0] + '）' : ''),
    undefinedCls.length === 0);
}


// ============================================================
// NODE COLOUR
// ------------------------------------------------------------
// A reader may paint labels and words: a teacher marking the constituent under
// discussion, a handout that wants one colour for labels and another for words.
// Three layers — per node, per document, and a preference that seeds a NEW
// document — and which layer a value lives in decides whether it exports and
// whether it can restyle somebody else's tree.
{
  // THE ONE THAT MATTERS MOST. When the engine has something to say about a
  // node it says it in the colour the legend explains, whatever the reader
  // painted that node. Otherwise a highlight could impersonate a verdict.
  t('诊断色压过用户色',
    inFunction('renderSubtreeSVG', /var inkColor = diag \|\| labelColorOf\(n, forExport\);/) &&
    inFunction('renderSubtreeSVG', /var wordInk = diag \|\| wordColorOf\(n, forExport\);/));
  t('诊断色仍只在屏幕上出现', inFunction('renderSubtreeSVG', /var diag = null;\s*\n\s*if \(!forExport\) \{/));

  // Document data, so it exports — the opposite of a skin, and the reason
  // these are not kept with one. There is no forExport branch in the chain.
  t('用户色属于文档，导出照用',
    /return n\.labelColor \|\| docLabelColor \|\| treeInk\(forExport\);/.test(S) &&
    /return n\.wordColor \|\| docWordColor \|\| treeInk\(forExport\);/.test(S));
  t('文档默认色随文件存取',
    /docLabelColor: docLabelColor,/.test(S) &&
    /docLabelColor = data\.docLabelColor \|\| null;/.test(S));

  // Reading the preference anywhere else would restyle a tree on opening, and
  // the same file would look different to two people.
  // Read at the two places a BLANK tree begins and nowhere else. Reading it
  // when a file is opened would restyle a tree belonging to someone else.
  // Startup was the gap: a blank canvas there never went through newDocument,
  // so on a browser opening the program for the first time the stored default
  // was never read at all.
  t('初值只在开始一棵空树时读，且只有一处实现',
    (S.match(/function seedNewDocumentColors\(/g) || []).length === 1 &&
    (S.match(/seedNewDocumentColors\(\)/g) || []).length === 3 &&
    inFunction('newDocument', /seedNewDocumentColors\(\);/));

  // The swatches were measured, not picked: 4.0 contrast against every skin's
  // canvas, 32 dE from all eight analytic colours, 25 dE from each other.
  // TWO SETS NOW, one for light grounds and one for dark, with NODE_COLORS
  // pointing at whichever the canvas calls for. The light one is the palette
  // these checks were written about — the same six inks — so it is the one they
  // follow; a companion check below holds the dark set to the same rules.
  const pal = S.match(/var NODE_COLORS_LIGHT = \[([^\]]+)\]/);
  const palDark = S.match(/var NODE_COLORS_DARK\s*= \[([^\]]+)\]/);
  t('色板是六个具名色', !!pal && (pal[1].match(/'#[0-9a-fA-F]{6}'/g) || []).length === 6);
  // EVERY comparison against the palette goes through normalizeHexColor, which
  // lower-cases. Written in upper case the palette matched only the one entry
  // with no letters in it, so choosing any other preset moved the selected
  // mark onto the wheel as though a custom colour had been picked.
  // ONE PALETTE FOR TEXT AND FOR ANNOTATIONS. Text and a drawn shape get marked
  // for the same reasons and often in the same figure; two palettes meant a
  // highlight on a word and a box around it could not be made to match.
  t('文字与标注用同一张色板',
    (function () {
      const ann = S.match(/var presets = \[([^\]]+)\]/);
      const node = S.match(/var NODE_COLORS_LIGHT = \[([^\]]+)\]/);
      if (!ann || !node) return false;
      const norm = function (m) {
        return (m.match(/#[0-9a-fA-F]{6}/g) || []).map(function (c) { return c.toLowerCase(); }).join(',');
      };
      return norm(ann[1]) === norm(node[1]);
    })());
  // The same conic icon too, so the control is recognisable in both places.
  t('两处色轮是同一个圆锥渐变图标',
    (S.match(/conic-gradient\(from 0deg, red, yellow, lime, cyan, blue, magenta, red\)/g) || []).length >= 2);

  t('色板本身是小写，否则比较对不上',
    !!pal && (pal[1].match(/'#[0-9a-f]{6}'/g) || []).length === 6);
  t('色板里没有任何一个诊断色',
    !!pal && !['#E8730C','#E65100','#D90B91','#008000','#1565D8','#0F8A7E','#8E44AD','#C0392B']
      .some(function (c) { return pal[1].toUpperCase().indexOf(c) >= 0; }));

  // Branch lines are structure and follow the skin; fixing them in the document
  // would make the tree invisible under the dark skin.
  t('连线不随文档着色，仍跟皮肤',
    inFunction('renderSubtreeSVG', /var lc1 = treeInk\(forExport\)/) &&
    !/lineColor \|\| docLineColor/.test(S));

  t('色板行由构造函数产出，不手写',
    (S.match(/colorSwatchRow\(/g) || []).length >= 3);
  t('默认颜色在偏好设置里，Tree 菜单不再有第二处',
    inFunction('showPreferencesDialog', /NEW_LABEL_COLOR_KEY/) &&
    !/t\('tree\.defaultColors'\)/.test(S));
  // Colour on part of a label — only the N of an NP, one of three word lines —
  // rides the rich-text runs the format bar already writes, so it is stored in
  // the label markup and exports with it, needing no field of its own.
  t('run 携带颜色并输出到 tspan',
    inFunction('richToRuns', /color: ctx\.color/) &&
    inFunction('runsToSvgTspans', /if \(r\.color && !suppressColor\)/));

  // The same rule as for whole nodes, one level down. Without this a coloured
  // letter inside a label would survive a verdict and the legend would be
  // lying about that node.
  t('诊断色也压过 run 上的颜色',
    (S.match(/runsToSvgTspans\([A-Za-z]+, [A-Z_]+FONT_SIZE, false, !!diag\)/g) || []).length === 3 &&
    /wordTspansForNode\(n, WORD_FONT_SIZE, false, !!diag\)/.test(S));
  // Present and the export have no diagnostics, so they must NOT suppress —
  // a coloured word has to survive into the figure.
  t('导出与演示不压制 run 颜色',
    inFunction('buildPresentInnerSVG', /runsToSvgTspans\(labelRuns, LABEL_FONT_SIZE, false\)/));

  // execCommand writes FONT in one browser and an inline style in another, and
  // it cannot remove a colour at all, so there would be no way back to the
  // default. One shape is written; both are read, for files and pastes.
  t('取色不走 execCommand',
    !/execCommand\('foreColor'|execCommand\("foreColor"/.test(S) &&
    inFunction('applyRunColor', /out\.style\.color = color;/));
  t('清除颜色是真的清除，不是涂成墨色',
    inFunction('applyRunColor', /out = document\.createDocumentFragment\(\);/));
  // surroundContents throws whenever a selection starts inside one element and
  // ends inside another, which is the ordinary case once part of a word is bold.
  // Code only — the comment explaining why surroundContents is wrong contains
  // the word, and the first version of this assertion caught its own reasoning.
  // The same mistake as the confirm() gate made in v236.
  t('包裹选区用 extractContents，不用 surroundContents',
    inFunction('applyRunColor', /range\.extractContents\(\)/) &&
    !/surroundContents/.test(require('./srcprep').stripNonCode(S)));
  // Three swatch rows now draw from the one table: the node menu, the two
  // dialogs, and the format bar. Pinned to there being ONE table, not to a
  // count of the places that read it, which would break on the next reader.
  t('所有色板取自同一个色表',
    (S.match(/var NODE_COLORS_LIGHT = \[/g) || []).length === 1 &&
    (S.match(/NODE_COLORS\[ci\]/g) || []).length >= 3);
  // The dark set is the same six hues lightened, not a second palette: a figure
  // must keep its meaning when the reader changes skin. Same count, same rules.
  t('深底色板同为六色且小写',
    !!palDark && (palDark[1].match(/'#[0-9a-f]{6}'/gi) || []).length === 6);
  t('深底色板按画布明暗自动选用，不靠皮肤名单',
    /NODE_COLORS = isDarkColor\(th\.vars\['--bg-canvas'\]\)/.test(S));

  // The seven chips that used to live in the format bar are one button and a
  // popup now: colour is used far less often than bold, and a permanent row of
  // swatches made the bar read as a palette with some text controls attached.
  // The menu is built at open time now, so there is no element with an id for
  // it to find; the assertion checks the button and the absence of the old row.
  t('格式栏里是一个颜色按钮，不是一排色块',
    /id="fmtColorBtn"/.test(S) && !/class="fmt-colors"/.test(S) &&
    /function openColorMenu\(/.test(S));
  t('弹层里既有预设也有色轮',
    inFunction('bindFormatBar', /class="fmt-color-grid"/) &&
    inFunction('bindFormatBar', /input type="color" data-role="wheel"/));

  // The advice that used to sit here — Delta-E to the analytic colours and a
  // contrast check — was removed at the request of the author: a reader who
  // picks the same colour the engine uses has made their own choice, and the
  // legend names every analytic colour on the canvas anyway. The presets are
  // still the measured six; nothing now recomputes that at build time.
  t('自定义色不再被程序评判', !/function colorAdvice/.test(S) && !/fmt\.color\.warn/.test(S));
  // The colour button must NOT be a .fmt-btn. The generic loop reads data-fmt,
  // ran execCommand(null) on it and then fired the live-change handler, which
  // re-renders and replaces the editable — after which the saved range pointed
  // at detached nodes and every colour silently did nothing. That was v240.
  // The fault was the colour button being bound by the loop that executes a
  // data-fmt command: it has none, so the loop ran execCommand on null and then
  // fired live-change, which re-renders and replaces the editable, leaving the
  // saved range pointing at detached nodes. The first repair took the class
  // away, which also took away every bit of styling the bar gives. The loop is
  // scoped to buttons carrying a command instead — that is the real line.
  t('通用循环只绑定带 data-fmt 的按钮',
    /bar\.querySelectorAll\('\.fmt-btn\[data-fmt\]'\)/.test(S) &&
    !/<button class="fmt-btn" id="fmtColorBtn"/.test(S));

  // A document-level mousedown closes the active popup whenever the press
  // lands outside it. The format bar survives by stopping propagation at its
  // own edge; this menu is mounted on the body and has to do the same, or
  // pressing in it tears down the editable being coloured.
  // THE WHEEL MUST NOT DEPEND ON WHERE FOCUS WENT. Opening a native colour
  // picker moves focus somewhere that differs by browser and by timing —
  // sometimes the input, sometimes the body once the operating system dialog
  // takes over — so a blur guard that inspects document.activeElement makes
  // the wheel work only sometimes, which is exactly how it behaved. Ownership
  // is recorded when the menu opens and the guard consults that instead.
  t('菜单开着时失焦守卫不追问焦点',
    /if \(colorMenuOwnerEl\) return;/.test(S) &&
    !/activeElement\.classList\.contains\('fmt-btn'\)/.test(S) &&
    !/ae\.closest\('\.fmt-color-menu'\)/.test(S));
  t('所有权在任何东西能移动焦点之前就记下',
    inFunction('bindFormatBar', /colorMenuOwnerEl = richEditFocusedEl;/));
  t('上色取的是记下的字段，不是当前持有焦点的东西',
    inFunction('bindFormatBar', /var el = richEditFocusedEl \|\| colorMenuOwnerEl;/));
  // Ownership blocks teardown, so the menu must be dismissable some other way
  // or the bar stays enabled over a field nobody is in.
  t('点到别处会关掉颜色菜单并交还所有权',
    /if \(colorMenu\.contains\(e\.target\) \|\| colorBtn\.contains\(e\.target\)\) return;/.test(S) &&
    /colorMenuOwnerEl = null;/.test(S));

  t('弹层自己拦住冒泡，否则会拆掉节点弹层',
    /e\.stopPropagation\(\);\s*\n\s*\/\/ The wheel keeps its default/.test(S));
  // Mounted on the body, so the stacking context the format bar creates cannot
  // clip it or cover it.
  t('弹层挂在 body 上并按按钮位置定位',
    inFunction('bindFormatBar', /document\.body\.appendChild\(m\);/) &&
    inFunction('bindFormatBar', /colorBtn\.getBoundingClientRect\(\)/));
  // Rebuilding the markup destroys the input the reader is still dragging in.
  // inFunction slices to the next declaration, which for a nested function
  // runs past its own end; the check is scoped to the input handler instead.
  t('拖动色轮时不重建弹层标记',
    /m\.addEventListener\('input', function \(e\) \{[\s\S]{0,220}commitColor\(wheel\.value\);/.test(S.replace(/function\(e\)/g, 'function (e)')) &&
    !/drawColorMenu/.test(S));
  t('色轮保留自身 mousedown，其余不夺焦点',
    inFunction('bindColorMenu', /if \(!e\.target\.closest\('\[data-role="wheel"\]'\)\) e\.preventDefault\(\);/));

  t('着色文案两语各一份',
    ['nodemenu.color.label','nodemenu.color.word','nodemenu.color.default',
     'prefs.newDocColors','prefs.newDocColors.note'
    ].every(function (k) { return S.split("'" + k + "': ").length - 1 >= 2; }));
}


// ============================================================
// WHAT A NEW READER STARTS WITH
// ------------------------------------------------------------
// Every judgement switch is off, and the locality domain is the binding domain
// rather than the governing category. A first-time reader opening the program
// gets a tree that is drawn and not yet judged; the checks come on as a course
// reaches them. Nine checks reporting at once on the first tree somebody builds
// is not a feature, it is noise from principles they have not met.
//
// This is a claim about DEFAULTS ONLY. A reader who has set a switch has it
// stored, and nothing here reaches them.
{
  const OFF = [
    ['BINDING_CHECK_KEY', '条件 A/B/C'], ['PRO_CHECK_KEY', 'PRO 定理'],
    ['IMPROPER_CHECK_KEY', '不当移位'], ['DFC_CHECK_KEY', '双重填充 COMP'],
    ['OP_CHECK_KEY', '空算子'], ['SUBJACENCY_CHECK_KEY', 'Subjacency'],
    ['ISLAND_CHECK_KEY', '孤岛'], ['CED_CHECK_KEY', 'CED'], ['ECP_CHECK_KEY', 'ECP'],
    ['HMC_CHECK_KEY', '中心语移位限制'], ['CROSSOVER_CHECK_KEY', '跨越效应'],
    ['RECONSTRUCTION_CHECK_KEY', '重建'], ['BECK_CHECK_KEY', 'Beck 效应'],
    ['CASE_CHECK_KEY', '格过滤器']
  ];
  let stillOn = null;
  OFF.forEach(function (pair) {
    const re = new RegExp('getItem\\(' + pair[0] + '\\)[\\s\\S]{0,80}v === \'1\' \\? true : false');
    if (!re.test(S)) stillOn = pair[1];
  });
  t('十四个判定开关默认全关' + (stillOn ? '（' + stillOn + ' 不是）' : ''), stillOn === null);

  // No switch may be left out of that list without being noticed.
  const declared = (S.match(/getItem\([A-Z_]*CHECK_KEY\)/g) || []).length;
  t('没有判定开关落在清单之外' + (declared !== OFF.length ? '（源码里 ' + declared + ' 个）' : ''),
    declared === OFF.length);

  // RECONSTRUCTION IS A SWITCH. The menu reads it, the click sets it, the
  // engine answers `no site` the moment it is off — and the regression gate
  // runs the same tree both ways. What is pinned here is the wiring between
  // the three; whether the switch changes the verdict is checked by running.
  t('重建开关：菜单渲染读的是 reconstructionEnabled',
    /data-toggle="reconstruction-check"[\s\S]{0,200}reconstructionEnabled \? /.test(S));
  t('重建开关：点击接上 setReconstructionEnabled',
    /closest\('\[data-toggle="reconstruction-check"\]'\)[\s\S]{0,200}setReconstructionEnabled\(!reconstructionEnabled\)/.test(S));
  t('重建开关关掉时引擎不去找重建位',
    inFunction('conditionAHoldsUnderReconstruction', /if \(!reconstructionEnabled\) return false;/));
  t('重建菜单项文案两语各一份', S.split("'menu.binding.reconstruction': ").length - 1 >= 2);

  // BECK EFFECTS: the second intervention effect, wired like the HMC — its own
  // switch beside it, listed or silenced by that switch alone, the intervener
  // coloured and explained in the legend, and the operator marked by the
  // reader from the node menu rather than guessed from a word list.
  t('Beck 效应：菜单渲染读的是 beckCheckEnabled',
    /data-toggle="beck-check"[\s\S]{0,200}beckCheckEnabled \? /.test(S));
  t('Beck 效应：点击接上 setBeckCheckEnabled',
    /closest\('\[data-toggle="beck-check"\]'\)\) \{\s*\n\s*closeActiveMenu\(\);\s*\n\s*setBeckCheckEnabled\(!beckCheckEnabled\);/.test(S));
  t('Beck 效应：开关只决定列不列', /\(av\.condition === 'beck' && beckCheckEnabled\)/.test(S));
  t('Beck 效应：干预效应一节里挨着 HMC',
    /data-toggle="hmc-check"[\s\S]{0,400}data-toggle="beck-check"/.test(S));
  t('Beck 效应：有自己的标签文案，不掉回字段名',
    /if \(v\.condition === 'beck'\) return t\('movement\.tag\.beck'\);/.test(S) &&
    S.split("'movement.tag.beck': ").length - 1 >= 2);
  t('Beck 效应：干预者被标色并在图例里说明',
    /beckBlockerIds\[n\.id\]/.test(S) && inFunction('reportLegendSections', /legend\.beck\.title/) &&
    S.split("'legend.beck.blocker': ").length - 1 >= 2);
  t('Beck 效应：只在隐性一跳上找干预者，隐性由 LF 上新造的节点判定',
    inFunction('checkBeckEffects', /if \(!isCovertHop\(lower, higher\)\) continue;/) &&
    inFunction('isCovertHop', /lfBorn/));
  // WHERE A MARK IS MADE. The scope-bearing mark is the same kind of thing as
  // the nominal type — a property of the expression the tree cannot show, which
  // the reader declares and a check reads — so it is declared where the nominal
  // type is: a drawer in the node popup, both popups. It was a right-click
  // entry for one version and did not belong there.
  // THE MARKUP MUST REACH THE POPUP, not merely exist in the function. Two
  // earlier forms of this were hollow: a count of the marker (four, not two,
  // since each popup writes the markup and queries it back), and then its mere
  // presence — which stayed green when the drawer was built into a variable
  // that nothing appended. What is read here is the innerHTML expression
  // itself, so a drawer assembled and dropped goes red.
  function innerHtmlOf(fn) {
    const body = functionBody(fn) || '';
    const i = body.indexOf('popup.innerHTML =');
    if (i < 0) return '';
    const j = body.indexOf(';\n', i);      // string literals hold ; but never ;\n
    return j < 0 ? '' : body.slice(i, j);
  }
  t('辖域算子在节点弹窗里标注，两种弹窗都有',
    /data-role="other-fields"/.test(innerHtmlOf('showLeafPopup')) &&
    /data-role="other-toggle"/.test(innerHtmlOf('showLeafPopup')) &&
    /otherDrawerHtml/.test(innerHtmlOf('showInternalPopup')) &&
    /otherToggleHtml/.test(innerHtmlOf('showInternalPopup')) &&
    inFunction('showInternalPopup', /var otherDrawerHtml =[\s\S]{0,400}data-role="other-fields"/) &&
    S.split("'popup.field.scopeBearing': ").length - 1 >= 2);
  t('弹窗把辖域标注写回节点，并让撤销看得见它',
    inFunction('liveUpdateLeaf', /if \(scopeBearing\) nodes\[id\]\.scopeBearing = true; else delete nodes\[id\]\.scopeBearing;/) &&
    inFunction('liveUpdateInternal', /if \(scopeBearing\) nodes\[id\]\.scopeBearing = true; else delete nodes\[id\]\.scopeBearing;/) &&
    inFunction('commitEditSnapshot', /!!n\.scopeBearing !== !!origScopeBearing/));
  // AND THE RULE THE MOVE CAME FROM, pinned as a rule rather than as this one
  // field: the context menu shows relations and appearance, and writes nothing
  // the decision engine reads. The next annotation put there would be caught.
  t('右键菜单不碰引擎读的字段',
    ['scopeBearing', 'nominalType', 'refIndex', 'movementGroup'].every(function (f) {
      return !inFunction('showNodeContextMenu', new RegExp('\\.' + f + '\\b'));
    }));
  t('引擎不猜哪些词有量化力', !/(nobody|niemand|nicht|daremo)/.test(fs.readFileSync(path.join(path.dirname(path.resolve(target)), 'src', 'engine', 'beck.js'), 'utf8').replace(/\/\/[^\n]*/g, '')));

  t('局部域默认是约束域，不是管辖范畴',
    /if \(v === 'simple' \|\| v === 'gc'\) return v;[\s\S]{0,60}return 'simple';/.test(S));

  // The three Analysis displays were already off and must stay off: they draw a
  // relation over the tree, which is a lot to meet before being asked for.
  t('Analysis 的三项显示默认关',
    ['CCOMMAND_SHOW_KEY', 'MCOMMAND_SHOW_KEY', 'GCDOMAIN_SHOW_KEY'].every(function (k) {
      return new RegExp('getItem\\(' + k + '\\)[\\s\\S]{0,80}v === \'1\' \\? true : false').test(S);
    }));
}


// ============================================================
// COORDINATION
// ------------------------------------------------------------
{
  // The handout writes [&P tiramisu and espresso] flat and leaves the internal
  // structure open. The head analysis was adopted: first conjunct in the
  // specifier, `and` as the head, second conjunct as its complement — which is
  // what the binding asymmetry requires (every man and his wife, but not his
  // wife and every man) and what keeps coordination from being the one phrase
  // in the program without a head.
  t('并列标签表里只有最大投射，没有中心语',
    /defaults: \['&P', 'ConjP', 'CoordP'\]/.test(S));

  // A coordination answers with its first conjunct's category — but only where
  // the binding domain asks. A bounding node is read off the written label.
  t('约束域问范畴时走有效标签',
    /var plain = effectiveLabelOf\(node\);/.test(S));
  t('界限节点仍看节点实际标签，不走有效标签',
    inFunction('isBoundingNode', /var lab = plainLabelOf\(n\);/));
  // Reporting a Subjacency violation alongside the coordinate structure one
  // would assert that the CSC follows from Subjacency. The handout says that of
  // the left branch and pointedly not of coordination.
  t('并列抽取不额外报 Subjacency（例句树守着计数）',
    !inFunction('isBoundingNode', /effectiveLabelOf/));
  t('范畴继承只有一个实现',
    (S.match(/function effectiveLabelOf\(/g) || []).length === 1);
}


// ============================================================
// NUMBER KEYS FOR THE HOLDING AREA
// ------------------------------------------------------------
{
  // Reuses toggleSelect rather than selecting for itself. A second selection
  // mechanism would have to reproduce the cap, the toggle and the order, and
  // would eventually disagree with the first.
  t('数字键走既有的 toggleSelect',
    /if \(!typing && !presentState && \/\^\[1-9\]\$\/\.test\(e\.key\)/.test(S) &&
    /toggleSelect\(stashOrder\[wanted\]\);/.test(S));

  // Mod+1 already zooms to fit, so the shortcut must not fire with a modifier
  // held — the two would answer the same press.
  t('带修饰键时不触发，避免和 Mod+1 缩放相撞',
    /\/\^\[1-9\]\$\/\.test\(e\.key\) &&\s*\n\s*!e\.ctrlKey && !e\.metaKey && !e\.altKey/.test(S));

  // The numbers must be the ones drawn in the pane, or the reader counts one
  // thing and presses another.
  t('编号取自渲染暂存区所用的同一个顺序',
    /var stashOrder = stashIdsInOrder\(\);/.test(S) &&
    inFunction('renderStashPane', /\(s \+ 1\) \+ '<\/text>'/));
  // Past nine there is no key, and a number that looks like a shortcut but is
  // not would be worse than no number.
  t('第十项起的编号画得更淡，不假装有快捷键',
    inFunction('renderStashPane', /s < 9 \? screenInk : screenFaint/));

  t('快捷键写进了帮助键位表', /\['1 – 9', 'help\.k\.stashpick'\]/.test(S) &&
    S.split("'help.k.stashpick': ").length - 1 >= 2);
}


// ============================================================
// WHICH TREE IS THE MAIN ONE
// ------------------------------------------------------------
// It was never recorded, only inferred: the first root that is neither a leaf
// nor flagged as a holding-area root, in id order. A merge deletes the flag
// from both inputs and used to set nothing on its output, so a piece assembled
// inside the holding area came out unflagged — and being older, it won that
// comparison against a freshly merged root and took the canvas, pushing the
// merge result into the pane. The two visibly swapped places.
{
  // The candidates are program output built from an already-sanitised label,
  // not reader input, so they are rendered — but through the sanitiser, or
  // rendering them would be an injection point rather than a display fix.
  t('候选按钮渲染富文本且经过消毒器',
    /style="padding:2px 9px;font-size:12\.5px;">' \+ sanitizeRichHtml\(c\) \+ '<\/button>'/.test(S) &&
    !/c\.replace\(\/&\/g, '&amp;'\)\.replace\(\/</.test(S));

  // Internal merge presses the SAME button rather than merging for itself: a
  // second implementation would have to keep step with movement, the adjunction
  // dispatch and the label popup, and would not.
  t('内部合并分支只是补齐选中并按同一个按钮',
    inFunction('quickMergeWithMainTree', /selectedIds = \[sel\.id, mainId\];/) &&
    inFunction('quickMergeWithMainTree', /if \(btnI && !btnI\.disabled\) btnI\.click\(\);/));
  t('选中树根时给提示而不是静默',
    inFunction('quickMergeWithMainTree', /if \(sel\.id === mainId\) \{[\s\S]{0,200}notice\.quickMerge\.rootWithItself/));
  t('只在恰好选中一个时才走内部合并',
    inFunction('quickMergeWithMainTree', /if \(mainId !== null && selectedIds\.length === 1\)/));
  t('提示文案两语各一份',
    S.split("'notice.quickMerge.rootWithItself': ").length - 1 >= 2);

  // THREE PLACES ANSWER "WHICH ROOT IS THE MAIN TREE" and they must agree.
  // findMainTreeId did not skip holding-area roots while render and
  // stashIdsInOrder did, so one node was the main tree and a holding-area item
  // at once.
  t('findMainTreeId 跳过暂存区的根',
    inFunction('findMainTreeId', /if \(rn && !rn\.isLeaf && !rn\.isStashRoot\) return rootIds\[i\];/));
  t('孤叶的兜底也看暂存标记',
    inFunction('findMainTreeId', /rootIds\.length === 1 && nodes\[rootIds\[0\]\] && !nodes\[rootIds\[0\]\]\.isStashRoot/));

  // The notice was searched for in canvasArea and mounted on canvasWrap, so it
  // was never found: every call built another one, and the single shared timer
  // meant each new call cancelled the removal of the last. They piled up and
  // stayed.
  t('通知在挂载它的容器里查找',
    inFunction('showNotice', /getElementById\('canvasWrap'\) \|\| document\.body;/) &&
    !inFunction('showNotice', /canvasArea\) \? canvasArea/));

  // The merge decides from its inputs and then STATES the answer.
  t('合并按输入决定输出归属',
    /var mergedIsMain = \(mainBefore === null \|\|\s*\n\s*leftRoot\.id === mainBefore \|\| rightRoot\.id === mainBefore\);/.test(S) &&
    /if \(mergedIsMain\) setMainTree\(parentId\);\s*\n\s*else nodes\[parentId\]\.isStashRoot = true;/.test(S));

  // Marking every other root keeps exactly one unflagged, so the inference has
  // a single answer rather than one that depends on when things were built.
  t('主树身份被写下来，只留一个未标记的根',
    (S.match(/function setMainTree\(/g) || []).length === 1 &&
    inFunction('setMainTree', /if \(roots\[i\] === rootId\) delete r\.isStashRoot;/) &&
    inFunction('setMainTree', /else if \(!r\.isLeaf\) r\.isStashRoot = true;/));

  // An empty canvas is the one case where a merge of two holding-area pieces
  // should produce the main tree — that is what the shortcut does when there is
  // nothing to merge into.
  t('画布为空时，合并结果成为主树', /mainBefore === null \|\|/.test(S));
}


// ============================================================
// THE HEAD MOVEMENT CONSTRAINT
// ------------------------------------------------------------
// Head movement is strictly cyclic. The handout is explicit that this is NOT a
// primitive: it derives from the ECP, the intervening head being a closer
// governor that blocks antecedent-government. Nothing new is computed for it.
{
  t('HMC 复用恰当管辖，不另立一套',
    inFunction('checkHMC', /var r = properGovernmentOf\(n\.id, n\.movementGroup\);/) &&
    (S.match(/function checkHMC\(/g) || []).length === 1);

  // movementKindOf answers null for head movement — the ABSENCE of a type, not
  // a type — so it cannot be used to select these traces.
  t('中心语语迹按链上落点识别，不靠 movementKindOf',
    inFunction('isHeadTrace', /return isSyntacticHead\(m\);/) &&
    inFunction('checkHMC', /if \(!isHeadTrace\(n\.id\)\) continue;/));

  // It is reported under its own name because the handout teaches it under its
  // own name, and the message says which principle it follows from.
  t('单列名目，且文案说明由 ECP 推出',
    /condition: 'hmc'/.test(S) &&
    S.split("'movement.violation.hmcBlocked': ").length - 1 >= 2 &&
    S.split("'movement.violation.hmcUngoverned': ").length - 1 >= 2);

  // Section 6 opens by dividing locality into impenetrable domains, which
  // islands are, and intervening categories, which this is. Running it under
  // the island master switch would file one as the other.
  t('不受孤岛总开关支配，始终计算',
    /hmcViolations = checkHMC\(\);\s*\n\s*var reportable = \[\];\s*\n\s*\n\s*if \(islandCheckEnabled\)/.test(S));
  // Listed with the ECP, since it is the same fact stated twice.
  // It has its own switch, beside the island one rather than beneath it. Listing
  // it with the ECP was the first arrangement — it derives from the ECP — but
  // the ECP entry is a SUB-ITEM of the island master switch, so a reader who
  // turned islands off saw that entry grey out while head movement went on
  // being reported. The menu said one thing and the program did another.
  t('HMC 自有开关，且不挂在孤岛之下',
    /\(av\.condition === 'hmc' && hmcCheckEnabled\)/.test(S) &&
    /var HMC_CHECK_KEY = 'merge\.syntaxtree\.hmcCheck\.v1';/.test(S) &&
    /data-toggle="hmc-check"/.test(S) &&
    !/menu-dropdown-sub[^"]*" data-toggle="hmc-check"/.test(S));
  // Drawn and handled inside the same menu function — measured at about 2200
  // characters apart, which is the span of the menu markup between them, not a
  // sign of them having drifted into different places.
  t('菜单项与处理成对',
    /data-toggle="hmc-check"[\s\S]{0,3000}closest\('\[data-toggle="hmc-check"\]'\)[\s\S]{0,120}setHmcCheckEnabled/.test(S));
  // The notice never filtered silenced violations. It got away with it because
  // the island half of the summary tests v.silent for itself; anything reported
  // OUTSIDE that half went into the plain list with the flag ignored. The HMC
  // is the first check that is both silenceable and not an island, so switching
  // it off left it reporting, and its entry displaced the island summary — which
  // read as islands having stopped working. The engine suites cannot see this:
  // it is presentation, and they test the verdict.
  // A silenced violation is not LISTED and does not COUNT, but it still
  // contributes its island name — the island is what the master switch is
  // about, and switching a principle off stops it being named as a reason
  // without the island ceasing to exist. Filtering the whole list at the door
  // was tried in v250b and took the names with it, so a tree reported one
  // island where it had named two.
  // REVISED AT v264d, when the rule was found to be two rules wearing one name.
  // A silenced violation must not be named as a REASON and must not be counted.
  // Whether it contributes its POSITION is a separate question, and the answer
  // is yes: the master switch asks whether islands are checked, the three under
  // it ask which principle to blame, and a reader who has only asked the first
  // question should still be told where the island is. Pinned to the loop over
  // `shown` this read as one rule and blocked that.
  // A SILENCED VIOLATION STILL NAMES ITS ISLAND. The master switch asks whether
  // islands are checked; the three under it ask which principle to blame. A
  // reader who turned a principle off answered the second question, not the
  // first, and still wants the island shown. Filtering silenced violations at
  // the door removed exactly that, and it is the thing this notice is for.
  t('静默的违规仍然给出孤岛名',
    inFunction('updateBindingNotice', /for \(var k = 0; k < violations\.length; k\+\+\)/) &&
    inFunction('updateBindingNotice', /var tagk = vk\.silent \? '' : pk\.principle;/) &&
    // Iterating the full list is not enough on its own: a skip inside the loop
    // would undo it and the check would stay green. The ONLY thing silencing may
    // decide is whether the principle column is filled.
    (function () {
      var body = functionBody('updateBindingNotice') || '';
      var uses = body.match(/\.silent/g) || [];
      return uses.length === 1;
    })());
  // But a row must SAY something. With neither a principle nor an island left,
  // a row is a node beside two empty columns — the unexplained line that made
  // an earlier shape unreadable. It contributes nothing, and so is not counted:
  // the number and the list stay in step because the number IS the list.
// THE EXPLANATION IS REACHABLE WITHOUT KNOWING ABOUT THE TOOLTIP. Each row
// carries the sentence the star shows, opens on a click, selects the node,
// and a lone row starts open. What is pinned: the text comes from the one
// function the tooltip uses, so the two can never say different things; the
// row click both toggles and selects and then re-renders; the lone-row
// default; the sentence is set as text, not markup; a double click on a row
// does not reach the panel's reset; the styles that announce the affordance.
t('面板行带着红星同一句说明，且只在原则未静默时',
  inFunction('updateBindingNotice', /texts: \[t\('movement\.islandDesc\.' \+ vk\.island\)\] \}\);/) &&
  inFunction('updateBindingNotice', /texts: \[bindingViolationMarked\(vk\)\]/) &&
  inFunction('mergeRow', /rows\[i\]\.texts\.indexOf\(r\.texts\[tx\]\) < 0\) rows\[i\]\.texts\.push\(r\.texts\[tx\]\);/));
// EVERY ISLAND NAME HAS A DESCRIPTION, in the same dictionaries: a student
// meeting the name is told what it is and what cannot leave it.
t('每个孤岛名都有一条说明', (function () {
  const names = new Set(); let m; const re = /'movement\.island\.(\w+)':/g;
  while ((m = re.exec(S)) !== null) if (m[1] !== 'sep') names.add(m[1]);
  return names.size >= 10 && [...names].every(function (k) { return S.split("'movement.islandDesc." + k + "':").length - 1 >= 4; });
})());
// ONE BUILDER FOR THE TOOLTIP AND THE PANEL: the plain reading wraps
// nothing, the marked reading brackets each variable, and the panel turns
// the brackets into spans with textContent, never markup.
t('红星文字与面板说明出自同一次替换，变量在面板里单独成块',
  /function bindingViolationText\(v\) \{ return violationTextWith\(v, function \(s\) \{ return s; \}\); \}/.test(S) &&
  inFunction('bindingViolationMarked', /VAR_OPEN \+ s \+ VAR_CLOSE/) &&
  inFunction('violationTextWith', /word: wrap\(w\), domain: domainTermName\(\), gov: wrap\(gov\)/) &&
  inFunction('violationTextWith', /blocker: wrap\(blk\)/) &&
  inFunction('appendMarkedText', /span\.className = 'binding-notice-var';\s*span\.textContent = m\[1\];/) &&
  !inFunction('appendMarkedText', /innerHTML/) &&
  /\.binding-notice-var \{[^}]*font-family: var\(--mono\)/.test(S));
t('点一行：翻转展开状态、选中节点、重绘',
  inFunction('renderNoticeBody', /row\.addEventListener\('click', function \(e\) \{[\s\S]{0,200}noticeOpenRows\[key\] = !open;[\s\S]{0,200}selectedIds = ids\.filter[\s\S]{0,120}render\(\);/));
t('只有一行时默认展开',
  inFunction('renderNoticeBody', /var lone = \(total === 1\);/) && inFunction('renderNoticeBody', /: lone;/) &&
  inFunction('renderNoticeBody', /detail\.hidden = !open;/));
t('说明用 textContent 写入，不走 innerHTML',
  inFunction('renderNoticeBody', /appendMarkedText\(line, panelSentence\(texts\[d\]\)\);/) &&
  !inFunction('renderNoticeBody', /innerHTML/));
// EVERY ROW SELECTS ITS NODE, opening only where there is something to open:
// the wiring is outside the branch that builds the explanation, the toggle
// is inside the click under the expandable flag, and a row with nothing to
// open keeps a blank caret so the chips stay in one column.
t('每一行点击都选中节点，只有带说明的行才翻转展开',
  inFunction('renderNoticeBody', /\n        \}\n        wireRow\(row, key, open, items\[i\]\.nodeIds \|\| \[\], texts\.length > 0\);\n        list\.appendChild\(item\);/) &&
  inFunction('renderNoticeBody', /if \(expandable\) noticeOpenRows\[key\] = !open;/) &&
  inFunction('renderNoticeBody', /caret\.setAttribute\('class', 'binding-notice-caret is-blank'\);/) &&
  /\.binding-notice-caret\.is-blank \{[^}]*visibility: hidden/.test(S));
t('行上的双击不触发面板复位',
  inFunction('renderNoticeBody', /row\.addEventListener\('dblclick', function \(e\) \{ e\.stopPropagation\(\); \}\);/));
t('可展开的行有指针光标与折叠符，说明会换行',
  /\.binding-notice-row \{[^}]*cursor: pointer/.test(S) &&
  /\.binding-notice-row\.is-open \.binding-notice-caret \{[^}]*rotate\(90deg\)/.test(S) &&
  /\.binding-notice-detail \{[^}]*white-space: normal/.test(S) &&
  inFunction('caretMark', /setAttribute\('class', 'binding-notice-caret'\)/) &&
  inFunction('renderNoticeBody', /var caret = caretMark\(\);[\s\S]{0,400}row\.appendChild\(caret\);/) &&
  /\.binding-notice-caret \{[^}]*align-self: center/.test(S));
  t('说不出东西的违规不占行、也不计数',
    inFunction('updateBindingNotice', /if \(!islandName && !tagk\) continue;/) &&
    /var headText = rows\.length \? t\('binding\.notice\.count', \{ n: rows\.length \}\)/.test(S));
  t('干预效应自成一节，与孤岛并列',
    S.split("'menu.movement.intervention.section': ").length - 1 >= 2 &&
    S.split("'menu.movement.hmcCheck': ").length - 1 >= 2);

  // The node carries its own id; the key is only how it is stored. Converting
  // the key gave NaN under the harness, so this returned nothing and the
  // intervener half of Relativized Minimality was never exercised by a test.
  t('干预者查找用节点自身的 id',
    inFunction('typedInterveners', /var id = nodes\[keys\[i\]\]\.id;/) &&
    !inFunction('typedInterveners', /parseInt\(keys\[i\], 10\)/));
}


// ============================================================
// NO COMPETING TOOLS ARE NAMED
// ------------------------------------------------------------
// A build note once credited another tool for an idea. Reading a rival name in
// the source of a program that ships to students invites the reading that
// something was taken from it, whatever the sentence around it actually says —
// and the reasoning is worth keeping without the name, which is how it now
// stands. This is a policy about the shipped file, not about conversations.
{
  const NAMES = [/RSyntaxTree/i, /rsyntaxtree/, /phpSyntaxTree/i, /mshang/i, /Syntree/];
  const hit = NAMES.filter(function (re) { return re.test(S); });
  t('程序里不出现竞品名称' + (hit.length ? '（' + hit[0] + '）' : ''), hit.length === 0);
}


// ============================================================
// PER-CHAIN MOVEMENT COLOUR
// ------------------------------------------------------------
// A tree with three movements in it — a head raising, a rightward shift, a
// wh-extraction — is read far more easily when the three are told apart by
// colour than by subscript alone.
{
  // Document data: it is part of what the tree says, so it EXPORTS. Nothing a
  // skin decides does, which is the distinction the colour rules turn on.
  t('链色进导出，不被 forExport 否决',
    /var chainColor = normalizeHexColor\(meta\.color\);/.test(S) &&
    /chainColor \|\| \(forExport \? PAPER_INK_STRONG : screenInkStrong\)/.test(S));

  // Ghost and highlight are states of the DRAWING — a link being previewed, a
  // link under the pointer — and must win, or the feedback stops being
  // feedback. The chain colour is content and comes next; the ink is last.
  t('预览与高亮优先于链色',
    /var strokeColor = isGhost[\s\S]{0,120}isHighlighted[\s\S]{0,140}chainColor \|\|/.test(S));

  // The heads are shared marker definitions, so a per-chain colour would leave
  // them black unless they take the colour of the line that uses them. There is
  // no way to pre-generate one marker per colour.
  t('箭头头继承线色，不写死墨色',
    (S.match(/context-stroke/g) || []).length >= 10 &&
    !/marker[^>]*fill="#1B1A17"/.test(S));
  // Present mode has its own svg root and its own copy of the markers.
  t('演示模式的箭头头同样继承',
    inFunction('buildPresentArrowDefs', /context-stroke/) &&
    !inFunction('buildPresentArrowDefs', /#1B1A17/));

  // AN ARROW IS DRAWN IN THE SVG OF THE TREE ITS CHAIN LIVES IN. The renderer
  // once gathered every chain in the document, and the canvas was the only
  // caller, so a chain built inside a holding-area piece was drawn on the
  // canvas at coordinates that were only true in the pane. Three call sites,
  // each naming the root it draws for; the pane's call is inert and adds no
  // marker defs of its own (the pane emits them once). The executing gate
  // checks the scoping itself; this pins that nobody calls it unscoped.
  t('画布的箭头只为主树画',
    inFunction('render', /renderMovementArrows\(false, mainTreeId\)/));
  t('暂存卡为自己的根画箭头，且不可交互',
    inFunction('renderStashPane', /renderMovementArrows\(false, stashRootId, \{ inert: true, noDefs: true \}\)/) &&
    inFunction('renderStashPane', /movementArrowDefs\(false\)/));
  t('导出只画所导出那棵树的箭头',
    /renderMovementArrows\(true, rootId\)/.test(S));
  // Against the comment-free view: a remark naming the old shape is history,
  // not a call.
  t('没有不带根的箭头调用',
    !/renderMovementArrows\(\s*(true|false)?\s*\)/.test(require('./srcprep').stripNonCode(S)));

  // The same six swatches as the labels and the annotations, from the one
  // builder, so the three cannot drift apart on what colours exist.
  // THE WHEEL REPORTS THROUGH input, THE PRESETS THROUGH click. Wiring only the
  // click leaves the custom picker dead, which the format bar shipped with once
  // and this popup shipped with again. Written as a rule over every consumer of
  // the swatch row rather than as a check on one of them, since the omission is
  // the kind that recurs wherever the row is next used.
  {
    // The definition itself is a match for the same pattern, and the nearest
    // preceding `function` above it belongs to whatever sits before it in the
    // file — which is how showHelpDialog came out looking like a consumer.
    // Matched on the CALL shape instead: a use passes arguments.
    const consumers = [];
    for (const m of S.matchAll(/colorSwatchRow\('/g)) {
      const before = S.slice(0, m.index);
      const fn = [...before.matchAll(/\n  function ([A-Za-z_]+)\(/g)].pop();
      if (fn && consumers.indexOf(fn[1]) < 0) consumers.push(fn[1]);
    }
    const deaf = consumers.filter(function (fn) {
      return !inFunction(fn, /addEventListener\('input'[\s\S]{0,240}data-role="wheel"/);
    });
    t('凡用色板行处都接了色轮的 input' + (deaf.length ? '（' + deaf.join(', ') + ' 没接）' : ''),
      consumers.length >= 2 && deaf.length === 0);
  }

  // Each hop carries the same key the curve handle uses — the id of its lower
  // endpoint — so a double-click knows which hop it landed on. Without it the
  // popup knew only the chain, which is why every appearance setting had to
  // apply to all of it.
  t('每段带自己的键，双击拿得到',
    /data-link="' \+ escapeXml\(String\(traceNode\.id\)\) \+ '"[\s\S]{0,80}cursor:pointer/.test(S) &&
    /link: arrowEl\.getAttribute\('data-link'\)/.test(S));

  // Resolved ONCE at the top of the function that draws a link, so every field
  // below it — dash, width, head, colour — gets the per-hop value without each
  // having to remember to ask.
  t('渲染在画每一段时逐段解析',
    inFunction('buildArrowMarkup', /meta = getLinkMeta\(groupKey, traceNode \? traceNode\.id : null\);/));

  // Default is the hop; the button widens it to the chain.
  t('弹层默认写这一段',
    /if \(link !== null\) setLinkMeta\(group, link, k, v\);/.test(S) &&
    /var link = \(opts\.link !== undefined/.test(S));
  t('应用到本链的按钮有处理，不是死控件',
    /data-role="apply-chain"/.test(S) &&
    /closest\('\[data-role="apply-chain"\]'\)[\s\S]{0,260}setChainMeta\(group, k, cur\[k\]\)/.test(S) &&
    S.split("'arrow.applyToChain': ").length - 1 >= 2);

  t('取色沿用同一个色板构造函数',
    /colorSwatchRow\('arrowcolor', meta\.color, 'arrow\.color'\)/.test(S) &&
    /setMovementMeta\(group, 'color', cv\);/.test(S));
  t('颜色文案两语各一份', S.split("'arrow.color': ").length - 1 >= 2);

  // --- WHERE A STEPPED ARROW ROUTES -------------------------------------
  // It used to route below the WHOLE TREE as soon as the hop was wider than
  // 250px, so a phrase leaving an embedded clause took a detour many times the
  // length of the hop, past material nowhere near the ground it covers. What
  // is pinned is that the depth is bounded by the run's own span: the scan
  // must reject nodes on both sides of it. Restore the whole-tree reading and
  // the guard goes with it.
  t('直角箭头的绕行深度由这一段自己的跨度决定',
    // A node's OWN x against both ends of the span. It has to be said that way:
    // the separation loop further down also compares against lo and hi -- it
    // asks whether two RUNS overlap -- and a guard written loosely enough to
    // match THAT one passed while the clearance scan had no span test at all.
    inFunction('steppedRunY', /\.x\b[^\n]*\blo\b[^\n]*\.x\b[^\n]*\bhi\b[^\n]*continue/));

  // And that the router is on the path that draws, not beside it: a depth
  // computed into a variable the branch does not use would read as done.
  // Stated as "every depth the path is drawn from comes from the router"
  // rather than as "the router call is the first line of the branch", which
  // is how it was written first and which went red when a line was put in
  // front of it with nothing wrong.
  {
    const body = functionBody('buildArrowMarkup') || '';
    const assigned = (body.match(/\bstepY\s*=/g) || []).length;
    const fromRouter = (body.match(/\bstepY\s*=\s*steppedRunY\(/g) || []).length;
    t('直角分支的深度全部来自路由函数（赋值 ' + assigned + '，来自路由 ' + fromRouter + '）',
      fromRouter >= 1 && assigned === fromRouter);
  }

  // --- AN INTERMEDIATE LANDING IS BOTH ARRIVED AT AND LEFT ----------------
  // Two arrows meet on it and both used the node x, so one vertical was drawn
  // along the other. The arriving one steps aside; the departing one does not,
  // since an arrow should be seen to start where its source is. Pinned: the
  // endpoint the path is drawn to passes through that, and it moves only what
  // can be landed on and left again.
  // Both consequences reach the endpoint the path is actually drawn to. They
  // are one call and one assignment on purpose: computed into a variable the
  // path does not read, this would have the look of being done.
  t('到达中间落点的箭头，让开与齐平都落到被画的端点上',
    inFunction('buildArrowMarkup', /var arrival = steppedArrival\(startX, endX, endY, endSubtreeBottom,/) &&
    inFunction('buildArrowMarkup', /endX = arrival\.x; endY = arrival\.y;/));
  // And only what can be landed on and left again is moved, with the Present
  // override taking precedence over the alignment.
  t('只有语迹被让开，链顶、词内落点与 Present 的下压都不动',
    inFunction('steppedArrival', /!endNode\.isTrace[\s\S]{0,80}return \{ x: endX, y: endY \};/) &&
    inFunction('steppedArrival', /endHeightOverride === 'number'/) &&
    inFunction('steppedArrival', /startX > endX/));

  // A RULE, NOT A PLACE. Two render paths reset the arrow accumulator today;
  // the record of already-drawn runs has to be reset wherever that one is, or
  // a later render separates its arrows against runs that are no longer on
  // screen. A third render path that resets only one of them turns this red.
  {
    const extentResets = (S.match(/\n\s*_arrowExtent = \{/g) || []).length;
    const runResets = (S.match(/\n\s*_steppedRuns = \[\];/g) || []).length;
    t('重置箭头范围的每一处都重置已画线段（范围 ' + extentResets + '，线段 ' + runResets + '）',
      extentResets >= 2 && runResets === extentResets);
  }
}


// ============================================================
// THE VISUAL SCALES ARE SCALES, NOT ACCUMULATIONS
// ------------------------------------------------------------
// The file once carried 1, 2, 3, 4, 5, 6, 7, 8, 10, 12 and 30 pixel corners at
// the same time, and seven different letter-spacings on labels that were meant
// to look alike. Neither was a decision; each value was whatever was typed when
// that rule was written. The differences are too small to see individually and
// add up to an interface that reads as assembled rather than designed — which
// is most of what makes generated frontends recognisable as such.
//
// These hold the discipline rather than the numbers: change --r-control and
// everything that should follow it does.
{
  const cssEnd = S.indexOf('</style>');
  const css = S.slice(0, cssEnd);

  const literalRadii = (css.match(/border-radius:\s*([0-9][^;]*)/g) || [])
    .map(function (m) { return m.replace(/border-radius:\s*/, '').trim(); })
    // A corner-specific value may legitimately start with 0 — `0 0 var(...)
    // var(...)` squares off the top of a drawer — so what disqualifies a value
    // is a literal LENGTH in it, not a leading digit.
    .filter(function (v) { return v !== '50%' && /[0-9]+(px|em|rem|%)/.test(v); });
  t('圆角只有两档，其余一律走变量' +
    (literalRadii.length ? '（还剩 ' + literalRadii[0] + '）' : ''),
    literalRadii.length === 0 &&
    /--r-control:/.test(css) && /--r-surface:/.test(css));

  // WHAT THE READER IS USING SITS ABOVE WHAT MERELY REPORTS. The violation
  // notice is a standing statement about the tree, present for as long as the
  // violation is; a dropdown or a node popup is the thing being operated right
  // now. Above them it covered the very entries a menu had been opened to read.
  // A transient message that must be seen regardless is a different case and
  // keeps its own layer above everything.
  {
    const z = function (sel) {
      const m = css.match(new RegExp(sel.replace('.', '\\.') + '\\s*\\{[^{}]*z-index:\\s*([0-9]+)'));
      return m ? parseInt(m[1], 10) : null;
    };
    const notice = z('.binding-notice'), popup = z('.popup'),
          menu = z('.menu-dropdown'), app = z('.app-notice');
    t('判定提示条在菜单与弹层之下',
      notice !== null && popup !== null && menu !== null &&
      notice < popup && popup < menu);
    // But still above the canvas, which carries no z-index at all — a notice
    // that slid under the tree would be a different fault, not a fix.
    t('但仍在画布之上', notice !== null && notice > 0);
    t('必须被看见的临时消息仍在最上层',
      app !== null && notice !== null && app > menu);
  }

  // The aside beside the minimal skin shows only while that skin is IN FORCE.
  // A joke permanently on the screen stops being one, and a row carrying it
  // when unselected reads as part of the name rather than a remark.
  t('极简的彩蛋只在被选中时出现',
    /\(THEMES\[i\]\.key === 'plain' && isOn\) \? t\('view\.theme\.plain\.aside'\) : ''/.test(S) &&
    S.split("'view.theme.plain.aside': ").length - 1 >= 2);

  // EVERY ON STATE GOES THROUGH THE TOKENS, including the three written from
  // script. Those were missed when the CSS rules were routed, because they set
  // style.background directly and no amount of changing the stylesheet reaches
  // them — the toggles in the node popup went on inverting under a skin whose
  // whole answer to ON is to press the control in.
  // Counting the inline assignments was the wrong test: it fixed the number at
  // three, so collecting them into one helper — which is the right thing to do
  // once a fourth control needs the same treatment — read as a regression. What
  // matters is that no on state writes the raw ink, and that colour and shadow
  // always travel together.
  t('开启态一律走 token，不写死墨色',
    !/style\.background = on \? 'var\(--ink\)'/.test(S) &&
    !/style\.background = .*\? 'var\(--ink\)'/.test(S) &&
    (S.match(/background: var\(--active-bg\)/g) || []).length >= 3);
  t('颜色与阴影总是一起设',
    (S.match(/style\.background = on \? 'var\(--active-bg\)'/g) || []).length ===
    (S.match(/style\.boxShadow = on \? 'var\(--active-shadow\)'/g) || []).length);
  // One helper decides which element wears the on look, so a control added
  // later cannot forget a third of it — the triangle switch had only its label
  // changing, under every skin.
  t('开启态由一个 helper 统一设置',
    /function setToggleState\(el, on\) \{[\s\S]{0,320}activeShadow|function setToggleState\(el, on\) \{[\s\S]{0,320}--active-shadow/.test(S));

  // THE OVERLAY FADES STAY FIXED. The domain frame, the canvas notice and the
  // present-mode stage fade at a pace chosen so a reader NOTICES something has
  // appeared; that is legibility, not style, and a skin that made it instant
  // would hide the very thing it was announcing.
  t('覆盖层的淡入淡出不随皮肤改变',
    /opacity 0\.3s ease/.test(S) && /opacity 0\.4s ease/.test(S) &&
    !/--ease-control[^;]*opacity/.test(S));

  // A TOKEN DEFINED BY EVERY SKIN AND USED BY NOBODY is the quietest way for a
  // feature to stop working: the values stay in the table, the checks that read
  // the table stay green, and the document goes back to one setting for all
  // twelve skins. So the consumer is required, not merely the definitions.
  t('帮助正文真的读了版式 token',
    /line-height:var\(--doc-leading\);font-size:var\(--doc-size\)/.test(S));

  // A LINK INSIDE A DIALOG had no rule and fell to the browser default blue,
  // which reads at 9.2 against paper and between 1.9 and 2.1 on the four dark
  // skins — the contact address in Help was invisible under half the skins. The
  // accent is the right colour precisely because every skin has already had it
  // checked against its own canvas.
  t('对话框里的链接走强调色，不用浏览器默认',
    /\.dialog-box a \{ color: var\(--accent\); \}/.test(S));

  // ADDING A LANGUAGE MEANS ADDING A DICTIONARY, and nothing else. Three places
  // had the two language names written out — the setLang whitelist, the stored
  // preference reader, and the two rows in Preferences — so a third dictionary
  // reached the cycling button and appeared nowhere a reader could choose it.
  t('语言列表由 LANG_ORDER 生成，不手写',
    /for \(var li = 0; li < LANG_ORDER\.length; li\+\+\)/.test(S) &&
    !/choiceRow\('lang', 'en'/.test(S));
  t('语言白名单查词典，不写死名字',
    /function setLang\(lang\) \{[\s\S]{0,200}if \(!I18N\[lang\]\) return;/.test(S) &&
    /if \(v && I18N\[v\]\) return v;/.test(S));
  // The button label comes from a table rather than from each dictionary: as a
  // translated string it fell back to English, so the button read EN while the
  // interface was in Japanese.
  t('语言按钮的标签查表，不靠翻译',
    /LANG_SHORT\[currentLang\] \|\| currentLang\.toUpperCase\(\)/.test(S));
  // Declared before anything reads them: further down the file they were still
  // undefined on first paint.
  t('语言表定义早于首次使用',
    S.indexOf('var LANG_SHORT') < S.indexOf('applyI18nToDOM();'));

  // THE CHANGE LOG LEFT THE HTML AT v264 AND MUST NOT SIMPLY VANISH. It is 288
  // KB of reasoning — which alternative was rejected and why, which bug survived
  // four builds — and this project is built across sessions by an assistant that
  // starts each one knowing nothing. Moving it to CHANGELOG.md is fine; losing
  // it, or leaving the file without a sign that it exists, is not.
  //
  // Three things are required. The build marker stays, so anyone can tell from
  // the console which version they hold. A pointer stays where the log used to
  // be, so a reader of the source is told where it went. And CHANGELOG.md must
  // exist and hold at least as many entries as the file once did.
  t('版本标记仍在 HTML 里',
    (S.match(/console\.log\('\[Syntax Builder\] build /g) || []).length === 1);
  t('源码里留有指向 CHANGELOG 的说明',
    /CHANGELOG\.md in the repository/.test(S) &&
    /IT IS NOT OPTIONAL READING/.test(S));
  {
    // The changelog sits beside the HTML being checked, so it is found relative
    // to that rather than to this script — checking a delivered copy in another
    // directory should look for the changelog there too.
    const log = path.join(path.dirname(path.resolve(target)), 'CHANGELOG.md');
    let entries = -1;
    let headings = [];
    try {
      headings = (fs.readFileSync(log, 'utf8').match(/^## (v[\w.]+)/gm) || [])
        .map(function (h) { return h.slice(3); });
      entries = headings.length;
    } catch (e) { entries = -1; }
    // NOT PRESENT IS NOT A FAILURE. The changelog is git-ignored from v264 —
    // it is candid working material, kept local — so a clone of the public
    // repository genuinely does not have it, and a gate that went red there
    // would be crying wolf at every checkout. It SKIPS instead, the same way
    // check_richtext.js skips when jsdom is absent, and says so rather than
    // passing quietly.
    //
    // What it still catches is the case worth catching: the changelog present
    // but SHRINKING. Entries are only ever added, so fewer than the file once
    // held means a build was dropped on the way past.
    //
    // THE COUNT ALONE MISSED BOTH FAULTS v264f REPAIRED. v264 was written into
    // the file twice, which a floor on the number of entries is satisfied by,
    // and the entry for v264e never arrived at all, which the duplicate then
    // concealed by keeping the total where it should have been. The property
    // wanted is not a total: it is that every build is recorded, and recorded
    // ONCE. Stated that way, either fault reports on its own.
    if (entries < 0) {
      console.log('  跳过  CHANGELOG.md 不在此处（已 git-ignore，克隆的仓库不会有）');
    } else {
      t('CHANGELOG.md 条目不少于 233（现 ' + entries + ' 条）', entries >= 233);

      const twice = headings.filter(function (v, i) { return headings.indexOf(v) !== i; });
      t('CHANGELOG.md 没有版本被记两次' +
        (twice.length ? '（重复：' + twice.join('、') + '）' : ''),
        twice.length === 0);

      // The build under test must be in the log. This is the one that would
      // have caught v264e going unrecorded: the version was bumped in the HTML
      // and the entry was never written beside it.
      const cur = S.match(/var BUILD_VERSION = '(v[\w.]+)';/);
      t('CHANGELOG.md 记有当前构建' + (cur ? '（' + cur[1] + '）' : ''),
        !!cur && headings.indexOf(cur[1]) !== -1);
    }
  }

  // A SECTION HEADING CARRIES ITS OWN RULE. File and View had hand-inserted
  // dividers; Movement and Analysis, which have the most headings, had none —
  // exactly the drift that comes of separation being a thing someone has to
  // remember. Attached to the heading, every menu with sections gets it.
  //
  // Two exceptions, both about a line that would separate nothing: the first
  // heading in a panel, and a heading that already follows an explicit divider.
  t('小标题自带分隔线，且两处例外都在',
    /\.menu-dropdown-section \{[^}]*border-top: var\(--bd-line\) solid var\(--line\)/.test(css) &&
    /\.menu-dropdown-section:first-child \{[^}]*border-top: 0/.test(css) &&
    /\.menu-dropdown-divider \+ \.menu-dropdown-section \{[^}]*border-top: 0/.test(css));

  // SPACING IS A SCALE TOO. Eighteen values had grown one rule at a time, most
  // of them a pixel or two from a neighbour — and two rules differing by a
  // pixel read as two rules that failed to line up, which is much of what makes
  // an interface look assembled rather than made. Seven steps now, finer at the
  // bottom where the dense controls live than a doubling series would allow.
  {
    const padded = (css.match(/padding:\s*([^;]+);/g) || []);
    const literal = padded.filter(function (r) {
      return /[0-9]+px/.test(r.replace(/32px/, ''));   // the one indent is not a rhythm step
    });
    t('内边距走模数' + (literal.length ? '（还剩 ' + literal.length + ' 处写死）' : ''),
      literal.length === 0 && /--sp-1:/.test(css) && /--sp-7:/.test(css));
  }

  // Genuine circles keep 50%; they are not corners at all.
  t('真正的圆形不受影响',
    (css.match(/border-radius:\s*50%/g) || []).length >= 8);

  // Uppercase labels track together. The Chinese side zeroes this out already —
  // CJK has no case and letterspacing only breaks the rhythm — so this is about
  // the English side.
  // Matches whatever mechanism the labels currently use. A serif small-caps
  // direction was tried at v256 and abandoned — at nine to eleven pixels a
  // serif has no room to show its character, and it brought an antique tone to
  // a tool whose manner should be crisp. If the labels are ever restyled again,
  // this pattern is the thing to update, and leaving it matching a property
  // that no longer appears would leave the check green and blind.
  const upperRules = (css.match(/\{[^{}]*text-transform:\s*uppercase[^{}]*\}/g) || []);
  // A PHRASE AND ITS OWN CHILDREN IN TWO PLACES AT ONCE. Present mode grew a
  // phrasal mover's subtree before the movement fired, which is right, but drew
  // it at the LANDING while the mover itself stood at the base — `PP` at the
  // foot of the tree with its `P` and `DP` up at the top and no branch between.
  // It survived every gate because the half that was missing was a value that
  // was computed and never read: the source held a base-state layout, a
  // per-node offset table and a comment saying they were applied, and nothing
  // anywhere consumed them. A gate reading the source saw a mechanism.
  //
  // Three things hold it now, and they are the three that were separately
  // absent. The subtree is drawn inside the phantom, which is the layer the hop
  // animation moves, so parent and children cannot come apart. The real nodes
  // at the landing wait for the movement step. And the offsets are gone, so
  // there is nothing left that looks like it does this and does not.
  {
    const present = functionBody('buildPresentInnerSVG');
    t('演示里移位短语的子树画在会飞的那一层',
      !!present && /traceRole === 'base'\)\s*\{[\s\S]{0,300}phantomSubtreeMarkup\(moverNode, n, n\.movementGroup/.test(present));
    t('子树用基位置与落点的差做刚性平移',
      !!present && /var dx = posNode\.x - moverNode\.x, dy = posNode\.y - moverNode\.y;/.test(present));
    t('落点处的真实子树等移位那一步才出现',
      !!present && /baseGrowGroupOf\[id\] && movementStepIndex\[baseGrowGroupOf\[id\]\]/.test(present));
    // The two that v264j had to add. Both were wrong in the same direction:
    // something appeared before the thing it hangs from.
    t('落点子树交给动画，与短语同时落地',
      !!present && /pendingGroup \? ' data-copy-group="'/.test(present) &&
      /baseGrowGroupOf\[id\] && movementStepIndex\[baseGrowGroupOf\[id\]\]\)\s*\n\s*\? baseGrowGroupOf\[id\] : null\)/.test(present));
    // Sliced from the function, not matched through a character window: the
    // window failed twice as comments grew between the two lines (5.16).
    t('基位置上先长子节点、短语本身最后出现', (function () {
      const b = functionBody('computePresentSteps') || '';
      const guard = 'if (!phrasalWrapperIds[id] || (gbMode && !n.lfBorn)) {';
      const i = b.indexOf("order.push({ type: 'reveal', nodeId: bd[bi], baseGrow: bg });");
      const j = b.indexOf(guard);
      return i > 0 && j > i && /^\s*order\.push\(\{ type: 'reveal', nodeId: id \}\);/.test(b.slice(j + guard.length, j + guard.length + 200));
    })());
    t('没有算了又没人读的基态偏移量',
      (S.match(/nodeOffset/g) || []).length === 0);
    // The arrow aims below its target so the head clears the label. It took
    // that depth from the FINAL layout, where a vacated position holds a small
    // t — but in Present a position stays full-sized until its own chain
    // moves, so the head landed inside a DP that had not left yet. Measured
    // now, and measured at EVERY hop: the last one was previously given no
    // clearance at all, and the last one is where a phrase lands.
    t('箭头终点按此刻实际显示的高度算',
      /function presentDisplayedHeight\(root\)/.test(S) &&
      /function presentRestingHeightAt\(n\)/.test(S));
    // A chain is drawn in two places, so the rule that says where each link
  // points must be read in both — the canvas and present mode — or an
  // across-the-board chain would relay through the other conjunct in one of
  // them. Counted by site, as §5.22 says.
  // By site, not by count: the engine reads the same rule for Beck effects,
  // which is a consumer and not a drawing site, and a count went red on it.
  t('两处箭头绘制点都从同一条规则取连线目标',
    inFunction('renderMovementArrows', /var targets = chainLinkTargets\(members\);/) &&
    inFunction('renderMovementArrows', /var higher = members\[targets\[li\]\];/) &&
    inFunction('buildPresentInnerSVG', /var targets = chainLinkTargets\(members\);/) &&
    inFunction('buildPresentInnerSVG', /higher = members\[targets\[li\]\];/));
  // THE STAGE HOLDS EVERY PHRASE AT ITS BASE. Sizing for the base phantom used
  // to happen only under Plan B (one single-hop phrasal chain); a two-chain
  // tree cut its wh-phrase in half at the right edge. The extent is consulted
  // outside any Plan B condition, and the height goes with the width.
  t('演示画布为每条链的基位子树留出空间，不只 Plan B',
    inFunction('enterPresent', /var baseExtent = phantomBaseExtent\(\);/) &&
    inFunction('enterPresent', /width = Math\.max\(width, baseExtent\.maxX \+ pad\);\s*\n\s*height = Math\.max\(height, baseExtent\.maxY \+ pad\);/) &&
    inFunction('phantomBaseExtent', /base\.x - mover\.x/));
  // ONE SUBSCRIPT, THREE RENDERERS. The canvas word path and the canvas trace
  // path compose chain index and referential index as `i,j`; the presentation
  // drew the chain index alone over a bare rendering that still carried the
  // referential one, and the reader saw `ji`. Both presentation sites — the
  // resting position and the landing site — draw indexless content under the
  // one layer that composes both, in the canvas's order.
  t('演示里的下标与画布同序：链号、逗号、指称指标',
    inFunction('chainSubscriptMarkup', /var idxParts = \[String\(groupKey\)\];\s*\n\s*if \(contentNode\.refIndex\) idxParts\.push\(String\(contentNode\.refIndex\)\);/) &&
    inFunction('chainSubscriptMarkup', /escapeXml\(idxParts\.join\(','\)\)/) &&
    (S.match(/contentWithoutIndices\((moverNode, n|n, n)\) \+\s*\n?\s*chainSubscriptMarkup\(/g) || []).length === 2 &&
    inFunction('contentWithoutIndices', /contentNode\.refIndex = null;/));
  t('两个演示箭头调用点都用显示高度',
      (S.match(/presentDisplayedHeight\(members\[members\.length - 1\]\)/g) || []).length === 2);
    t('最后一跳也给净空',
      !/endOv = isLast \? undefined/.test(S) && !/mode === 'over'\) \? getLeafTotalHeight/.test(S));
    // The base is the one position where a phrase is drawn at full size in a
    // slot the layout sized for a trace, so it is the position where covering
    // was certain — and it was the one position excluded from the check.
    t('基位置也算覆盖，且按整个短语算',
      !!present && /traceRole === 'base'\)\s*\n\s*\? phantomCoveredIds\(moverNode, n\)/.test(present) &&
      /function phantomCoveredIds\(moverNode, posNode\)/.test(present));
    t('短语不把自己的子节点算成被覆盖',
      !!present && /if \(own\[t\]\) continue;/.test(present));
    // Dimming everything the finished phrase will eventually cover took nodes
    // back several steps before anything was on top of them.
    t('被覆盖的节点记下压住它的东西哪一步出现',
      !!present && /out\.push\(\{ id: k, step: earliest\[k\] \}\)/.test(present));
    t('压住它的东西出现之后才变灰',
      /var onTopYet = presentState\.currentStep >= covered\[cv\]\.step;/.test(S) &&
      /if \(mi === done && onTopYet\) cel\.classList\.add\('covered-by-mover'\);/.test(S));
  }

  // THE NOTICE IS BUILT AS PARTS, NOT AS A SENTENCE. Three kinds of information
  // — what the island is, which principle it breaks, which node — used to be
  // joined with em-dashes at one size and one weight, so finding the node meant
  // reading the line. They are separate elements now, and more than one
  // violation gets a row each instead of a longer line.
  {
    t('提示条按元素写，不拼 innerHTML',
      inFunction('renderNoticeBody', /s\.textContent = text;/) &&
      !inFunction('renderNoticeBody', /innerHTML/));
    // A row earns its line by carrying a reason. Nodes with no principle beside
    // them are a list of words, and stacking those put one word on each line
    // under a heading holding everything else.
    // Count, rule, one problem per line — the same shape however many there are,
    // after two builds spent being clever about when to stack.
    t('计数在上，横线隔开，每处违反各占一行',
      inFunction('renderNoticeBody', /notice\.className = 'binding-notice' \+ \(total \? ' notice-stacked' : ' notice-inline'\)/) &&
      inFunction('renderNoticeBody', /if \(!total\) return;/) &&
      // Sliced at the rule's own closing brace. A window of 200 characters
      // reached past it to the next rule's border-top and passed with the line
      // deleted, which is §5.16 in a CSS check.
      /\.binding-notice-rows \{[^}]*border-top:/.test(css));
    // A DRAWN MARK, NOT A GLYPH AND NOT A FONT. U+26A0 renders as a color emoji
    // on most platforms, unstyleable by any skin; an icon font is a dependency
    // this single file does not have. An inline SVG stroked in currentColor
    // takes the skin's ink like the text beside it.
    t('警示记号是内联 SVG，随皮肤墨色',
      inFunction('renderNoticeBody', /createElementNS\(NS, 'svg'\)/) &&
      inFunction('renderNoticeBody', /stroke., .currentColor./) &&
      !inFunction('renderNoticeBody', /mark\.textContent/));
    // U+26A0 renders as a colour emoji on most platforms — unstyleable by any
    // skin, and wrong in a tool of this kind.
    t('提示条里不出现 emoji 码位',
      !/binding-notice[\s\S]{0,4000}\\u26A0/.test(S));
    // Suspended checks are not a violation: the program cannot judge yet, and a
    // mark there would assert a fault it has not found.
    t('未标注成分的提示不挂违反记号',
      /renderNoticeBody\(pnotice, pmsg, \[\], false\)/.test(S) &&
      /renderNoticeBody\(notice, headText, rows, rows\.length > 0, islands\)/.test(S));
    // Every colour is the skin's; the contrast gate recomputes them per skin.
    // A FLOOR AS WELL AS A CEILING. Shrink-to-fit sized the box to its longest
    // row, so a short report came out a stub barely wider than the two words in
    // it. Capped at the viewport as well, or the floor pushes it off a narrow
    // canvas — a min-width without that cap is the fix that breaks small screens.
    t('提示条有最小宽度，且不超出画布',
      /\.binding-notice \{[^}]*min-width: min\([0-9]+px, 100%\)/.test(css) &&
      /\.binding-notice \{[^}]*max-width:/.test(css));
    // TWO FILLED CHIPS ON CONSECUTIVE ROWS MEET EDGE TO EDGE. A chip is nearly
    // as tall as its line box, so the line spacing that separates text rows does
    // not separate these — they read as one shape. The rows need a gap of their
    // own, and it belongs between them rather than inside them, or the rule
    // above the list moves with it.
    t('带底色的行之间有间距',
      /\.binding-notice-rows \{[^}]*flex-direction: column/.test(css) &&
      /\.binding-notice-rows \{[^}]*gap: var\(--sp-[0-9]\)/.test(css));
    // OUTLINED, NOT FILLED. --err-line is the panel border color at forty
    // percent; as a fill it is a solid mid-red block on a pale panel, which
    // stands out by being heavier than everything near it rather than by being
    // legible. The outline uses the color the panel border and the divider
    // already use, so the chip belongs to the same drawing.
    t('节点 chip 用描边，不用填色',
      /\.binding-notice-node \{[^}]*border: var\(--bd-hair\) solid var\(--err-line\)/.test(css) &&
      !/\.binding-notice-node \{[^}]*background:/.test(css));
    // Every class in the stylesheet is created by the renderer. A rule for a
    // class nothing builds is dead weight that reads like a live style.
    t('提示条没有无人创建的样式类', (function () {
      var used = css.match(/\.binding-notice-[a-z]+/g) || [];
      for (var i = 0; i < used.length; i++) {
        var cls = used[i].slice(1);
        if (S.indexOf('' + '\'' + cls + '\'') < 0) return false;
      }
      return used.length > 0;
    })());
    // ONE DIAL FOR THE WHOLE PANEL. The subscript on a trace is a Unicode
    // subscript character, small by construction, and at the old base size a
    // reader could not tell one index from another — which is the one thing the
    // notice exists to let them do. Every size inside is in em so they move
    // together; a node that grew while its island label did not would be worse
    // than the problem.
    t('提示条字号由一个变量统辖，内部尺寸用 em',
      /\.binding-notice \{[^}]*font-size: var\(--fs-notice, 13px\)/.test(css) &&
      /\.binding-notice-node \{[^}]*font-size: [0-9.]+em/.test(css) &&
      /\.binding-notice-mark \{[^}]*width: [0-9.]+em/.test(css) &&
      // nothing inside may pin itself to a pixel and sit out the change
      !/\.binding-notice[a-z-]* \{[^}]*font-size: [0-9.]+px/.test(css));
    t('View 菜单有调整提示条字号的滑杆，且会夹取与保存',
      // Twice: the row in the menu and the selector that finds it. Changing one
      // and not the other leaves a slider nothing listens to, or a listener with
      // no slider — and matching the name once is satisfied by either half.
      (S.match(/data-slider="notice-size"/g) || []).length === 2 &&
      /setNoticeSize\(v\)/.test(S) &&
      inFunction('setNoticeSize', /Math\.min\(Math\.max\(v, NOTICE_SIZE_MIN\), NOTICE_SIZE_MAX\)/) &&
      inFunction('setNoticeSize', /localStorage\.setItem\(NOTICE_SIZE_KEY/) &&
      // resizing changes the panel, so a stored position may need clamping again
      inFunction('setNoticeSize', /layoutOverlay\(el\)/));
    // SPELL-OUT IS A POINT IN A DERIVATION, NOT A VIEW SETTING, so the switch
    // belongs to the document: saved with the tree, restored with it, and in
    // undo snapshots. Six places, and a value written in five of them is a
    // setting that quietly resets.
    // SEVEN, NOT SIX. The first version of this counted the places it knew
    // about — save, load, snapshot, undo, redo — and passed while newDocument
    // reset movementMeta beside it and left this alone. A reader who had entered
    // LF once could then open a new tree and add no node at all, because past
    // Spell-Out external merge is refused and the switch is one-way.
    //
    // So the count is not the test. movementMeta is the same kind of state, and
    // wherever one of them is written the other must be: that is the property,
    // and it holds however many places there turn out to be.
    t('凡写 movementMeta 处必写 lfMode', (function () {
      const sites = S.match(/movementMeta[ ]*=[ ]*(\{\}|snap\.|JSON\.parse|movementMeta)/g) || [];
      const mine = S.match(/lfMode[ ]*=[ ]*(false|!!snap\.lfMode|!!data\.lfMode)/g) || [];
      // The declarations of each, plus every reset and restore.
      return sites.length >= 4 && mine.length >= sites.length - 1;
    })());
    t('LF 模式属于文档，七处都接上了',
      /var lfMode = false;/.test(S) &&
      /lfMode: lfMode,\n      annotations/.test(S) &&          // snapshot
      /lfMode: lfMode,\n        annotations/.test(S) &&        // saved file
      (S.match(/lfMode = !!snap\.lfMode;/g) || []).length === 2 &&  // undo and redo
      /lfMode = !!data\.lfMode;/.test(S) &&
      // and the new-document path, which resets movementMeta right beside it
      /movementMeta = \{\};[\s\S]{0,600}lfMode = false;/.test(S));
    // Covert is a fact about WHEN a chain was made, recorded where chains are
    // born so it cannot be set wrongly, and the dashes are derived from it. A
    // stored line style would be a second opinion about the same thing.
    t('隐性在建链处标记，虚线由它派生',
      /function markIfCovert\(group\)/.test(S) &&
      (S.match(/markIfCovert\(idx\);/g) || []).length === 2 &&
      // Resolved where a movement decides what it is. getMovementMeta is a
      // WHITELIST — a field it does not list is dropped silently — so covert has
      // to be listed there or it is written and never read. And the dashes fall
      // out of the resolver rather than being worked out at the drawing site:
      // `meta.lineStyle || (covert ? dashed : null)` put them behind a test that
      // can never fail, because the resolver always hands back a real style.
      /covert: !!\(entry && entry\.covert\),/.test(S) &&
      /\(entry && entry\.covert\) \? 'dashed' : arrowDefaults\.lineStyle/.test(S));
    // The other half: the node a covert movement CREATES exists only at LF, and
    // the handout draws it and the branches under it dashed.
    // A TRACE AND ITS ANTECEDENT ARE ONE CONSTITUENT IN TWO PLACES. The chain
    // subscript and the referential index are separate systems here, and a trace
    // had only the first, which left it invisible to binding — while the
    // constraint on bound anaphora is stated in terms of the TRACE of a
    // quantifier. Both trace-creating sites, phrasal and head movement: one of
    // the two would make the property true of some chains and not others.
    t('语迹继承移位成分的指称指标（两处造语迹都要）',
      (S.match(/refIndex: moverNode\.refIndex,/g) || []).length === 2 &&
      (S.match(/isTrace: true,/g) || []).length === 2);
    // A KEY THE MENU PRINTS MUST BE A KEY THAT FIRES. Mod+N was advertised in
    // the File menu and in the help panel, and its branch in the key handler was
    // empty with a comment explaining that the browser takes that combination
    // and a page cannot have it. All three statements were true and together
    // they promised the reader something that could never happen.
    //
    // Every Mod combination the menu names is required to have a handler. The
    // browser-reserved ones are the point of the check, not an exception to it:
    // if one is reserved, do not print it.
    t('菜单承诺的组合键都真的接了线', (function () {
      const promised = (S.match(/fmtShortcut\('(Mod\+[A-Za-z0-9+]+)'\)/g) || [])
        .map(function (m) { return m.replace(/^fmtShortcut\('/, '').replace(/'\)$/, ''); });
      if (!promised.length) return false;
      return promised.every(function (spec) {
        const parts = spec.split('+');
        const key = parts[parts.length - 1];
        const alt = parts.indexOf('Alt') >= 0;
        // Plus/Minus/digits are matched by their literal key values.
        const lit = key === 'Plus' ? "['=+]" : key === 'Minus' ? "'-'" : "'" + key.toLowerCase() + "'";
        const re = new RegExp('meta && ' + (alt ? 'e\\.altKey && ' : '') +
                              '\\(?e\\.key === ' + (lit === "['=+]" ? "'='" : lit));
        return re.test(S);
      });
    })());
    // And Mod+N is left to the browser on purpose, not by omission.
    t('Mod+N 明确让给浏览器，且新建文档改用 Mod+Alt+N',
      /meta && e\.altKey && \(e\.key === 'n' \|\| e\.key === 'N' \|\| e\.code === 'KeyN'\)[\s\S]{0,900}newDocument\(\);/.test(S) &&
      /fmtShortcut\('Mod\+Alt\+N'\)/.test(S) &&
      /\['Mod\+Alt\+N', 'help\.k\.new'\]/.test(S));

    // VP and vP are excluded and the handout does not say so — read literally the
    // definitions make VP a barrier, while (64) settles by example that it cannot
    // be. The exclusion is an engineering decision and is written as one.
    t('屏障排除 VP／vP／IP，且三者都排除',
      inFunction('barrierExemptLabel', /l === 'VP' \|\| l === 'vP' \|\| l === 'IP' \|\| l === 'TP'/) &&
      // the exemption must gate BOTH clauses: guarding only (b) let VP back in
      // through (a), since a VP does dominate a BC often enough
      inFunction('barrierIsBarrierFor', /if \(barrierExemptLabel\(a\)\) return false;/));

    // The one thing the framework decides is WHAT gets counted. Everything after
    // that — collapsing, the threshold, the message — is shared, so the two
    // accounts cannot drift apart in ways that have nothing to do with the
    // theory.
    t('框架只决定数什么，其余共用',
      /\(localityFramework === 'barriers'\)\s*\n\s*\? crossedBarriers\(low\.id, high\.id\)/.test(S) &&
      (S.match(/crossedBarriers\(low\.id, high\.id\)/g) || []).length === 1 &&
      (S.match(/crossedBoundingNodes\(low\.id, high\.id\)/g) || []).length === 1);

    // BARRIERS AND MINIMALITY BOTH BELONG TO THIS FRAMEWORK. The build before
    // last removed the intervener test from barrier mode, reasoning that
    // relativized minimality is Rizzi 1990 while Barriers is 1986. Barriers has
    // a minimality condition of its own and §5.2.5 turns on it: the intermediate
    // trace cannot be antecedent-governed by when, because the noun head governs
    // into CP2 and is a closer governor for it. A mechanism was thrown out for
    // resembling a later theory while the handout was using it on the facing
    // page — and the assertion written at the time recorded the mistake as a
    // requirement, which is the worst thing an assertion can do.
    //
    // Barriers are consulted first, because §5.2.3 explains the wh-island that
    // way even where an intervener is also available.
    t('屏障与最简性并存，屏障优先',
      inFunction('properGovernmentOf', /if \(localityFramework === 'barriers'\) \{[\s\S]{0,300}?blockedBy: 'barrier'/) &&
      inFunction('properGovernmentOf', /\}\s*\n\s*var blockers = typedInterveners\(up\.id, traceId\);/) &&
      inFunction('properGovernmentOf', /blockedBy: 'intervener'/) &&
      // and the barrier branch must not swallow the case where it finds nothing
      !inFunction('properGovernmentOf', /blockedBy: 'barrier' \};\s*\n\s*\}\s*\n\s*return \{ ok: false, via: null, blockerId: null \};\s*\n\s*\}/));

    // THE TWO KINDS READ THE SAME SHAPE: a coloured row per kind present, and
    // ONE note, which is the rule, the same shape as the Subjacency section.
    // The note used to narrate why each half of the disjunction failed — a
    // sentence per kind of blocker plus one for theta government — which the
    // notice already does at length; the author called it too much text and it
    // was. The earlier form of this assertion pinned that narration line by
    // line, i.e. my own fix rather than a fact. What is pinned now: each kind
    // gets its row, the note is the shared rule, and no per-kind note is left
    // to make one kind read as better understood than the other.
    t('两类阻断在图例里同形',
      inFunction('reportLegendSections', /if \(blockerAny\) ecpRows\.push\(/) &&
      inFunction('reportLegendSections', /if \(barrierAny\) ecpRows\.push\(/) &&
      inFunction('reportLegendSections', /note: t\('legend\.ecp\.note'\),/) &&
      !/legend\.ecp\.note\.(intervener|barrierCrossed)/.test(S) &&
      /'legend\.ecp\.note': '[^']*(theta-governed|题元管辖|rección temática|θ 統率)[^']*'/.test(S));

    // THE BARRIER IS A BLOCKER, AND SO IS THE INTERVENER — two kinds, one field,
    // and the violation says which. Under bounding nodes only a closer potential
    // governor can stop antecedent government; barriers adds a second way that
    // names a projection instead.
    //
    // Two attempts got this wrong before it was right. The first recorded that
    // the TRACE had failed and left the barrier unmarked, so the legend said the
    // government crossed a barrier without saying which, on a tree with nothing
    // coloured. The second captioned by MODE, which called every intervener
    // under barriers a barrier — and relativized minimality still applies there.
    t('两类阻断各自记名并分开报出',
      inFunction('properGovernmentOf', /blockedBy: 'intervener'/) &&
      inFunction('properGovernmentOf', /blockedBy: 'barrier'/) &&
      inFunction('properGovernmentOf', /crossedBarriers\(traceId, commandingPositionOf\(up\.id\)\)/) &&
      /blockedBy: r\.blockedBy \|\| null/.test(S) &&
      /blockedBy === 'barrier'\) ecpBarrierIds\[bid\] = true;/.test(S) &&
      !/ecpBarrierTraceIds/.test(S));

    // THE CAPTION STATES THE THRESHOLD THE CODE USES. The rule reports when the
    // count exceeds one — crossed.length <= 1 is allowed through — so the text
    // has to read `not more than one`. It read `may cross only one`, which can
    // be taken for `must cross one`, and the Chinese and Japanese said the same.
    // The handout is unambiguous: movement cannot cross more than one in a
    // single step. A caption a reader could take for the opposite rule is worse
    // than none, and this one had been written by hand beside a threshold it did
    // not look at.
    t('Subjacency 文案的阈值与代码一致', (function () {
      if (!/if \(crossed\.length <= 1\) continue;/.test(S)) return false;
      const notes = S.match(/'legend\.subjacency\.note(?:\.barriers)?': '([^']*)'/g) || [];
      if (notes.length !== 8) return false;      // two texts, four languages
      // Every one of them has to say `not more than`, in whatever language.
      return notes.every(function (n) {
        return /cannot cross more than|no puede cruzar más de|不能跨过一个以上|二つ以上/.test(n);
      });
    })());

    // ONE EXTENDED PROJECTION, ONE OBSTACLE, IN BOTH FRAMEWORKS. A nominal drawn
    // as a DP shell has an NP inside it; under barriers the NP is a Blocking
    // Category and the DP inherits from it, so one ordinary object supplied two
    // barriers where the handout counts one nominal. Worse, the verdict then
    // depended on whether the reader drew the shell. Collapsing is applied to
    // whichever list the framework produced, not to one of them.
    t('两种框架都折叠扩展投射',
      /var crossed = collapseExtendedProjections\(\s*\n\s*\(localityFramework === 'barriers'\)/.test(S) &&
      /\? crossedBarriers\(low\.id, high\.id\)\s*\n\s*: crossedBoundingNodes\(low\.id, high\.id\)\);/.test(S));

    // A TICK IS A PROMISE THAT THE CHECK RUNS. Under barriers the CED is
    // subsumed by the Blocking Category and checkCED returns nothing, and the
    // menu went on showing it ticked and live — a control saying it is on while
    // it cannot report, which is the same fault as a shortcut the menu prints
    // and the key handler ignores. Greyed and relabelled instead of hidden: the
    // rule being enforced is the rule being taught.
    t('屏障模式下 CED 变灰并说明理由，不再显示为启用',
      /\(\(islandCheckEnabled && localityFramework !== 'barriers'\) \? '' : ' is-inactive'\)/.test(S) &&
      /\(\(cedCheckEnabled && localityFramework !== 'barriers'\) \? '\\u2713' : ''\)/.test(S) &&
      /'menu\.movement\.cedCheck\.subsumed'/.test(S) &&
      // and the label exists in every language, or three readers see a key
      (S.match(/'menu\.movement\.cedCheck\.subsumed':/g) || []).length === 4);

    // A MODE, NOT TWO SWITCHES. Barriers restate Subjacency and government over
    // the same sentences rather than adding to them, so only one account may be
    // in force. Two checkboxes where turning one on turns the other off is a
    // setting that changes because you touched a different one — the fault this
    // program keeps having to fix. A mode says the exclusion on its face and
    // gives the other back when you switch away. The precedent is
    // bindingDomainMode, which offers two definitions of a governing category
    // the same way.
    t('局部性框架是二选一的模式，不是互相熄灭的开关',
      /var localityFramework = \(function\(\)/.test(S) &&
      /function setLocalityFramework\(m\)/.test(S) &&
      (S.match(/data-framework="/g) || []).length === 2 &&
      // nothing may switch another check off behind the reader -- the course
      // setup registry is the one place that switches a check off, and it does
      // so at the reader's own instruction, so it is taken out before the test
      !/setSubjacencyCheckEnabled\(false\)|setCedCheckEnabled\(false\)/.test(S.replace(/var FEATURES = \[[\s\S]*?\n  \];/, '')));
    // GOVERNMENT AND SUBJACENCY COUNT THE SAME THING THE SAME WAY. A nominal
    // drawn as a DP shell yields both the DP and the NP inside it — one nominal,
    // one obstacle — and Subjacency collapsed them while government did not, so
    // one stretch of tree came out zero barriers in one check and two in the
    // other. Two answers about one stretch is a fault whichever is right.
    t('先行语管辖与 Subjacency 用同一套屏障计数',
      inFunction('antecedentGoverns', /collapseExtendedProjections\(\s*\n\s*crossedBarriers\(traceId, commandingPositionOf\(antecedentId\)\)\)\.length > 0/) &&
      inFunction('properGovernmentOf', /collapseExtendedProjections\(\s*\n\s*crossedBarriers\(traceId, commandingPositionOf\(up\.id\)\)\)/));
    // The BC recaptures the CED, so reporting both counts one fact twice.
    t('屏障模式下 CED 并入，不再单独报',
      inFunction('checkCED', /if \(localityFramework === 'barriers'\) return \[\];/));
    // L-marking is theta-marking by a LEXICAL head. Complementhood alone made a
    // TP (sister of C) and a VP (sister of I) L-marked, so nothing in a clause
    // was a BC and the account found no barriers at all.
    // AND IT HAS TO BE REACHED. Written as `does the lexical test appear in the
    // function`, this passed with `return isComplementOfHead(id);` put above it:
    // the test was still in the file and had become dead code. The only value a
    // successful path may return is the one that has consulted it.
    // AND IT HAS TO BE REACHED. Written as `does the lexical test appear in the
    // function`, this passed with `return isComplementOfHead(id);` put above it:
    // the test was still in the file and had become dead code that no path ran.
    // What has to hold is that the only way out with a true is through the
    // lexical test — so every truthy return is counted, and the one that
    // consults the test must be the only one.
    t('L-标记只认词汇中心语，且是唯一的成立出口', (function () {
      const body = functionBody('barrierLMarked') || '';
      const at = body.indexOf('isLexicalCategoryLetter(categoryLetterOf(sib))');
      if (at < 0) return false;
      // Anything that could hand back a truthy value: `return true` and any
      // `return <expression>` that is not a plain false.
      const outs = [];
      const re = /return ([^;]+);/g;
      let m;
      while ((m = re.exec(body))) {
        if (m[1].trim() === 'false') continue;
        outs.push(m.index);
      }
      return outs.length === 1 && outs[0] > at;
    })());
    // Only maximal projections, and the exemptions apply to both clauses of the
    // definition — guarding only (b) let VP back in through (a).
    t('屏障只问最大投射，且豁免对两条都生效',
      inFunction('barrierIsBarrierFor', /if \(barLevelOfLabel\(a\.label\) !== 2\) return false;/) &&
      inFunction('barrierIsBarrierFor', /if \(barrierExemptLabel\(a\)\) return false;/));
    // A CP never has an IP for a daughter — C-bar is between them — so reading
    // `immediately dominates` off the child list made clause (a) unreachable.
    t('「直接支配」穿过自身的 bar 层',
      inFunction('barrierIsBarrierFor', /queue = queue\.concat\(kid\.children \|\| \[\]\);/) &&
      inFunction('barrierIsBarrierFor', /barLevelOfLabel\(kid\.label\) === 2\) \{ frontier\.push/));

    // ONE LETTER, ONE INDEX. The two numbering systems share a letter pool, and
    // the note above collectUsedIndices already draws the consequence: within a
    // tree a letter belongs to at most one of them, so `i` is never ambiguous.
    // The binding checks were not reading it that way — they compared refIndex
    // only, so a phrase whose subscript came from its chain was coindexed with
    // nothing, and a tree showing who-i, John-i and t-i reported no violation
    // while displaying three identical subscripts.
    //
    // Every comparison goes through the one helper. Two of the three would leave
    // the property true of binding and false of crossover, which is worse than
    // false everywhere because it works while it is being tried.
    t('约束判定按有效指标比对，三处都走同一个助手',
      /function bindingIndexOf\(node\)/.test(S) &&
      /return node\.refIndex \|\| node\.movementGroup \|\| null;/.test(S) &&
      (S.match(/bindingIndexOf\(/g) || []).length >= 7 &&   // 1 declaration + 6 uses
      // and nothing compares the raw field any more
      !/\.refIndex !== [a-z]+\.refIndex/.test(S) &&
      !/o\.refIndex === op\.refIndex/.test(S));

    // NO INTERNAL FIELD NAME MAY REACH THE SCREEN. violationTagText ends in a
    // fallback that returns the condition field itself, which is how the notice
    // came to print `crossover` in lower case and untranslated. The fallback is
    // worth keeping — better a word than an empty tag — but nothing should be
    // reaching it, and a check that says so turns a silent leak into a red gate
    // the day a new kind of check is added without its wording.
    //
    // Derived from the source both ways rather than listed here: a list would
    // need updating by the same person who forgot the wording.
    t('每种判定都有自己的措辞，不落到字段名', (function () {
      const produced = {};
      (S.match(/condition: '[a-zA-Z]+'/g) || []).forEach(function (m) {
        produced[m.split("'")[1]] = true;
      });
      const body = functionBody('violationTagText') || '';
      const handled = {};
      (body.match(/v\.condition === '[a-zA-Z]+'/g) || []).forEach(function (m) {
        handled[m.split("'")[1]] = true;
      });
      const keys = Object.keys(produced);
      return keys.length >= 10 && keys.every(function (c) { return handled[c]; });
    })());
    // And crossover says WHICH one, since strong versus weak is the distinction
    // the pair of examples is made of.
    t('跨越的措辞分强弱',
      inFunction('violationTagText', /v\.kind === 'strong' \? 'crossover\.strong' : 'crossover\.weak'/));

    // A NUMBERED LIST NEEDS ROOM AND A HANGING INDENT. At the old width the
    // items broke after a few words, so two statements came out as five ragged
    // lines and the numbering added to make them countable was the first thing
    // lost. And a wrapped line that starts under its own number stops the
    // numbers being a column. Capped against the viewport too: the legend floats
    // over the canvas, and a note that grows without limit covers the tree it is
    // annotating.
    t('图例说明够宽，且不超出画布',
      /\.tree-legend-note \{[^}]*max-width: min\([0-9]+px, [0-9]+vw\)/.test(css));

    // HANGING INDENT ONLY WHERE THERE IS A NUMBER TO HANG. It was written for
    // the crossover items, where a wrapped line should sit under the text rather
    // than under the (1), and applied to every note line — so the second line of
    // ordinary prose came out indented against nothing, which reads as a mistake
    // because it is one. The section says whether its notes are numbered.
    t('悬挂缩进只用于编号列表',
      /\.tree-legend-note-line \{ margin-top: [0-9]+px; \}/.test(css) &&
      /\.tree-legend-note-numbered \{[^}]*text-indent: -[0-9.]+em/.test(css) &&
      /sec\.notesNumbered \? ' tree-legend-note-numbered' : ''/.test(S) &&
      // exactly one section declares it: the numbered one
      (S.match(/notesNumbered: true/g) || []).length === 1);

    // STRONG CROSSOVER IS TWO FAILURES, and running them together as a paragraph
    // flattens the one thing the reader is counting. A note may be several lines
    // now, numbered, so the count is visible before the sentences are read — and
    // the strong case must supply both of them, or the section says two and
    // shows one.
    t('图例说明可多行，强跨越给出两条',
      /var notes = sec\.note \? \(Array\.isArray\(sec\.note\) \? sec\.note : \[sec\.note\]\) : \[\];/.test(S) &&
      /t\('legend\.crossover\.strong\.1'\)/.test(S) &&
      /t\('legend\.crossover\.strong\.2'\)/.test(S) &&
      /t\('legend\.crossover\.weak\.1'\)/.test(S) &&
      // and no weak.2, since weak is one failure and inventing a second would
      // be the distinction thrown away from the other side
      !/legend\.crossover\.weak\.2/.test(S));

    // A COLOR SET FILLED AFTER THE TREE IS DRAWN COLORS THE NEXT TREE. The marks
    // were computed beside the notice, four hundred lines below the call that
    // renders the nodes, so they applied one render late — which on a tree that
    // has stopped changing is never. The two older sets are filled before that
    // call; this one has to be as well, and the check is the ORDER rather than
    // the presence, because presence was already true when it did not work.
    t('诊断色的填充都在树生成之前', (function () {
      const draw = S.indexOf('svgContent += renderSubtreeSVG(mainTreeId);');
      if (draw < 0) return false;
      return ['subjacencyCrossedIds[ids[', 'ecpBlockerIds[bid] = true',
              'crossoverVariableIds[xv.nodeId] = true'].every(function (fill) {
        const at = S.indexOf(fill);
        return at > 0 && at < draw;
      });
    })());

    // WEAK CROSSOVER IS A FAILED REACH, and a reach is spatial: an object trace
    // does not c-command into the subject. Marking both ends says that without a
    // sentence. NO NEW COLORS — the eight analytic colors were measured over
    // several builds and their hues now cover the wheel, so a ninth collides and
    // a collision means two screenshots disagree about what a color means. These
    // reuse two whose sense carries: orange already marks the element under
    // examination, blue already belongs to c-command.
    t('跨越标出变项与代词，且不新增诊断色',
      /crossoverPronounIds\[n\.id\]\) \{\s*\n\s*diag = '#E65100'/.test(S) &&
      /crossoverVariableIds\[n\.id\]\) \{\s*\n\s*diag = '#1565D8'/.test(S) &&
      // both sets cleared each render, or a stale mark outlives its verdict
      /crossoverVariableIds = \{\};\s*\n\s*crossoverPronounIds = \{\};/.test(S));
    // Strong is weak plus one, and the variable set is filled by both — weak
    // marks the trace too, since the reader needs to see the reach that failed.
    // So the set cannot tell them apart, and the first version of this legend
    // called every weak crossover strong.
    t('图例的强弱由是否报变项被 A-约束决定',
      /crossoverStrongSeen = true;/.test(S) &&
      /var crossStrong = sets\.crossoverStrongSeen;/.test(S) &&
      /crossoverStrongSeen = false;/.test(S) &&
      !/for \(var xq in crossoverVariableIds\) \{ crossStrong = true/.test(S));

    // AND THE DRAWING HAS TO SHOW IT. Traces render through a branch of their
    // own, which composed the chain subscript and nothing else — right for as
    // long as a trace could not enter into binding, wrong the moment it could.
    // The propagation was written, the value was in the node, and the reader was
    // shown a t with one subscript and told the feature did not work. Two
    // renderers again, and the rule had reached one of them.
    t('语迹下标同时画链号与指称指标',
      inFunction('labelTspansForTraceNode', /if \(node\.movementGroup\) idxParts\.push/) &&
      inFunction('labelTspansForTraceNode', /if \(node\.refIndex\) idxParts\.push/) &&
      // the same pair the ordinary label path composes
      /if \(node\.movementGroup\) idxParts\.push\(String\(node\.movementGroup\)\);/.test(S) &&
      /if \(node\.refIndex\) idxParts\.push\(String\(node\.refIndex\)\);/.test(S));

    // COPIED AT CREATION IS NOT KEPT IN STEP. Inheriting the index when the trace
    // is made is right and is not enough — the index is usually typed AFTER the
    // movement is drawn, which is how it was reported: an indexed quantifier
    // above a trace still carrying nothing. Every place the index is written
    // must propagate, or the property holds from some entry points and not
    // others, which is worse than not holding at all.
    t('指称指标跨链同步，且每个写入点都调用',
      /function propagateRefIndexAcrossChain\(id\)/.test(S) &&
      (S.match(/propagateRefIndexAcrossChain\(id\);/g) || []).length ===
      (S.match(/nodes\[id\]\.refIndex = ri|n\.refIndex = newRefIndex/g) || []).length &&
      // clearing travels too, or one end keeps an index the other has dropped
      inFunction('propagateRefIndexAcrossChain', /else delete o\.refIndex;/));

    // And it is the trace that gets named as the binder where both would serve.
    // In its landing position a quantifier is an operator, not an argument, so
    // naming it draws the relation from the one place the theory says it cannot
    // come from. The moved phrase remains the answer when the trace does not
    // c-command — an object trace reaches nothing in the subject.
    t('约束者优先取语迹，够不着时才回落',
      inFunction('findCoindexedCCommander', /if \(other\.isTrace\) return other\.id;/) &&
      inFunction('findCoindexedCCommander', /if \(fallback === null\) fallback = other\.id;/) &&
      inFunction('findCoindexedCCommander', /return fallback;/));

    // ONE MENU, ONE PHRASING. The three switches under Binding Theory are read
    // as a list, so a label worded unlike its neighbours reads as a different
    // KIND of thing — Crossover shipped without the verb the other two carry.
    //
    // WHAT THIS DOES NOT TRY TO DO is work out where the verb is. It opens the
    // phrase in English and Spanish, closes it in Japanese, and Chinese writes
    // without spaces, so `first word` is not a thing that exists in all four —
    // a version of this test that split on spaces called the Chinese labels
    // inconsistent when they are not. Formalising the general property across
    // four languages is not worth what it costs to get wrong.
    //
    // So the check is the concrete one: every label carries the same verb as
    // Conditions A/B/C, given per language, and adding a language means adding
    // its verb here. That is a list, and a list is honest about being one.
    t('约束菜单三条开关共用同一个动词', (function () {
      const VERBS = ['Check', '检查', 'Comprobar', '検査'];
      const re = /'menu\.binding\.(?:check|crossover|proCheck)': '([^']*)'/g;
      const vals = [];
      let m;
      while ((m = re.exec(S))) vals.push(m[1]);
      if (vals.length !== 12) return false;      // three labels, four languages
      return vals.every(function (v) {
        return VERBS.some(function (verb) { return v.indexOf(verb) >= 0; });
      });
    })());

    // BOTH RENDERERS, OR HALF THE PROGRAM. The canvas and Present mode draw
    // branches from separate code. The rule went into one of them, so the dashes
    // were right on the canvas and absent from a demonstration of the very thing
    // they mark — and a demonstration is where a reader is being shown it.
    t('LF 才有的节点，其下枝条在两套渲染里都画虚线',
      /lfBorn: lfMode \|\| undefined/.test(S) &&
      // renderSubtreeSVG: one-child and multi-child
      (inFunction('renderSubtreeSVG', /n\.lfBorn \? ' stroke-dasharray="4 3"' : ''/g) ? true : false) &&
      // buildPresentInnerSVG: the same two, plus the phantom subtree
      (S.match(/n\.lfBorn \? ' stroke-dasharray="4 3"' : ''/g) || []).length === 4 &&
      /d\.lfBorn \? ' stroke-dasharray="4 3"' : ''/.test(S));
    // The lexicon feeds D-Structure: no new material after Spell-Out. Movement
    // and deletion are untouched, and the refusal says why rather than hiding
    // the control.
    t('过了 Spell-Out 只剩移位与删除',
      inFunction('refusedPastSpellOut', /if \(!lfMode\) return false;/) &&
      inFunction('refusedPastSpellOut', /showNotice\(t\('lf\.refused'\)\)/) &&
      (S.match(/if \(refusedPastSpellOut\(\)\) return;/g) || []).length === 2 &&
      // internal merge is movement and must NOT be gated
      !inFunction('doInternalMerge', /refusedPastSpellOut/));
    // A control that cannot be undone has to say so while it can still be
    // declined.
    t('进入 LF 前先确认，且不可再关',
      inFunction('enterLFMode', /if \(lfMode\) return;/) &&
      inFunction('enterLFMode', /window\.confirm\(t\('lf\.confirm'\)\)/) &&
      !/lfMode = false;\s*\n\s*(render|snapshot)/.test(S));

    // EVERY FIXED CORNER IS SOMEBODY'S TREE. The notice sat at the top center,
    // which is where a root is, and covered the node a reader had to click next.
    // Rather than choose another corner it is draggable and remembers where it
    // was left.
    t('提示条可拖动，且松手时保存位置',
      /var NOTICE_POS_KEY = 'merge\.syntaxtree\.noticePos\.v1';/.test(S) &&
      inFunction('makeNoticeDraggable', /addEventListener\('mousedown'/) &&
      // In the mouseup handler specifically, sliced at its own closing brace.
      // saveNoticePos also appears in the reset, so merely finding the name
      // proved nothing — deleting the call that ends a drag left this green.
      (function () {
        var i = S.indexOf('function up() {');
        if (i < 0) return false;
        var end = S.indexOf('\n      }', i);
        return end > i && S.slice(i, end).indexOf('saveNoticePos();') > -1;
      })());
    // THE WHOLE PANEL IS THE HANDLE. It took no pointer events at first, so a
    // click passed through to the tree — right while the panel could not be
    // moved and might be sitting over the node you needed. Then the heading
    // alone became the handle, which on a panel this small leaves half of it
    // unresponsive to the drag a reader tries first. The panel is movable now,
    // so a reader who finds it over a node moves it rather than clicking past
    // it, and the whole surface answers to a grab.
    t('整块提示条都能抓，光标一致',
      /\.binding-notice \{[^}]*pointer-events: auto/.test(css) &&
      /\.binding-notice \{[^}]*cursor: grab/.test(css) &&
      !/\.binding-notice-head \{[^}]*pointer-events/.test(css) &&
      inFunction('makeNoticeDraggable', /notice\.addEventListener\('mousedown'/));
    // Dragged past the edge it would otherwise be unreachable, with no way back
    // but the storage key.
    t('拖出画布会被夹回，且双击可复位',
      inFunction('layoutOverlay', /Math\.min\(Math\.max\(noticePos\.dx, 0\), maxX\)/) &&
      inFunction('makeNoticeDraggable', /addEventListener\('dblclick'/));
    t('提示条的颜色全部走皮肤变量',
      !/\.binding-notice[\s\S]{0,1400}(background|color):\s*#[0-9a-fA-F]{3,8}/.test(css));
  }

  const strayTrack = upperRules.filter(function (r) {
    return /letter-spacing:\s*0\.[0-9]+em/.test(r);
  });
  t('小型大写标签共用一个字距' + (strayTrack.length ? '（还有 ' + strayTrack.length + ' 处写死）' : ''),
    upperRules.length >= 12 && strayTrack.length === 0 && /--label-track:/.test(css));

  // Monospace should mean "these characters line up" or "this is a literal you
  // will type", not "this is technical". It was doing the latter in half its
  // uses. From v297c this count sees every monospace stack in the stylesheet:
  // the key caps in the canvas hint and code in menu hints used to name
  // ui-monospace directly, bypassing the variable (and landing on Courier New
  // on Windows); they are literals a reader types, so they belong here, and
  // the limit moved from 14 to 15 to take in the two it had not been seeing.
  const monoUses = (css.match(/font-family:\s*var\(--mono\)/g) || []).length;
  t('等宽只留给真正是数据的地方（现 ' + monoUses + ' 处）', monoUses <= 15);

  // A row of buttons is ONE control: shared edges, outer corners only.
  t('按钮组共用边，只有外角是圆的',
    /\.arrow-popup-buttons \.arrow-popup-btn \{ border-radius: 0;/.test(css) &&
    /\.arrow-popup-buttons \.arrow-popup-btn:first-child \{[\s\S]{0,90}var\(--r-control\) 0 0 var\(--r-control\)/.test(css));
}


// ============================================================
// THE DEPLOY MUST NOT EXCLUDE THE PROGRAM
// ------------------------------------------------------------
// Until v276 the whole program was one file, so .vercelignore could only ever
// exclude things that were not it. It is now index.html plus css/app.css plus
// fifty-five files under src/, and a line reading `src/` in that list deploys a
// page whose every script 404s — a blank canvas, with nothing failing anywhere
// a gate can see. The list is written by hand and read by nobody until the
// site is next visited, which is the worst combination.
{
  let ignore = null;
  try {
    ignore = fs.readFileSync(path.join(path.dirname(path.resolve(target)), '.vercelignore'), 'utf8');
  } catch (e) { /* checking a copy on its own */ }
  if (ignore === null) {
    console.log('  跳过  .vercelignore 不在此处（正在检查的是一份单独的副本）');
  } else {
    const rules = ignore.split('\n').map(l => l.trim())
      .filter(l => l && l.charAt(0) !== '#')
      .map(l => l.replace(/^\/+/, '').replace(/\/+$/, ''));
    const fatal = rules.filter(r => r === 'src' || r === 'css' || r === 'index.html' || r === '*');
    t('部署清单没有排除掉程序本身' + (fatal.length ? '（排除了：' + fatal.join('、') + '）' : ''),
      fatal.length === 0);
  }
}


// ============================================================
// NOTHING IN THE REPOSITORY THAT IS NOT MEANT TO BE THERE
// ------------------------------------------------------------
// Twice now a file written FOR one delivery has been dropped into the package
// and committed by the reader: an exclude list at v264a, which was inert
// anywhere but .git/info/exclude and so let five private documents onto the
// public remote, and a note explaining the package at v264e, which had to be
// cleaned out of the history the same way. Both times the fault was the same
// shape — a file that belongs to the conversation was put where the repository
// lives, and a reader unpacking a zip into a working directory commits what
// they find there.
//
// Writing the rule down is what CLAUDE.md is for, and it did not hold: the
// build that learned the lesson the second time reported having recorded it
// and had not. So the rule is also structural here. The manifest is deliberate
// rather than clever — a new file in the repository root or in docs/ SHOULD
// stop and require a decision, because that is exactly the moment the mistake
// gets made. Adding a genuine one means adding a line here.
{
  const ROOT_ALLOWED = [
    '.gitattributes', '.gitignore', '.vercelignore', 'CHANGELOG.md',
    'CITATION.cff', 'CLAUDE.md', 'LICENSE', 'README.md', 'README.zh-CN.md',
    'package.json', 'index.html', '交接说明.md',
    // The public front of the repository (v297a): how to read and test the
    // code, and the workflow that runs these gates on every push.
    'CONTRIBUTING.md', '.github',
    // Directories. corpus-trees holds the author's own saved documents, kept
    // as a baseline rather than as fixtures — see tests/check_corpus_trees.js.
    // src/ and css/ are the program itself from v276 on: not test material,
    // and not excludable from the deploy.
    'docs', 'examples', 'tests', 'corpus-trees', 'src', 'css',
    // Local only, never delivered: npm output, editor and OS noise.
    'node_modules', 'package-lock.json', '.git', '.DS_Store', '.vscode', '.idea'
  ];
  // LIMITS.md is the public list of what the program does not decide, moved
  // out of the README at v297a.
  // assets/ holds the README images: the logo banner, light and dark.
  // TUTORIALS.md lists the video tutorials linked from the README.
  const DOCS_ALLOWED = ['LIMITS.md', 'ROADMAP.md', 'TERMINOLOGY.md', 'TUTORIALS.md', '技术规范.md', 'assets'];

  const repo = path.dirname(path.resolve(target));
  let strayRoot = [], strayDocs = [];
  try {
    strayRoot = fs.readdirSync(repo).filter(function (f) {
      return ROOT_ALLOWED.indexOf(f) === -1;
    });
    strayDocs = fs.readdirSync(path.join(repo, 'docs')).filter(function (f) {
      return DOCS_ALLOWED.indexOf(f) === -1;
    });
  } catch (e) { /* checking a copy on its own; nothing to compare */ }

  const stray = strayRoot.concat(strayDocs.map(function (f) { return 'docs/' + f; }));
  t('仓库里没有清单之外的文件' +
    (stray.length ? '（多出：' + stray.join('、') + '。若确是该有的文件，'
                  + '把它加进 check_wiring.js 的清单；若是只为这次交付写的说明，'
                  + '不要放进包里，见 CLAUDE.md 第 6 节）' : ''),
    stray.length === 0);
}

// --- THE FONTS SHIP WITH THE PROGRAM (v297c) -----------------------------
// The program runs with no network; its faces were fetched from Google Fonts
// on every load, so offline, or where Google is blocked, the interface fell
// back to system faces and the monospace chips came out in Courier New. The
// fonts are now bundled. Pinned as rules, not as today's three families:
// no font host anywhere; every bundled file a rule names exists; every family
// the interface asks for FIRST has a rule; every bundled family has a license.
{
  const repoDir = path.dirname(path.resolve(target));
  const hosts = S.match(/fonts\.googleapis\.com|fonts\.gstatic\.com|use\.typekit\.net|fonts\.bunny\.net/g) || [];
  t('不向任何字体服务器请求字体' + (hosts.length ? '（仍引用 ' + hosts[0] + '）' : ''), hosts.length === 0);

  const faces = S.match(/@font-face\s*\{[^}]*\}/g) || [];
  const missing = [], families = {};
  faces.forEach(function (f) {
    const fam = (f.match(/font-family:\s*'([^']+)'/) || [])[1];
    const url = (f.match(/url\('([^']+)'\)/) || [])[1];
    if (fam) families[fam] = true;
    if (!url || !fs.existsSync(path.join(repoDir, 'css', url))) missing.push(url || '(no url)');
  });
  t('每条字体规则指向的文件都在 css/ 下' + (missing.length ? '（缺：' + missing.join('、') + '）' : ''),
    faces.length > 0 && missing.length === 0);

  // The first family of every font stack the stylesheet declares as a variable.
  const firsts = {};
  (S.match(/--(?:sans|serif|mono|ui-sans|ui-display):\s*'[^']+'/g) || []).forEach(function (d) {
    firsts[d.match(/'([^']+)'/)[1]] = true;
  });
  const undeclared = Object.keys(firsts).filter(function (f) {
    return !families[f] && !/^(Georgia|Times New Roman|Helvetica Neue|Helvetica|Arial|Iowan Old Style|Futura|Arial Black|Segoe UI|Menlo|Consolas)$/.test(f);
  });
  t('界面首选的每种网页字体都有本地规则' + (undeclared.length ? '（未随附：' + undeclared.join('、') + '）' : ''),
    Object.keys(firsts).length > 0 && undeclared.length === 0);

  let licenses = [];
  try { licenses = fs.readdirSync(path.join(repoDir, 'css', 'fonts')).filter(function (f) { return /^OFL-.*\.txt$/.test(f); }); } catch (e) {}
  const unlicensed = Object.keys(families).filter(function (fam) {
    return licenses.indexOf('OFL-' + fam.toLowerCase().replace(/\s+/g, '') + '.txt') === -1;
  });
  t('每种随附字体都带许可证' + (unlicensed.length ? '（缺：' + unlicensed.join('、') + '）' : ''),
    Object.keys(families).length > 0 && unlicensed.length === 0);

  // EVERY MONOSPACE STACK GOES THROUGH THE BUNDLED FACE. Three stacks named
  // only ui-monospace (Safari) and Menlo (macOS) and so fell to Courier New on
  // Windows even after the fonts were bundled. A stack ending in monospace
  // must use var(--mono) or name JetBrains Mono first.
  const monoStacks = S.match(/font-family\s*[:=]\s*"?[^;"{}]*monospace/g) || [];
  const strays = monoStacks.filter(function (m) { return !/var\(--mono\)|font-family\s*[:=]\s*"?'?JetBrains Mono/.test(m); });
  t('每处等宽字体都经由随附字体' + (strays.length ? '（' + strays[0].slice(0, 60) + '）' : '（' + monoStacks.length + ' 处）'),
    monoStacks.length > 0 && strays.length === 0);
}


// --- CASE THEORY --------------------------------------------------------
// The Case Filter is a consumer of the government engine and a filter on
// its answer. What is pinned: it is on the report path; it judges overt
// nominals only; Nominative goes to the specifier and nowhere else; the
// adjacency parameter never touches Nominative; the Case-assigning
// complementizers come from the theory settings and are consumed there;
// a nominal inside a nominal is left alone; and both menu switches reach
// their setters.
t('格过滤器在报告路径上',
  inFunction('render', /if \(caseCheckEnabled\) bindViolations = bindViolations\.concat\(checkCaseFilter\(\)\);/));
t('格过滤器只判显性名词：语迹、PRO、pro、Op 免检',
  inFunction('isCaseBearer', /hasOvertContent\(node\)/) &&
  inFunction('isCaseBearer', /isProNode\(node\) \|\| isNullOperatorNode\(node\)/) &&
  inFunction('isCaseBearer', /=== 'pro'/));
t('名词短语里的名词短语不判（同一扩展投射，或 Spec-DP 的领有者）',
  inFunction('unjudgedPosition', /if \(par && isNominalLetter\(categoryLetterOf\(par\)\)\) return true;/));
// NOMINATIVE IS SPEC-HEAD AGREEMENT. It is asked of the position, before and
// apart from government, and it is the only way to it: a finite T that
// merely governs some other nominal gives nothing, and a T raised to C
// still licenses its subject through its trace.
t('主格只给限定 TP 的标志语，经 Spec-head 一致，先于管辖且是唯一出口',
  inFunction('caseStatusAt', /^\s*if \(isSpecOfFiniteTP\(posId\)\) return \{ kind: 'T' \};\s*\n\s*var govId = governorOf\(posId\);/m) &&
  (functionBody('caseStatusAt').match(/kind: 'T'/g) || []).length === 1 &&
  !inFunction('caseAssignerKind', /'T'/) &&
  inFunction('isFiniteTHead', /if \(node\.isTrace\) \{ var m = chainMoverOf\(node\); return m \? isFiniteTHead\(m\) : true; \}/));
// THE FILTER IS ON THE CHAIN: every position is asked, the nominal's own
// first, one that gets Case is enough, a trace is asked without adjacency,
// and a failed chain reports the base position's reason on the nominal.
t('格过滤器按链判：任一位置得格即可，语迹位不量邻接，报基位的理由',
  inFunction('checkCaseFilter', /var own = caseStatusAt\(n\.id, true\);\s*if \(own\.kind\) continue;/) &&
  inFunction('checkCaseFilter', /var traces = chainTracePositions\(n\)/) &&
  inFunction('checkCaseFilter', /var st = caseStatusAt\(traces\[j\], false\);\s*if \(st\.kind\) \{ got = true; break; \}\s*base = st;/) &&
  inFunction('checkCaseFilter', /reason: 'binding\.violation\.case\.' \+ base\.reason/) &&
  inFunction('chainTracePositions', /depth\(a\) - depth\(b\)/));
// BINDING IS A-BINDING: an operator in an A-bar position is skipped before
// the trace preference and the fallback, so it can be neither.
t('约束只认 A 位置的约束者：A′ 位上的算子在语迹优先与回落之前就被跳过',
  inFunction('findCoindexedCCommander', /if \(landingKindOf\(other\.id\) === 'A-bar'\) continue;\s*if \(other\.isTrace\) return other\.id;/));
// --- THE PRESENTATION CAPTION -------------------------------------------
// Every step is captioned, the string shown, and the verdicts at the step
// computed by the same checks the canvas runs: every check the canvas
// report calls is called on the presentation table too, so a check added
// to one and not the other reddens here. The table stands in for the tree
// only while the checks run, and is restored whatever happens.
t('演示每步都有字幕与词串，判定由画布同一批检查算出', (function () {
  const render = functionBody('render') || '', pres = functionBody('presentVerdictsAt') || '';
  const called = new Set(); let m; const re = /\b(check[A-Z]\w*|islandConfigurations)\(\)/g;
  while ((m = re.exec(render)) !== null) called.add(m[1]);
  return called.size >= 12 && [...called].every(function (f) { return pres.indexOf(f + '()') >= 0; }) &&
    /function updatePresentVisibility\(\)[\s\S]*?updatePresentCaption\(\);\s*\n  \}/.test(S) &&
    /id="presentCaption"/.test(S) &&
    /nodes = table;[\s\S]{0,400}try \{ return fn\(\); \} finally \{ nodes = saved; bindingDomainRootFallback = savedFallback; \}/.test(S) &&
    (functionBody('presentVerdictsAt') || '').indexOf('placeholderCount(tableRoots[pr]) > 0) return v;') >= 0;
})());
// The caption speaks of the tree AS IT STANDS at the step. A phrasal mover
// whose pieces the presentation reveals at the base before it moves is one
// phrase in the table: its revealed pieces hang under the in-situ node and
// that node is no leaf and no head, whatever the trace leaf carried (the
// importer marks every leaf a head; left in place, the checks would read
// the phrase as a complex X-zero and the string would say its words twice).
// Every name in a caption is read from the step table, and the string walks
// the table's own forest rather than the finished tree.
t('演示表里在位短语挂着已揭示的成分，不是叶子也不是中心语；字幕的名字与词串都从本步的表读', (function () {
  const tab = functionBody('presentTableAt') || '', cap = functionBody('presentStepCaption') || '', str = functionBody('presentStringAt') || '';
  const names = cap.match(/presentNodeName\([^()]*(?:\([^()]*\))?[^()]*\)/g) || [];
  return /var pieces = presentRevealedPiecesOf\(table, mover\.id, order\);\s*if \(pieces\.length\) \{\s*here\.children = pieces;\s*here\.isHead = false; here\.isLeaf = false;/.test(tab) &&
    /if \(here\) delete table\[mover\.id\]; else presentDropFromTable\(table, mover\.id\);/.test(tab) &&
    names.length >= 5 && names.every(function (c) { return /, table\)$/.test(c); }) &&
    str.indexOf('presentYieldOf(table, roots[r])') >= 0 && str.indexOf('nodes[id]') < 0;
})());
// A label in a caption is drawn as the canvas draws it -- a superscript zero,
// an italic v -- so the marks carry the rich markup unflattened and the chip
// renders markup through the sanitizer, never text. And what the button
// promises the keyboard does: the play button names Space, so Space plays
// and pauses; the arrow steps; Mod+P is answered on both sides of the
// presentation and listed in the help.
t('字幕里的标签与词保留富文本；空格如按钮所说是播放／暂停；Mod+P 进出演示', (function () {
  const name = functionBody('presentNodeName') || '', mark = functionBody('presentLabelMark') || '', app = functionBody('appendCaptionText') || '';
  const pres = (S.match(/if \(presentState\) \{[\s\S]*?return;  \/\/ swallow other keys in Present mode/) || [''])[0];
  return name.indexOf('richToPlain') < 0 && mark.indexOf('richToPlain') < 0 &&
    /span\.innerHTML = richToChipHtml\(m\[1\]\.slice\(1, -1\), !isLabel\)/.test(app) && !/textContent/.test(app.replace(/createTextNode/g, '')) &&
    /function richToChipHtml\(html, dropItalic\) \{\s*var out = sanitizeRichHtml\(stripRichColor\([\s\S]{0,120}if \(dropItalic\) out = out\.replace\(\/<\\\/\?\(i\|em\)/.test(S) &&
    /'present\.playpause': 'Play \/ Pause \(Space\)'/.test(S) &&
    /if \(e\.key === ' '\) \{ e\.preventDefault\(\); toggleAutoPlay\(\); return; \}/.test(pres) &&
    /if \(e\.key === 'ArrowRight'\) \{ e\.preventDefault\(\); presentNext\(\); return; \}/.test(pres) &&
    /\(e\.metaKey \|\| e\.ctrlKey\) && \(e\.key === 'p' \|\| e\.key === 'P'\)\) \{ e\.preventDefault\(\); exitPresent\(\); return; \}/.test(pres) &&
    /meta && \(e\.key === 'p' \|\| e\.key === 'P'\)\) \{[\s\S]{0,300}if \(hasDrawableTree\(\)\) enterPresent\(\);/.test(S) &&
    /\['Mod\+P', 'help\.k\.present'\]/.test(S) && /\['Space', 'help\.k\.autoplay'\]/.test(S) && !/\['Space', 'help\.k\.next'\]/.test(S) &&
    /getElementById\('btnPresent'\)\.title = fmtShortcut\('Mod\+P'\)/.test(S);
})());
// --- THE PRESENTATION FRAMEWORK ------------------------------------------
// The derivation shown is GB or MP, and the caption follows. Under GB the
// steps are regrouped -- every base reveal, then every overt hop, then every
// covert hop -- and a phrasal landing site is an ordinary node at D-structure
// (its specifier empty until Move alpha fills it); a condition on a level is
// withheld until that level is complete, while a condition on movement is
// shown from its hop. Under MP the steps and verdicts stay as computed.
t('演示框架：GB 下步骤分层重组、短语落点在 D-结构上照常揭示、层次条件到层次完成才报', (function () {
  const steps = functionBody('computePresentSteps') || '', build = functionBody('buildPresentInnerSVG') || '';
  const shown = functionBody('presentShownVerdictsAt') || '', kinds = functionBody('isMovementCondition') || '';
  return /if \(presentFramework\(\) === 'gb'\) \{[\s\S]{0,1600}pushHops\(overt\); regrouped = regrouped\.concat\(lfReveals\); pushHops\(covert\);/.test(steps) &&
    /covert: isCovertHop\(memT\[hopT\], higherT\)/.test(steps) &&
    /if \(!phrasalWrapperIds\[id\] \|\| \(gbMode && !n\.lfBorn\)\)/.test(steps) &&
    /else if \(presentFramework\(\) !== 'gb' \|\| n\.lfBorn\) isPhrasalWrapper = true;/.test(build) &&
    // a node born at LF is revealed with the covert hops, and LF begins there
    /nodes\[os\.nodeId\]\.lfBorn\) \{ os\.lf = true; lfReveals\.push\(os\); \}/.test(steps) &&
    /pushHops\(overt\); regrouped = regrouped\.concat\(lfReveals\); pushHops\(covert\);/.test(steps) &&
    /if \(\(st\.covert \|\| st\.lf\) && firstCovert < 0\) firstCovert = i \+ 1;/.test(functionBody('presentLevelSteps') || '') &&
    // D-structure ends at whichever comes first, an overt hop or an LF-only step
    /d: firstAfterD > 0 \? firstAfterD - 1 : N,/.test(functionBody('presentLevelSteps') || '') &&
    // a landing site formed with its specifier empty is captioned as such
    /if \(absent && absent\.movementGroup && !table\[absent\.id\]\) return t\('present\.cap\.formEmpty'/.test(functionBody('presentStepCaption') || '') &&
    /if \(presentFramework\(\) !== 'gb'\) return presentLastingVerdicts\(all\);/.test(shown) &&
    /if \(isMovementCondition\(all\[i\]\) \|\| step >= lv\.s\) out\.push\(all\[i\]\);/.test(shown) &&
    ['subjacency', 'ced', 'island', 'otherIsland', 'hmc', 'improper', 'beck'].every(function (c) { return kinds.indexOf("'" + c + "'") >= 0; }) &&
    !/'A'|'case'|'ecp'|'PRO'|'dfc'|'op'|'crossover'/.test(kinds);
})());
// EVERY SWITCH IN THE ANIMATION MENU IS WIRED BOTH WAYS. Each data-toggle the
// menu draws has a branch in its click handler that calls a setter, and the
// getter it draws its check from is read somewhere outside the menu -- a
// switch nobody consumes is a promise the program does not keep (5.17).
t('动画菜单的每个开关都有 setter 分支，且其 getter 在菜单之外被消费', (function () {
  const menu = (S.match(/getElementById\('menuAnimation'\)\.addEventListener\('click'[\s\S]*?dropdown\.addEventListener\('mousedown'/) || [''])[0];
  if (!menu) return false;
  const toggles = []; let m; const re = /animItem\('(present-[a-z-]+)'/g;
  while ((m = re.exec(menu)) !== null) toggles.push(m[1]);
  // The getters the menu draws its checks from: named in the menu, and read
  // somewhere else -- the build, the caption, the run.
  const getters = []; const re2 = /\b(present[A-Za-z]*Enabled|presentFramework|presentCaptionLayout)\(\)/g;
  while ((m = re2.exec(menu)) !== null) if (getters.indexOf(m[1]) < 0) getters.push(m[1]);
  const outside = S.replace(menu, '');
  return toggles.length >= 6 && toggles.every(function (tg) {
    return new RegExp("which === '" + tg + "'\\) set[A-Za-z]+\\(").test(menu);
  }) && getters.length >= 5 && getters.every(function (g) { return outside.indexOf(g + '()') >= 0; }) &&
    /if \(presentState\) updatePresentCaption\(\);/.test(menu) &&
    // a framework change while presenting restarts the presentation, whose steps were computed under the old one
    /if \(presentState && presentFramework\(\) !== fwBefore\) \{ exitPresent\(\); enterPresent\(\); return; \}/.test(menu);
})());
// The three caption layers are each gated by their switch, and the verdict
// layer gates the stars, the colours and the legend with it -- the verdicts
// off is the whole judgment layer off, not the text alone.
t('字幕三层各受自己的开关，判定关掉时星号、颜色、图例一并不出', (function () {
  // the content is rendered by renderPresentCaptionInto(cap, step); updatePresentCaption applies the colours from what was shown
  const cap = functionBody('updatePresentCaption') || '', content = functionBody('renderPresentCaptionInto') || '', shown = functionBody('presentShownVerdictsAt') || '';
  return /if \(presentCaptionsEnabled\(\)\) \{/.test(content) && /if \(presentStringEnabled\(\) && step > 0\) \{/.test(content) &&
    /!presentVerdictsEnabled\(\)\) return \[\];/.test(shown) &&
    /var now = presentShownVerdictsAt\(step\), before = step > 1 \? presentShownVerdictsAt\(step - 1\) : \[\];/.test(content) &&
    /var now = renderPresentCaptionInto\(cap, presentState\.currentStep\);/.test(cap) && /var sets = reportSetsFromVerdicts\(now\);/.test(cap) &&
    !/presentVerdictsAt\(/.test(content) && !/presentVerdictsAt\(/.test(cap);
})());
// THE PRESENTATION IS DRAWN IN THE SKIN, LIKE THE CANVAS. The arrow builder
// paints in the paper ink when its export flag is set; the presentation set
// it to keep the drag handle off and on a dark skin the arrow vanished. The
// rule: no call of the builder from the presentation files sets the export
// flag, every one sets the inert flag, and the hollow head is filled with
// the skin surface as the canvas fills it.
t('演示的箭头用皮肤墨色：演示文件里每次调用箭头构建器都不设导出旗、都设 inert', (function () {
  const files = ['src/25-present-build.js', 'src/26-present-run.js'].map(function (f) { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); }).join('\n');
  const calls = files.match(/buildArrowMarkup\([^;]*?\);/g) || [];
  if (calls.length < 4) return false;
  return calls.every(function (c) {
    const args = c.replace(/\s+/g, ' ').replace(/^buildArrowMarkup\(/, '').replace(/\);$/, '').split(',').map(function (a) { return a.trim(); });
    return args[7] === 'false' && args[12] === 'true';
  }) && !/fill="white" stroke="context-stroke"/.test(functionBody('buildPresentArrowDefs') || '') &&
    /fill="' \+ screenSurface \+ '" stroke="context-stroke"/.test(functionBody('buildPresentArrowDefs') || '');
})());
// --- COURSE SETUP -------------------------------------------------------
// A course can take menus and items out of the menus. Three rules hold it
// together. Every entry the theory menus draw has a row in the registry, so an
// item added to a menu cannot escape the setup; every menu is pruned as it is
// built; a hidden check is switched off through its own setter, at startup and
// on every change, and the setup key is registered as theory, outside the
// menu reset, since it is the course's and not the reader's.
t('课程配置：理论菜单画出的每个条目都在登记表里', (function () {
  const menus = ['menuCase', 'menuMovement', 'menuBinding', 'menuAnalysis', 'menuAnimation'].map(function (id) {
    const m = S.match(new RegExp("getElementById\\('" + id + "'\\)\\.addEventListener\\('click'[\\s\\S]*?dropdown\\.addEventListener\\('mousedown'"));
    return m ? m[0] : '';
  });
  if (menus.some(function (m) { return !m; })) return false;
  const reg = (S.match(/var FEATURES = \[[\s\S]*?\n  \];/) || [''])[0];
  // a row may match several entries with a selector list
  const matches = [].concat.apply([], (reg.match(/match: '([^']+)'/g) || []).map(function (x) { return x.replace(/^match: '/, '').replace(/'$/, '').split(', '); }));
  return menus.every(function (m) {
    // entries written out, and entries the Present menu draws through animItem(key, ...)
    const toggles = (m.match(/data-toggle="([a-z-]+)"/g) || []).map(function (x) { return x.replace(/^data-toggle="/, '').replace(/"$/, ''); })
      .concat((m.match(/animItem\('(present-[a-z-]+)'/g) || []).map(function (x) { return x.replace(/^animItem\('/, '').replace(/'$/, ''); }));
    const ok = toggles.every(function (tg) { return matches.indexOf('[data-toggle="' + tg + '"]') >= 0; });
    const fw = !/data-framework=/.test(m) || matches.indexOf('[data-framework]') >= 0;
    const md = !/data-mode=/.test(m) || matches.indexOf('[data-mode]') >= 0;
    const lf = !/data-action="enter-lf"/.test(m) || matches.indexOf('[data-action="enter-lf"]') >= 0;
    return ok && fw && md && lf;
  }) && matches.length >= 20;
})());
t('课程配置：菜单栏的每个下拉菜单建好即剪除隐藏项', (function () {
  // Every menu-bar handler, found by its element id; the node context menu
  // is not a menu-bar menu and draws no theory entries.
  const handlers = S.match(/getElementById\('menu[A-Z][A-Za-z]*'\)\.addEventListener\('click'[\s\S]*?activeMenu = dropdown;/g) || [];
  return handlers.length >= 10 && handlers.every(function (h) { return /pruneHiddenFeatures\(dropdown\);\s*\n\s*activeMenu = dropdown;$/.test(h); });
})());
t('课程配置：隐藏即经 setter 关闭、启动即应用、键登记为 theory 且不随菜单重置、导入只认自己的文件与已知的键', (function () {
  const apply = functionBody('applyFeatureVisibility') || '', imp = functionBody('importFeaturesSetup') || '';
  const reg = (S.match(/var FEATURES = \[[\s\S]*?\n  \];/) || [''])[0];
  // every row that hides a switch also switches it off; a mode choice (the presentation framework) is taken out of the menu only
  const rows = reg.split('\n').filter(function (l) { return /data-toggle=/.test(l) && !/present-fw-/.test(l) && !/present-cap-/.test(l); });
  return /if \(f\.off && !featureVisible\(f\.key\)\) f\.off\(\);/.test(apply) &&
    /el\.hidden = !!hiddenFeatures\[f\.key\];/.test(apply) &&
    rows.length >= 17 && rows.every(function (l) { return /off: function \(\) \{ set[A-Za-z]+\(false\); \}/.test(l); }) &&
    // applied at startup, after the document is restored (a top-level call after markDocumentSaved)
    S.indexOf('\n  applyFeatureVisibility();') > S.indexOf('\n  markDocumentSaved();') && S.indexOf('\n  markDocumentSaved();') > 0 &&
    /\{ key: 'merge\.syntaxtree\.features\.v1',\s*kind: 'theory',\s*reset: null \}/.test(S) &&
    /parsed\.syntaxBuilderModules !== 1 \|\| !Array\.isArray\(parsed\.hidden\)\) return -1;/.test(imp) &&
    /if \(featureByKey\(parsed\.hidden\[i\]\)\) hiddenFeatures\[parsed\.hidden\[i\]\] = true;/.test(imp) &&
    /data-features-export/.test(S) && /data-features-import/.test(S) && /importFeaturesSetup\(String\(e\.target\.result/.test(S);
})());
// A VERDICT ARISES WHEN ITS DOMAIN IS COMPLETE, NOT WHEN THE ROOT IS. The
// presentation judged only once the root was in the table, so every
// condition on a representation arose at the final merge; now the forest as
// it stands is judged at every step (the engine answers nothing where a
// domain is missing), and under MP a verdict is shown only if it still holds
// at the end. And a wordless node keeps its referential index on its label
// in the presentation, as on the canvas -- the index rule is in two drawing
// sites and must be in both.
t('演示逐步判森林、MP 只报到末步仍成立的判定、无词节点的指称指标画在标签上', (function () {
  const va = functionBody('presentVerdictsAt') || '', sh = functionBody('presentShownVerdictsAt') || '', last = functionBody('presentLastingVerdicts') || '';
  const present = functionBody('buildPresentInnerSVG') || '', canvas = functionBody('renderSubtreeSVG') || '';
  return /var tableRoots = \[\];/.test(va) && !/if \(table\[root\]\)/.test(va) &&
    /if \(presentFramework\(\) !== 'gb'\) return presentLastingVerdicts\(all\);/.test(sh) &&
    /presentVerdictsAt\(presentState\.steps\.length\)/.test(last) && /if \(keys\[presentVerdictKey\(list\[j\]\)\]\) out\.push\(list\[j\]\);/.test(last) &&
    /if \(!suppressSubscript && !hasMainWord\(contentNode\) && !contentNode\.movementGroup && contentNode\.refIndex\)/.test(present) &&
    /if \(!hasMainWord\(n\)\) \{[\s\S]{0,400}if \(n\.refIndex\) idxPartsL\.push/.test(canvas);
})());
// A FRAGMENT IS NOT A ROOT SENTENCE. Both domain functions fall back to the
// whole tree when no clause or subject is found; the presentation withholds
// that fallback while its root is not in the table, and restores it after.
// Two fallback sites, both read the flag; nothing else does.
t('演示判森林时不把片段当根句：两处域回落都读同一面旗，旗由表里有没有根决定并事后还原', (function () {
  const sites = (S.match(/return domainRootFallbackAllowed\(\) \? rootFallback : null;/g) || []).length;
  const wp = functionBody('withPresentTable') || '', guard = functionBody('domainRootFallbackAllowed') || '';
  // the flag is read through the guard alone: outside its declaration, the
  // guard and the presentation's set-and-restore, the name does not occur
  const elsewhere = S.replace(wp, '').replace(guard, '').replace('var bindingDomainRootFallback = true;', '');
  return sites === 2 && !/bindingDomainRootFallback/.test(elsewhere) && /var bindingDomainRootFallback = true;/.test(S) &&
    /function domainRootFallbackAllowed\(\) \{\s*return typeof bindingDomainRootFallback === 'undefined' \|\| !!bindingDomainRootFallback;\s*\}/.test(S) &&
    /bindingDomainRootFallback = !!table\[presentState\.rootId\];/.test(wp) &&
    /finally \{ nodes = saved; bindingDomainRootFallback = savedFallback; \}/.test(wp);
})());
// THE STAR IS PLACED FROM THE LABEL AS DRAWN, and kept across steps. The
// canvas puts its star at the left edge of the label, at the top, anchored
// at its end; the presentation reads the label box and transform for the
// same spot, keys stars by node so a standing one is not rebuilt, and lets
// a new one fade in through the transition the skin sets.
t('演示的星号按画出的标签定位、按节点保留、新出现的淡入、落地后才出现', (function () {
  const cap = functionBody('presentRefreshStars') || '', place = functionBody('presentStarPlace') || '';
  // while a hop animates no new star is drawn; the sequence and the replay both call back when the hop lands
  if (!/if \(!star && landing\) continue;/.test(cap) || !/var landing = Object\.keys\(presentState\.animatingGroups \|\| \{\}\)\.length > 0;/.test(cap)) return false;
  if ((S.match(/presentState\.suppressAdvance = false;\s*\n\s*presentRefreshStars\(\);/g) || []).length !== 2) return false;
  if (!/presentRefreshStars\(\);/.test(functionBody('updatePresentCaption') || '')) return false;
  return /var at = presentStarPlace\(stage, n\);/.test(cap) && /star\.setAttribute\('text-anchor', 'end'\);/.test(cap) &&
    /standing\[olds\[oi\]\.getAttribute\('data-node-id'\)\] = olds\[oi\];/.test(cap) && !/while \(layer\.firstChild\) layer\.removeChild/.test(cap) &&
    // the fade starts from a flushed opacity of 0, not from a frame callback a hidden tab never runs
    /star\.style\.opacity = '0';/.test(cap) && /void star\.getBoundingClientRect\(\);\s*star\.style\.opacity = '1';/.test(cap) &&
    // the label box is carried into the stage's own coordinates, not the scaled viewport
    /el\.getBBox\(\), ctm = el\.getScreenCTM\(\), back = stage\.getScreenCTM\(\)/.test(place) && /var m = back\.inverse\(\)\.multiply\(ctm\);/.test(place) &&
    // the canvas's two rules: by the word when there is one (its left edge, its top), by the label otherwise
    /var byWord = hasMainWord\(n\);/.test(place) && /return \{ x: w\.x \+ 3, y: w\.y \+ 5 \};/.test(place) && /y: p\.y - \(LABEL_FONT_SIZE - 4\)/.test(place) &&
    /class="present-word"/.test(functionBody('buildPresentInnerSVG') || '') &&
    /\.present-stage \.present-star \{[^}]*transition: opacity/.test(S);
})());
// Islands before rules in the verdict block; the card capped and scrolling past the cap.
t('判定块里孤岛行在规则行之前；字幕卡有上限', (function () {
  const blk = functionBody('appendVerdictBlock') || '', card = (S.match(/\.present-caption \{[^}]*\}/) || [''])[0];
  // the cap and the scrolling are on the inner body, never on the card, whose top edge the stage tab stands on
  // every rule addressed to the bare card, not only the first
  const cardRules = S.match(/\.present-caption \{[^}]*\}/g) || [];
  return /var rows = islandRows\.concat\(ruleRows\);/.test(blk) && cardRules.length >= 1 && cardRules.every(function (r) { return !/overflow/.test(r); }) &&
    /\.present-caption \.pc-cap-body \{ max-height: 40vh; overflow-y: auto; \}/.test(S) &&
    /body\.className = 'pc-cap-body';/.test(functionBody('renderPresentCaptionInto') || '') &&
    /if \(body\.childNodes\.length\) cap\.appendChild\(body\);/.test(functionBody('renderPresentCaptionInto') || '');
})());
// --- WHERE THE CAPTION CARD GOES -----------------------------------------
// Three layouts, chosen in the Present menu. Bottom reserves room ONCE, for
// the tallest card of the run, measured by rendering every step's card off
// screen at entry -- never per step, which made the tree jump (v295g). Side
// puts the card in a column on the right. Float keeps the card over the tree,
// translucent until the pointer rests on it. The card's content is rendered
// by one routine for the screen and for the measurement.
t('字幕位置三选一：底部一次性按最高的卡留空、右侧成栏、悬浮半透明；卡的内容由同一个渲染例程产出', (function () {
  const ap = functionBody('applyPresentCaptionLayout') || '', up = functionBody('updatePresentCaption') || '', menu = (S.match(/getElementById\('menuAnimation'\)\.addEventListener\('click'[\s\S]*?dropdown\.addEventListener\('mousedown'/) || [''])[0];
  return /for \(var s = 0; s <= presentState\.steps\.length; s\+\+\) \{\s*renderPresentCaptionInto\(probe, s\);/.test(ap) &&
    /setProperty\('--present-reserve', \(tallest \? tallest \+ 12 : 0\) \+ 84 \+ 12 \+ 'px'\)/.test(ap) &&
    /overlay\.classList\.add\('cap-' \+ layout\);/.test(ap) &&
    /var now = renderPresentCaptionInto\(cap, presentState\.currentStep\);/.test(up) && !/reserve/.test(up) &&
    /\.present-overlay\.cap-bottom \.present-stage \{[^}]*padding-bottom: var\(--present-reserve, 120px\);/.test(S) &&
    /\.present-overlay\.cap-bottom \.present-stage svg \{[^}]*max-height: calc\(100vh - var\(--present-reserve, 120px\) - 24px\);/.test(S) &&
    /\.present-overlay\.cap-side \.present-caption \{[^}]*right: 24px;[^}]*top: 50%;/.test(S) &&
    /\.present-overlay\.cap-float \.present-caption \{ opacity: 0\.72;/.test(S) && /\.present-overlay\.cap-float \.present-caption:hover \{ opacity: 1; \}/.test(S) &&
    !/^\s*\.present-caption \{[^}]*opacity: 0\./m.test(S) &&
    ['present-cap-bottom', 'present-cap-side', 'present-cap-float'].every(function (k) { return menu.indexOf("animItem('" + k + "'") >= 0 && new RegExp("which === '" + k + "'\\) setPresentCaptionLayout\\('").test(menu); }) &&
    /if \(presentState\) applyPresentCaptionLayout\(\);/.test(menu) &&
    /bindPresentControls\(\);\s*\n\s*updatePresentVisibility\(\);\s*\n\s*applyPresentCaptionLayout\(\);/.test(S);
})());
// Restart is step zero and nothing after it.
t('演示的重新开始回到第 0 步，不再自动走到第 1 步', (function () {
  const b = functionBody('presentRestart') || '';
  return /goToPresentStep\(0\);/.test(b) && !/goToPresentStep\(1\)/.test(b) && !/setTimeout/.test(b);
})());
// A WH-ISLAND IS A FILLED SPEC-CP, however it was filled. The classifier
// must not demand a movement chain on the occupant: whether, base-generated
// there, makes the textbook island, and Subjacency applies the same
// occupancy test, so the two must agree.
t('wh-孤岛看 Spec-CP 是否被占，不问占位者有没有移位链', (function () {
  const body = functionBody('islandKindOf') || '';
  return /if \(clauseAttachment\(blockedCP\) === 'adjunct'\) return 'adjunctIsland';[\s\S]{0,900}return 'whIsland';/.test(body) &&
    !/movementGroup\) return 'whIsland'/.test(body);
})());
// --- STEPPING THROUGH THE FOLDER ----------------------------------------
// Mod+Left and Mod+Right open the neighbor tree file: caught in the
// keyboard handler and not while typing, drawn in the File menu with their
// handlers beside them, listed in the help table; the folder is asked for
// with the directory picker and remembered where the save locations are;
// only .json files count, in natural order; a browser without the picker
// is told so.
t('Mod+左右箭头切换目录里的树文件：键盘、菜单、帮助三处都接上',
  /meta && !typing && !e\.shiftKey && !e\.altKey && \(e\.key === 'ArrowLeft' \|\| e\.key === 'ArrowRight'\)\) \{\s*e\.preventDefault\(\);\s*stepFileInFolder\(e\.key === 'ArrowRight' \? 1 : -1\);/.test(S) &&
  /data-action="prev-file"/.test(S) && /data-action="next-file"/.test(S) &&
  /else if \(action === 'prev-file'\) stepFileInFolder\(-1\);\s*else if \(action === 'next-file'\) stepFileInFolder\(1\);/.test(S) &&
  /\['Mod\+\\u2190', 'help\.k\.prevFile'\], \['Mod\+\\u2192', 'help\.k\.nextFile'\]/.test(S));
t('目录切换：只列 .json、自然排序、记住目录、无选择器时明说',
  inFunction('listTreeFiles', /h\.kind === 'file' && \/\\\.json\$\/i\.test\(name\)/) &&
  inFunction('listTreeFiles', /out\.sort\(naturalCompare\)/) &&
  inFunction('naturalCompare', /numeric: true/) &&
  inFunction('stepFileInFolder', /rememberSaveLocation\(TREE_FOLDER_KIND, dir\)/) &&
  inFunction('stepFileInFolder', /if \(typeof window\.showDirectoryPicker !== 'function'\) \{ showNotice\(t\('file\.step\.unsupported'\)\); return; \}/) &&
  inFunction('stepFileInFolder', /openFromFile\(file\);/));
// CROSSOVER NEEDS AN OPERATOR: not the pronoun itself, and not a phrase that
// landed in an A-position, whose trace is no variable.
t('跨越只认算子：代词不是自己的算子，A 位落点不绑变项',
  inFunction('checkCrossover', /if \(o\.id === pron\.id\) continue;/) &&
  inFunction('checkCrossover', /if \(!isOperatorLanding\(o\.id\)\) continue;/) &&
  inFunction('isOperatorLanding', /if \(landingKindOf\(id\) === 'A-bar'\) return true;/) &&
  inFunction('isOperatorLanding', /barLevelOfLabel\(plainLabelOf\(sib\)\) === 2/));
// ONE STYLE FOR EVERY PRINTED SHORTCUT: the class, and the class is the
// item's own face, not the monospace it was; no menu styles one inline.
t('菜单里的快捷键只有一种样式：都走 shortcut 类，类不用等宽',
  (S.match(/class="shortcut"/g) || []).length >= 11 &&
  !/menu-dropdown-item[\s\S]{0,400}?opacity:0\.5;margin-left:18px/.test(S.slice(S.indexOf("getElementById('menuFile')"))) &&
  /\.menu-dropdown-item \.shortcut \{[^}]*font-family: inherit/.test(S) &&
  !/\.menu-dropdown-item \.shortcut \{[^}]*var\(--mono\)/.test(S));
// --- THE EDIT MENU ------------------------------------------------------
// Every action the menu draws is caught in the same menu; whole-tree edits
// are one undo step each; the rewrites touch label text only and keep the
// forms the engine reads; the cleanup clears only what was ticked; the
// items that cannot act are drawn disabled from the same facts the handler
// uses.
t('编辑菜单画出的每个动作都有处理分支', (function () {
  const body = (S.match(/getElementById\('menuEdit'\)[\s\S]*?stopPropagation\(\); \}\);\n  \}\);/) || [''])[0];
  const drawn = (body.match(/item\('([a-z-]+)'/g) || []).map(function (m) { return m.replace(/^item\('/, '').replace(/'$/, ''); });
  return drawn.length >= 17 && drawn.every(function (a) { return body.indexOf("act === '" + a + "'") >= 0; });
})());
// THE NOTATION GROUPS ARE SUBMENUS: three group items, each holding its
// choices drawn by item() so the one handler catches them; the dropdown
// that holds them does not clip them; a click on a group opens it for a
// pointer that cannot hover, without closing the menu.
t('记法的三组各自折成二级菜单，悬停或点击展开，菜单不裁切',
  (function () {
    const body = (S.match(/getElementById\('menuEdit'\)[\s\S]*?stopPropagation\(\); \}\);\n  \}\);/) || [''])[0];
    return (body.match(/sub\('edit\.(cat|bar|zero)',/g) || []).length === 3 &&
      /dropdown\.className = 'menu-dropdown menu-has-submenus';/.test(body) &&
      /var group = ev\.target\.closest\('\.has-submenu'\);\s*if \(group && !ev\.target\.closest\('\.menu-submenu'\)\) \{ ev\.stopPropagation\(\); group\.classList\.toggle\('is-open'\); return; \}/.test(body);
  })() &&
  /\.menu-dropdown\.menu-has-submenus \{[^}]*overflow: visible/.test(S) &&
  /\.menu-dropdown-item\.has-submenu:hover > \.menu-submenu,\s*\.menu-dropdown-item\.has-submenu\.is-open > \.menu-submenu \{ display: block; \}/.test(S));
t('整棵树的改写各取一次快照，且只在真有改动时',
  ['renameCategoryAcrossTree', 'setBarMarkStyleAcrossTree', 'setZeroMarkStyleAcrossTree', 'clearAnnotationsAcrossTree', 'renumberIndicesAcrossTree']
    .every(function (f) { const b = functionBody(f) || ''; return (b.match(/snapshot\(\)/g) || []).length === 1 && /if \(changed\) \{ snapshot\(\); render\(\); \}/.test(b); }));
t('范畴改名只改范畴字母：后面须是杠层、P、零级标记、标签或结尾',
  inFunction('renameCategoryInLabel', /\(\^\|>\)' \+ from \+ "\(\?=\[/));
t('零级标记的三种写法都能剥掉，且只加在中心语上，占位符与语迹除外',
  inFunction('stripZeroMarkFromLabel', /<sup>\\s\*0\\s\*<\\\/sup>/) &&
  inFunction('stripZeroMarkFromLabel', /\[\\u00B0\\u2070\]/) &&
  inFunction('setZeroMarkStyleAcrossTree', /if \(!isSyntacticHead\(n\)\) continue;/) &&
  inFunction('setZeroMarkStyleAcrossTree', /plainLabelOf\(n\) === '\?'\) continue;/) &&
  inFunction('setZeroMarkStyleAcrossTree', /n\.isTrace\) continue;/));
t('清除标注只清勾选的项，且不提供移位链',
  inFunction('showClearAnnotationsDialog', /if \(boxes\[i\]\.checked\) chosen\[boxes\[i\]\.getAttribute\('data-kind'\)\] = true;/) &&
  !inFunction('showClearAnnotationsDialog', /movementGroup|isTrace/) &&
  !inFunction('clearAnnotationsAcrossTree', /movementGroup|isTrace/));
// CLEARING COLORS clears both places a color can live: the node fields the
// menu writes, and the spans the formatting bar writes into the text.
t('清除颜色同时清节点字段与富文本里的颜色',
  inFunction('clearAnnotationsAcrossTree', /delete n\.labelColor; delete n\.wordColor;/) &&
  inFunction('clearAnnotationsAcrossTree', /var nl = stripRichColor\(n\.label\), nw = stripRichColor\(n\.word\);/) &&
  inFunction('stripRichColor', /color\\s\*:/) && inFunction('stripRichColor', /<font/));
t('重排指标用一张映射表同时改指称指标与链指标，并改链样式的键',
  inFunction('renumberIndicesAcrossTree', /assign\(order\[o\]\.refIndex\); assign\(order\[o\]\.movementGroup\);/) &&
  inFunction('renumberIndicesAcrossTree', /mm\[map\[g\] !== undefined \? map\[g\] : g\] = movementMeta\[g\];/));
t('撤销／重做菜单项按历史位置变灰',
  /var canUndo = historyIndex > 0;/.test(S) && /var canRedo = historyIndex < editHistory\.length - 1;/.test(S) &&
  /item\('undo', t\('edit\.undo'\), canUndo/.test(S) && /item\('redo', t\('edit\.redo'\), canRedo/.test(S));
// WHAT THE FILTER DOES NOT JUDGE, from the audit: a nominal under no clause,
// a conjunct, a possessor -- and a chain with such a position in it. The
// governor found inside a complex head is read from the outermost head, and
// adjacency from the assigner's leaf nearest the nominal.
t('格过滤器不判：无小句之上的名词短语、并列项、名词短语内部，链上有这种位置也不判',
  inFunction('isCaseBearer', /if \(!underClause\(node\)\) return false;/) &&
  inFunction('isCaseBearer', /if \(unjudgedPosition\(node\)\) return false;/) &&
  inFunction('unjudgedPosition', /return insideCoordination\(node\);/) &&
  inFunction('insideCoordination', /isCoordinationNode\(par\)/) &&
  inFunction('checkCaseFilter', /if \(unjudgedPosition\(nodes\[traces\[j\]\]\)\) \{ got = true; break; \}/) &&
  inFunction('assigningHeadOf', /while \(gov && nodes\[gov\.parentId\] && isSyntacticHead\(nodes\[gov\.parentId\]\)/) &&
  inFunction('adjacencyBlockerOf', /if \(gLast < lo\) \{ from = gLast \+ 1; to = lo - 1; \}\s*else if \(gFirst > hi\) \{ from = hi \+ 1; to = gFirst - 1; \}/));
t('只有一个名词短语的树是片段，不判',
  inFunction('isCaseBearer', /if \(node\.parentId === null \|\| node\.parentId === undefined\) return false;/));
// A complex head carries the words of the heads inside it: the government
// engine no longer reads an empty shell around a raised verb as an empty
// head, and finiteness is read the same way.
t('复合中心语的内容是里面的词：管辖资格与有限性都这样读',
  inFunction('isContentfulGovernor', /if \(!word && node\.children && node\.children\.length\) word = contentWordsOf\(node\);/) &&
  inFunction('contentWordsOf', /if \(!n \|\| n\.isTrace\) return;/) &&
  inFunction('isFiniteTHead', /contentWordsOf\(node\)/));
// A verb raised to T is still the verb: the complex head is read as the V
// or P inside it, its trace is not, and adjacency is measured from that head.
t('提升后的复合中心语按里面的 V／P 读，语迹不算，邻接从它量起',
  inFunction('caseAssignerKind', /assigningHeadOf\(govId\)/) &&
  inFunction('assigningHeadOf', /if \(n\.isTrace\) return;/) &&
  inFunction('caseStatusAt', /var assigner = assigningHeadOf\(govId\);[\s\S]{0,260}var blocker = adjacencyBlockerOf\(assigner, posId\);/));
t('指派格的标句词读自理论设定，且被消费',
  /key: 'caseComplementisers', group: 'general', itemKind: 'word'/.test(S) &&
  inFunction('caseAssignerKind', /specialLexicon\.caseComplementisers\.indexOf\(w\)/));
t('格指派者只有 V、P、限定 T、名单里的 C，其余一律不指派',
  inFunction('caseAssignerKind', /\n    return null;\n  \}/) &&
  !inFunction('caseAssignerKind', /(cat|hc) === '(N|A|D|Adj)'/));
// Case theory is a module coordinate with binding theory, and its switches
// live in a menu of their own; nothing under the Binding menu names it.
t('格理论有自己的菜单，与约束并列，不在约束菜单里',
  /id="menuCase" data-i18n="menu\.case"/.test(S) && /getElementById\('menuCase'\)/.test(S) &&
  !/menu\.binding\.case/.test(S) && !inFunction('showNodeContextMenu', /case-check/) &&
  (function () {
    const at = S.indexOf("getElementById('menuBinding')"), to = S.indexOf("getElementById('menuCase')");
    return at > 0 && to > at && S.slice(at, to).indexOf('case-check') < 0;
  })());
t('邻接只约束经管辖指派的格，主格豁免',
  inFunction('caseStatusAt', /overt && caseAdjacencyEnabled && kind !== 'T'/));
t('邻接是参数，不是判定：它的开关不叫 CheckEnabled，不进报告谓词',
  /var caseAdjacencyEnabled = \(function/.test(S) && !/caseAdjacencyCheckEnabled/.test(S));
t('格过滤器与邻接两个开关都接到了 setter',
  /closest\('\[data-toggle="case-check"\]'\)[\s\S]{0,120}setCaseCheckEnabled\(!caseCheckEnabled\)/.test(S) &&
  /closest\('\[data-toggle="case-adjacency"\]'\)[\s\S]{0,120}setCaseAdjacencyEnabled\(!caseAdjacencyEnabled\)/.test(S));
// The structural half of theta theory is SHOWN on the node menu and read by
// nothing: a hint row, and no check consults argumentPositionOf.
t('右键显示论元位置，用的是提示行不是开关',
  inFunction('showNodeContextMenu', /argumentPositionOf\(id\)[\s\S]{0,200}menu-dropdown-hint[\s\S]{0,120}nodemenu\.argpos\./));
t('没有任何检查读论元位置（引擎目录里只有它自己的文件提到它）',
  (function () {
    const dir = path.join(__dirname, '..', 'src', 'engine');
    return fs.readdirSync(dir).filter(function (f) { return /\.js$/.test(f) && f !== 'argument-structure.js'; })
      .every(function (f) { return fs.readFileSync(path.join(dir, f), 'utf8').indexOf('argumentPositionOf') < 0; });
  })());
// --- PANEL SENTENCES START WITH A CAPITAL (v297d) ---------------------------
// panelSentence cuts the rule or island name off an explanation, because the
// chip beside it already shows the name, and what was left began in lower
// case ("an embedded question.") in English and Spanish. This runs the real
// function over every string in every dictionary: whatever it shortens must
// start with a capital or with a character that has no case.
{
  const vm = require('vm');
  const fnSrc = (S.match(/  function panelSentence\(marked\) \{[\s\S]*?\n  \}\n/) || [])[0] || '';
  const dictSrc = fs.readFileSync(path.join(path.dirname(path.resolve(target)), 'src', '02-i18n-dict.js'), 'utf8');
  const ctx = {}; vm.createContext(ctx);
  let shortened = 0; const lower = [];
  try {
    vm.runInContext(dictSrc + '\n' + fnSrc + '\nthis.__I = I18N; this.__ps = panelSentence;', ctx);
    Object.keys(ctx.__I).forEach(function (lang) {
      Object.keys(ctx.__I[lang]).forEach(function (k) {
        const v = ctx.__I[lang][k];
        if (typeof v !== 'string') return;
        const r = ctx.__ps(v);
        if (r === v) return;
        shortened++;
        const c = r.charAt(0);
        if (c.toLowerCase() !== c.toUpperCase() && c !== c.toUpperCase()) lower.push(lang + ' ' + k);
      });
    });
  } catch (e) { lower.push('error: ' + e.message); }
  t('面板去掉名称后的句子以大写开头（' + shortened + ' 条' + (lower.length ? '；小写：' + lower.slice(0, 3).join('、') : '') + '）',
    fnSrc.length > 0 && shortened > 0 && lower.length === 0);
}
console.log('\n接线检查：通过 '+ok+'，失败 '+bad);
process.exit(bad?1:0);
