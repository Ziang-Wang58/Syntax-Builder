// LOAD ORDER — the gate that exists because the reconstruction cannot see it.
//
// Every other gate here reads the document that srcprep.loadSource() puts back
// together: one <style> block, one <script> block, exactly the bytes that used
// to be the single file. That is the right thing for them to read, and it is
// deliberately NOT what the browser loads.
//
// The difference is one rule. Function declarations hoist within a script
// block; they do NOT hoist across separate <script> tags. So a top-level
// statement in src/05 that calls a function declared in src/40 runs fine in the
// reconstruction and throws ReferenceError in the browser — and that is exactly
// the class of fault the split introduced. Proving the split safe with the
// reconstruction alone would be proving it with the one method that cannot see
// the new risk.
//
// So this reads the REAL files, in the REAL order index.html declares, and
// executes them one at a time in a shared global — which is what "compiled
// separately, sharing one global object" means. The first file to throw is
// named.
//
// ITS LIMIT, WHICH IS LARGE: jsdom does no layout and measures no SVG. This
// says that loading and startup do not throw for want of an identifier. It says
// nothing about rendering, geometry, or interaction; those are still only
// visible in a browser.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { scriptSources } = require('./srcprep.js');

const file = process.argv[2] || path.join(__dirname, '..', 'index.html');
const dir = path.dirname(path.resolve(file));

let JSDOM;
try {
  JSDOM = require('jsdom').JSDOM;
} catch (e) {
  console.log('  跳过  未安装 jsdom（npm i），无法执行加载顺序检查');
  console.log('\nLOAD ORDER: skipped');
  process.exit(0);
}

const files = scriptSources(file);
if (files.length === 0) {
  console.log('  失败  index.html 没有列出任何脚本文件');
  process.exit(1);
}

// The program logs on startup and warns when localStorage is unavailable, which
// it is under file:// in jsdom. Those lines are the program talking, not this
// gate reporting, and mixing them into the gate output makes a passing run look
// like a failing one. Nothing is lost by dropping them: a fault here arrives as
// a thrown exception from runInContext below, never as a console line.
const vc = new (require('jsdom').VirtualConsole)();
const dom = new JSDOM(fs.readFileSync(file, 'utf8'), {
  url: 'file://' + dir.replace(/\\/g, '/') + '/index.html',
  runScripts: 'outside-only',
  pretendToBeVisual: true,
  virtualConsole: vc
});
const win = dom.window;
// Things jsdom does not implement that the program calls during startup. Each
// one is a stub, not a fix: this gate is about identifiers resolving, and a
// missing browser API would report as a fault in whichever file happened to
// call it first.
win.matchMedia = win.matchMedia || function () {
  return { matches: false, addListener: function () {}, removeListener: function () {},
           addEventListener: function () {}, removeEventListener: function () {} };
};
win.scrollTo = win.scrollTo || function () {};
if (win.SVGElement && win.SVGElement.prototype && !win.SVGElement.prototype.getBBox) {
  win.SVGElement.prototype.getBBox = function () { return { x: 0, y: 0, width: 0, height: 0 }; };
}
if (!win.indexedDB) win.indexedDB = { open: function () { return { addEventListener: function () {} }; } };

const ctx = vm.createContext(win);

let bad = 0;
for (const rel of files) {
  const code = fs.readFileSync(path.join(dir, rel), 'utf8');
  try {
    vm.runInContext(code, ctx, { filename: rel });
    console.log('  通过  ' + rel);
  } catch (e) {
    bad++;
    console.log('  失败  ' + rel + '：' + e.name + ': ' + e.message);
    // Everything after this would fail for want of what this file did not
    // define, so the list of names below is noise. Stop at the first.
    break;
  }
}

console.log(bad
  ? '\nLOAD ORDER: 在真实的声明顺序下执行失败，见上面点名的文件'
  : '\nLOAD ORDER: ' + files.length + ' 个文件按声明顺序执行，无 ReferenceError');
process.exit(bad ? 1 : 0);
