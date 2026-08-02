// Check 1 — SYNTAX. Pull every <script> block out of the file and parse it.
const fs = require('fs');
const file = process.argv[2] || '../syntax_builder.html';
const html = fs.readFileSync(file, 'utf8');
const re = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
let m, i = 0, bad = 0;
while ((m = re.exec(html)) !== null) {
  i++;
  const body = m[1];
  const before = html.slice(0, m.index).split('\n').length;
  try {
    new Function(body);
    console.log('  OK    script block #' + i + ' (line ' + before + '), ' + body.split('\n').length + ' lines');
  } catch (e) {
    bad++;
    console.log('  FAIL  script block #' + i + ' (line ' + before + '): ' + e.message);
  }
}
console.log(bad ? '\nSYNTAX: ' + bad + ' block(s) failed' : '\nSYNTAX: all ' + i + ' block(s) parse');
process.exit(bad ? 1 : 0);
