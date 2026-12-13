// lists every [text, voice] the course can play, for pre-recording
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
eval(fs.readFileSync(path.join(root, 'data.js'), 'utf8') + fs.readFileSync(path.join(root, 'lessons.js'), 'utf8') + `
const out = [];
LETTERS.forEach(L => out.push([L.n, 'ar']));
Object.values(LESSONS).forEach(l => l.words.forEach(w => {
  out.push([w.ar, 'ar']);
  if (l.egTip !== undefined && EG[w.ar]) out.push([EG[w.ar][0], 'eg']);
}));
HARAKAT.forEach(h => out.push([h.mark, 'ar']));
[...HK_VOWELS, ...HK_LONG, ['ْ','']].forEach(([v]) => HK_GRID.forEach(([L]) => out.push([L + v, 'ar'])));
fs.writeFileSync(process.argv[2], JSON.stringify(out));
`);
