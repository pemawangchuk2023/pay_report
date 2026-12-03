import { readPages } from './lib/source.mjs';
const mode = process.argv[2] || 'layout';
const from = Number(process.argv[3]);
const to = Number(process.argv[4] || from);
for (const p of readPages(mode)) {
  if (p.pdfPage < from || p.pdfPage > to) continue;
  console.log(`===== PDF p.${p.pdfPage} (printed ${p.printed}) =====`);
  p.lines.forEach((l, i) => console.log(String(i).padStart(3) + '|' + l));
}
