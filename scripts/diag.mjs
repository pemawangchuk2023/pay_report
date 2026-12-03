import fs from 'node:fs';
import { readPages, squash, numbersIn } from './lib/source.mjs';
import { accountByPage } from './lib/account.mjs';
const report = JSON.parse(fs.readFileSync('content/report.json', 'utf8'));
const pages = readPages('layout');
const built = accountByPage(report);
const counts = (a) => { const m = new Map(); for (const x of a) m.set(x, (m.get(x) ?? 0) + 1); return m; };
let bad = 0;
for (const p of pages) {
  if (p.pdfPage < 4) continue;
  const src = counts(numbersIn(squash(p.lines.join(' '))));
  const blt = counts((built.get(p.pdfPage) ?? []).flatMap((s) => numbersIn(s)));
  const miss = [], ext = [];
  for (const [k, v] of src) { const g = blt.get(k) ?? 0; if (g < v) miss.push(k + 'x' + (v - g)); }
  for (const [k, v] of blt) { const w = src.get(k) ?? 0; if (v > w) ext.push(k + 'x' + (v - w)); }
  if (miss.length || ext.length) { bad++; console.log('p.' + p.pdfPage + ' MISS[' + miss.join(' ') + '] EXTRA[' + ext.join(' ') + ']'); }
}
console.log('pages with differences:', bad, 'of', pages.length - 3);
