import fs from 'node:fs';
import { readPages, squash, numbersIn } from './lib/source.mjs';
import { accountByPage } from './lib/account.mjs';
const report = JSON.parse(fs.readFileSync('content/report.json', 'utf8'));
const L = readPages('layout');
const built = accountByPage(report);
for (const arg of process.argv.slice(2)) {
  const [pg, val] = arg.split('=');
  const page = Number(pg);
  const src = numbersIn(squash(L[page - 1].lines.join(' '))).filter((x) => x === val).length;
  const hits = (built.get(page) ?? []).filter((s) => numbersIn(s).includes(val));
  const got = hits.reduce((n, s) => n + numbersIn(s).filter((x) => x === val).length, 0);
  console.log(`p.${page} "${val}" source=${src} built=${got}`);
  hits.forEach((s) => console.log('   > ' + s.slice(0, 150)));
}
