// Replicates the call sites the seven gates cannot reach: the menu markup,
// the toggle handler, the pipeline, and the tag/message layer.
const fs=require('fs'),path=require('path');
const target=process.argv[2]||path.join(__dirname,'..','syntax_builder.html');
const S=fs.readFileSync(target,'utf8');
let ok=0,bad=0;
function t(name,cond){ if(cond){ok++;console.log('  通过  '+name);} else {bad++;console.log('  失败  '+name);} }

t('菜单渲染读的是 subjacencyCheckEnabled',
  /data-toggle="subjacency-check"[\s\S]{0,200}subjacencyCheckEnabled \? /.test(S));
t('菜单项文案键存在于两语', (S.match(/'menu\.movement\.subjacencyCheck': /g)||[]).length===2);
t('局部性分节标题两语', (S.match(/'menu\.movement\.locality\.section': /g)||[]).length===2);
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
t('三条子项只写原则名，不带括号解释',
  !/'menu\.movement\.(subjacency|ced|ecp)Check': '[^']*\(/.test(S));
t('点击处理调用 setSubjacencyCheckEnabled',
  /closest\('\[data-toggle="subjacency-check"\]'\)[\s\S]{0,120}setSubjacencyCheckEnabled\(!subjacencyCheckEnabled\)/.test(S));
t('op-check 分支已补 return（否则会连带触发下一分支）',
  /setOpCheckEnabled\(!opCheckEnabled\);\s*\n\s*return;/.test(S));
t('管线在 anyBindingCheck 里只问总开关',
  /dfcCheckEnabled \|\| opCheckEnabled \|\| islandCheckEnabled;/.test(S));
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
function inFunction(name, re) {
  const i = S.indexOf('function ' + name + '(');
  if (i < 0) return false;
  return re.test(S.slice(i, i + 12000));
}
t('主画布着色链含被跨界限节点',
  inFunction('renderSubtreeSVG', /subjacencyCrossedIds\[n\.id\]\) \{\s*\n\s*inkColor = '#C0392B'/));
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
t('图例里有 Subjacency 一节',
  inFunction('updateTreeLegend', /legend\.subjacency\.title[\s\S]{0,300}legend\.subjacency\.note/));
t('图例分节渲染，不写死某一类的名字',
  /tree-legend-section/.test(S) && !/gc-legend/.test(S) && !/updateGcLegend/.test(S));
t('Present 模式也着色',
  inFunction('buildPresentInnerSVG', /wasCrossed \? '#C0392B' : '#2C2A26'/));
// Colour only. Enumerated rather than pattern-matched: the set is consumed in
// exactly four places (two colour sites, one tooltip, one build), and a fifth
// would mean something other than colour started depending on it.
{
  const uses = (S.match(/subjacencyCrossedIds/g) || []).length;
  t('跨越集合的用处仍是六处（声明、注释、建集两处、着色两处、图例一处）', uses === 6);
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
t('五种类型的文案中英各一份',
  (S.match(/'movement\.island\.(whIsland|adjunct|sententialSubject|complexNP|complexNPRelative)': /g)||[]).length===10);
t('文案层解析 blockerId', /v\.blockerId !== undefined && v\.blockerId !== null/.test(S));
t('引擎不含 DOM 调用', !/function (isBoundingNode|crossedBoundingNodes|freeIntermediateSpec|blockingSpecId|checkSubjacency)[\s\S]{0,1600}?document\./.test(S));
t('开关有 localStorage 键并默认开',
  /SUBJACENCY_CHECK_KEY = 'merge\.syntaxtree\.subjacencyCheck\.v1'/.test(S) &&
  /getItem\(SUBJACENCY_CHECK_KEY\)[\s\S]{0,80}v === '0' \? false : true/.test(S));
t('理论设定注册了 boundingNodes 且默认四项',
  /key: 'boundingNodes'[\s\S]{0,400}defaults: \['TP', 'IP', 'NP', 'DP'\]/.test(S));
t('A′ 长注释已移到 abarHeads 头上',
  /Anything NOT on this list projects an A-position[\s\S]{0,120}key: 'abarHeads'/.test(S));
t('checkSubjacency 先折叠再计数',
  /var crossed = collapseExtendedProjections\(crossedBoundingNodes\(low\.id, high\.id\)\);/.test(S));
t('折叠规则含标志语例外', /children \|\| \[\]\)\[0\] === c\) \{ same = false; break; \}/.test(S));
t('设定说明不再指名具体语言',
  !/(Italian|意大利语)/.test(S.split("lexicon.boundingNodes.desc")[1].slice(0,600)));
t('七项理论设定全部挂上 affects',
  (S.match(/affects: 'lexicon\.[a-zA-Z]+\.affects'/g)||[]).length===7);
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
t('Shift+M 的说明提到画布为空的情形',
  /help\.k\.quickmerge': '[^']*canvas is empty/.test(S));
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
  /mcommandDomainSet\[n\.id\]\) \{\s*\n\s*inkColor = '#0F8A7E'/.test(S));
// One attachment test, used twice: over V it separates an adjunct clause from a
// complement clause, over N a relative clause from a complement clause of a
// noun. Two copies would drift apart, and the second copy is how the adjunct
// case came to depend on a label the reader had not written.
t('挂法判据只有一份', (S.match(/function clauseAttachment/g)||[]).length===1);
t('复杂 NP 用它分两类',
  /clauseAttachment\(clauseInside\);[\s\S]{0,220}complexNPRelative/.test(S));
t('附加语从句也用它', /clauseAttachment\(blockedCP\) === 'adjunct'\) return 'adjunct';/.test(S));
t('读不出挂法时退回通用档', /if \(kids\.length < 2\) return null;/.test(S));
t('六种孤岛文案中英各一份',
  (S.match(/'movement\.island\.(whIsland|adjunct|sententialSubject|complexNP|complexNPRelative|complexNPComplement)': /g)||[]).length===12);
// The Ross-style constraints. One switch, not three: they are one body of
// description, and three menu items would give a display detail more weight in
// the interface than it carries in the theory (the lesson of v207/v208).
// An island is a phenomenon; the three principles explain it. One master switch
// with the principles beneath it, rather than four side by side — which had put
// phenomenon and explanation on one level and left the fourth item named by
// exclusion from its neighbours, though all four were about islands.
t('孤岛是总开关且默认开', /getItem\(ISLAND_CHECK_KEY\)[\s\S]{0,80}v === '0' \? false : true/.test(S));
// THE ISLAND IS FOUND UNDER THE MASTER SWITCH, whatever the sub-switches say.
// Turning all three principles off asks to see the island without the reasons,
// not to see nothing — the island is the phenomenon, they are accounts of it.
// The first version gated detection on the sub-switches and a tree with a
// plain relative-clause island reported nothing at all.
t('四类检查在总开关下一律运行',
  /var allIsland = subjViolations\s*\n\s*\.concat\(checkCED\(\)\)\s*\n\s*\.concat\(ecpViolations\)\s*\n\s*\.concat\(checkOtherIslands\(\)\);/.test(S));
t('子开关只决定列不列', /av\.silent = !wanted;/.test(S));
t('构型性约束无独立开关',
  /av\.condition === 'otherIsland';/.test(S) && !/otherIslandsCheckEnabled/.test(S));
t('静默的不画星号', /violations = violations\.filter\(function\(v\) \{ return !v\.silent; \}\);/.test(S));
t('三条原则在菜单里是子项',
  (S.match(/menu-dropdown-item menu-dropdown-sub' \+ \(islandCheckEnabled/g)||[]).length===3);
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
  (S.match(/'movement\.island\.(leftBranch|coordinate|freezing)': /g)||[]).length===6 &&
  (S.match(/'movement\.violation\.(leftBranch|coordinate|freezing)': /g)||[]).length===6);
t('左分支排除杠层', /barLevelOfLabel\(plainLabelOf\(n\)\) !== 1;/.test(S));
t('并列结构标签是理论设定', /key: 'coordinationLabels'/.test(S));
// Every theory setting must also appear in the fake lexicon each harness hands
// the engine, or the check that reads it fails silently in the tests while
// working in the program. The coordinate-structure check did exactly that:
// green in a probe that passed the list by hand, blind in the gate that did not.
{
  const fs2 = require('fs');
  const keys = (S.match(/key: '([a-zA-Z]+)', group:/g) || [])
    .map(m => m.replace(/key: '|', group:/g, ''));
  const missing = [];
  ['regress.js', 'corpus.js', 'check_examples.js'].forEach(f => {
    const t2 = fs2.readFileSync(path.join(__dirname, f), 'utf8');
    keys.forEach(k => { if (t2.indexOf(k) < 0) missing.push(f + ':' + k); });
  });
  t('每项理论设定都出现在三套 harness 的设定表里' +
    (missing.length ? '（缺 ' + missing.join(', ') + '）' : ''), missing.length === 0);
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
t('先行词管辖＝c-统制且无同类干预',
  /return typedInterveners\(antecedentId, traceId\)\.length === 0;/.test(S));
// The ECP. Two routes, and the first one is why an object trace never violates
// it — theta-government is complement-hood, which is on the page, so no lexicon
// of theta grids was needed. The second route is Relativized Minimality, which
// is why this could not have been built before v230.
t('ECP 有开关且默认开', /getItem\(ECP_CHECK_KEY\)[\s\S]{0,80}v === '0' \? false : true/.test(S));
// Computed before the tree is drawn, like Subjacency, because the labels need
// to know which node blocks; the pipeline then reuses that result so what is
// coloured and what is reported cannot drift apart.
t('ECP 在画树前先算', /ecpViolations = checkECP\(\);/.test(S));
t('题元管辖＝是中心语的补语', /function isComplementOfHead[\s\S]{0,600}sister is a phrase: adjoined/.test(S));
t('标志语不算补语', /if \(kids\[0\] === n\.id\) return false;\s*\/\/ a specifier is not a complement/.test(S));
t('先行词管辖走相对最简性', /if \(antecedentGoverns\(up\.id, traceId\)\) return \{ ok: true, via: 'antecedent' \};/.test(S));
t('只查 A′ 语迹', /if \(movementKindOf\(n\.id\) !== 'A-bar'\) continue;/.test(S));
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
t('拦路者被标色', /ecpBlockerIds\[n\.id\]\) \{\s*\n\s*inkColor = '#8E44AD'/.test(S));
t('拦路者集合每次渲染重算', /ecpBlockerIds = \{\};/.test(S));
t('ECP 有自己的图例一节',
  /sections\.push\(\{\s*\n\s*title: t\('legend\.ecp\.title'\)/.test(S));
t('图例文案中英各一份',
  (S.match(/'legend\.ecp\.(title|blocker|note)': /g)||[]).length===6);
// The CED. Its subject is the DOMAIN, not the extracted element — the easiest
// confusion here — and proper government of a domain is complement-hood, so it
// reuses the test the ECP's theta-government already uses.
t('CED 有开关且默认开', /getItem\(CED_CHECK_KEY\)[\s\S]{0,80}v === '0' \? false : true/.test(S));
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
  /if \(isSpec\) return 'subjectIsland';/.test(S) && /return 'adjunctIsland';/.test(S));
t('名词内的附加从句仍叫关系从句',
  /sameCategory\(categoryLetterOf\(host\), 'N'\) && categoryLetterOf\(d\) === 'C'/.test(S));
t('两条新名称中英各一份',
  (S.match(/'movement\.island\.(subjectIsland|adjunctIsland)': /g)||[]).length===4);
// The notice reads island, then principles, then nodes. One island read as
// several problems when every violation was listed side by side, and its name
// was repeated once per constraint.
// The prefix matters: without it a reader saw `complex NP, relative clause`
// and had no way to know the line was about an island at all.
t('提示条以孤岛点题，按孤岛、原则、节点三段',
  /'island\.notice': 'Island: \{island\} — violates \{principles\} — \{list\}'/.test(S));
t('构型性约束没有原则可列时另有措辞', /'island\.notice\.noPrinciple'/.test(S));
t('局部性以外仍用原来的列表',
  /msg = violations\.length === 1\s*\n\s*\? t\('binding\.notice\.one'/.test(S));
t('孤岛名去重', /if \(v\.island && !seenName\[v\.island\]\)/.test(S));
t('原则名去重，且静默的不算', /if \(!v\.silent && pr && !seenPrin\[pr\]\)/.test(S));
// THE SUB-SWITCHES NEVER DECIDE WHETHER SOMETHING IS LOOKED FOR, only whether
// it is listed. Twice now a sub-switch has crept into a condition that gates
// the computation — first in the pipeline, then in the pre-render pass that
// the labels depend on — and both times the island went unreported with the
// master switch on. The only place they may appear is the `wanted` test and
// the tick in the menu.
{
  const gates = [];
  const context = S.split('\n');
  context.forEach(function (line, i) {
    if (!/(subjacency|ced|ecp)CheckEnabled/.test(line)) return;
    if (/av\.condition ===/.test(line)) return;          // choosing what to list
    if (/\u2713|check">/.test(line)) return;                  // the menu tick
    if (/^\s*(var |function |\s*\w+CheckEnabled = )/.test(line)) return;   // declarations
    if (/localStorage/.test(line)) return;
    if (/set\w*CheckEnabled\(/.test(line)) return;        // flipping the switch itself
    // Colouring is presentation, not computation: a principle that is not being
    // listed should not paint the tree, and the legend explaining those colours
    // then follows without a rule of its own.
    if (/CrossedIds|BlockerIds/.test(line + (context[i + 1] || ''))) return;
    gates.push('line ' + (i + 1) + ': ' + line.trim().slice(0, 60));
  });
  t('子开关不出现在任何「要不要算」的条件里' + (gates.length ? '（' + gates[0] + '）' : ''),
    gates.length === 0);
}

console.log('\n接线检查：通过 '+ok+'，失败 '+bad);
process.exit(bad?1:0);
