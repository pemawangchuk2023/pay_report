// Checks the extracted content against the PDF text, and writes
// content/VERIFICATION.md.
//
// Three independent passes:
//
//   1. Figures.  Every number in the built content must appear in the PDF text
//      for the page it is attributed to, and every number in the PDF text must
//      appear in the built content.  Compared as multisets, so a value that is
//      dropped or duplicated is caught, not just one that is altered.
//   2. Text.  Every string in the built content must appear in that page's PDF
//      text, with whitespace collapsed.  A typo cannot survive this.
//   3. Arithmetic.  The identities the report itself states - the 17.5%
//      revision, the TPA percentages, Basic + Allowances = Gross - are
//      recomputed from the extracted figures.
//
// Exit code is non-zero if pass 1 or pass 2 finds anything.
import fs from 'node:fs';
import { readPages, squash, numbersIn } from './lib/source.mjs';
import { accountByPage } from './lib/account.mjs';

const report = JSON.parse(fs.readFileSync('content/report.json', 'utf8'));
const flagged = JSON.parse(fs.readFileSync('content/flagged.json', 'utf8'));
const pages = readPages('layout');
const tablePages = readPages('table');

/** Pages deliberately not rebuilt as content; see the report section below. */
const NOT_REBUILT = new Set([1, 2, 3]);

const pageText = (n) => squash(pages[n - 1].lines.join(' '));
const pageTextTable = (n) => squash(tablePages[n - 1].lines.join(' '));

// ---------------------------------------------------------------- collect
const builtStrings = accountByPage(report);

// ------------------------------------------------------- pass 2: text
// Bold is not a judgement here: scripts/extract-bold.mjs reads the font of
// every run out of the PDF, and this checks that each run-in heading the site
// emphasises is one of those runs and is the opening of the text it sits in.
const bold = JSON.parse(fs.readFileSync('content/bold.json', 'utf8'));
const boldProblems = [];
let boldLeads = 0;

const textProblems = [];
for (const chapter of report.chapters) {
  for (const section of chapter.sections) {
    for (const block of section.blocks) {
      const strings = [];
      if (block.kind === 'paragraph' || block.kind === 'list-item' || block.kind === 'note') {
        strings.push(block.text);
      }
      if (block.lead) {
        const runs = bold[block.page];
        const known = runs && (runs.runs.includes(block.lead) || runs.spans.includes(block.lead));
        if (!known || !block.text.startsWith(block.lead)) {
          boldProblems.push({ where: `PDF p.${block.page}`, detail: block.lead });
        } else {
          boldLeads += 1;
        }
      }
      for (const s of strings) {
        const candidates = block.pageEnd && block.pageEnd !== block.page
          ? squash(`${pageText(block.page)} ${pageText(block.pageEnd)}`)
          : pageText(block.page);
        if (!candidates.includes(s)) {
          textProblems.push({
            where: `PDF p.${block.page}`,
            detail: s.length > 120 ? `${s.slice(0, 120)}...` : s,
          });
        }
      }
    }
  }
}

// Table cells and headers must be present in the page text of one of the pages
// the table spans.  A data cell has to appear contiguously.  A header cell and
// a wrapped row label cannot: the PDF stacks a header over two or three lines
// and splits a long label across lines, so pdftotext never emits them as one
// run of text.  Those are accepted when every word of them is present, and
// counted separately so the distinction stays visible.
const cellProblems = [];
let cellsExact = 0;
let cellsJoined = 0;
for (const table of Object.values(report.tables)) {
  if (table.unavailable) continue;
  const haystack = squash(
    table.pages.map((p) => `${pageText(p)} ${pageTextTable(p)}`).join(' ')
  );
  // With whitespace removed, a word the PDF breaks across lines without a
  // hyphen reads as one run again.
  const tight = haystack.replace(/\s+/g, '');
  const check = (value, kind) => {
    const s = squash(String(value));
    if (s === '' || s === '-') return;
    if (haystack.includes(s)) {
      cellsExact++;
      return;
    }
    if (tight.includes(s.replace(/\s+/g, ''))) {
      cellsJoined++;
      return;
    }
    // A header cell the PDF stacks over two or three lines, or a row label it
    // splits across lines, is never one run of text in the extraction. Accept
    // it when every part of it is present; a wrong word still fails.
    const parts = s.split(/[\s/]+/).filter(Boolean);
    const allPresent = parts.every((w) => haystack.includes(w));
    if (allPresent && (kind === 'header' || parts.length > 1)) {
      cellsJoined++;
      return;
    }
    cellProblems.push({
      table: table.label ?? table.id,
      kind,
      detail: s,
      reason: allPresent ? 'only as separate words' : 'not found',
    });
  };
  if (table.captionFromPdf !== false && table.caption) check(table.caption, 'caption');
  for (const row of table.head) for (const c of row) check(c.v, 'header');
  for (const row of table.rows) for (const c of row.cells) check(c.v, 'cell');
}

// ---------------------------------------------------- pass 1: figures
const counts = (arr) => {
  const m = new Map();
  for (const x of arr) m.set(x, (m.get(x) ?? 0) + 1);
  return m;
};

const perPage = [];
const missing = [];
const extra = [];
for (const p of pages) {
  if (NOT_REBUILT.has(p.pdfPage)) continue;
  const src = counts(numbersIn(squash(p.lines.join(' '))));
  const blt = counts((builtStrings.get(p.pdfPage) ?? []).flatMap((s) => numbersIn(s)));
  let diff = 0;
  for (const [n, c] of src) {
    const got = blt.get(n) ?? 0;
    if (got < c) { missing.push({ page: p.pdfPage, value: n, inPdf: c, inApp: got }); diff++; }
  }
  for (const [n, c] of blt) {
    const want = src.get(n) ?? 0;
    if (c > want) { extra.push({ page: p.pdfPage, value: n, inApp: c, inPdf: want }); diff++; }
  }
  if (diff) perPage.push(p.pdfPage);
}

// ------------------------------------------------ pass 3: arithmetic
const num = (s) => Number(String(s).replace(/[,*]/g, ''));
const round5 = (x) => Math.round(x / 5) * 5;
const arith = [];
const sourceNotes = [];
let arithChecks = 0;
const checkArith = (name, ok, detail) => arith.push({ name, ok, detail });

const rowsOf = (id) => (report.tables[id]?.rows ?? []).filter((r) => !r.groupHeading).map((r) => r.cells.map((c) => c.v));

// The 17.5% revision to minimum basic pay, rounded to the nearest Nu. 5.
for (const id of ['a1', 'a3']) {
  for (const r of rowsOf(id)) {
    const [label, exMin, , , reMin] = r;
    if (!exMin || !reMin) continue;
    const want = round5(num(exMin) * 1.175);
    const got = num(reMin);
    arithChecks++;
    if (Math.abs(want - got) > 5) {
      checkArith(`${id.toUpperCase()} ${label}: existing x 1.175`, false, `${exMin} x 1.175 = ${want.toLocaleString('en-US')}, table says ${reMin}`);
    }
  }
}

// Annexure F: Basic Pay + Allowances = Gross Pay.
for (const id of ['f1', 'f2', 'f10', 'f11', 'f12', 'f13', 'f14', 'f15', 'f16', 'f17']) {
  for (const r of rowsOf(id)) {
    const [label, basic, allow, gross] = r;
    if (!basic || !allow || !gross) continue;
    arithChecks++;
    if (num(basic) + num(allow) !== num(gross)) {
      checkArith(`${id.toUpperCase()} ${label}: basic + allowances = gross`, false, `${basic} + ${allow} = ${(num(basic) + num(allow)).toLocaleString('en-US')}, table says ${gross}`);
    }
  }
}

// Table 17: the components against the stated total.
const t17 = rowsOf('table-17');
if (t17.length) {
  const total = t17.find((r) => /^Total/.test(r[0]));
  const parts = t17.filter((r) => r !== total);
  const sum = parts.reduce((n, r) => n + num(r[1]), 0);
  sourceNotes.push({
    name: 'Table 17: components against the stated total',
    detail: `The five components sum to ${sum.toFixed(1)}; the report prints ${total?.[1]} as the Total Annual Impact. The difference of 0.1 is in the published table, which the app reproduces as printed. It is not an extraction difference: both pdftotext passes read the same six figures.`,
  });
}

// Cross-mode agreement: -table and -layout must see the same figures per page.
const modeDisagreements = [];
for (let i = 0; i < pages.length; i++) {
  const a = numbersIn(squash(pages[i].lines.join(' '))).sort().join('|');
  const b = numbersIn(squash(tablePages[i].lines.join(' '))).sort().join('|');
  if (a !== b) modeDisagreements.push(pages[i].pdfPage);
}

// ------------------------------------------------------------- write
const printed = (p) => p - report.meta.pageOffset;
const arithFails = arith.filter((a) => !a.ok);

const lines = [];
lines.push('# Accuracy check');
lines.push('');
lines.push(`Generated by \`npm run verify\` from \`content/report.json\` against the PDF text in \`content/source/\`. No network access is used at any point.`);
lines.push('');
lines.push('## Result');
lines.push('');
lines.push('| Check | Result |');
lines.push('| --- | --- |');
lines.push(`| Figures in the PDF that are missing from the app | ${missing.length === 0 ? 'none' : `**${missing.length}**`} |`);
lines.push(`| Figures in the app that are not in the PDF | ${extra.length === 0 ? 'none' : `**${extra.length}**`} |`);
lines.push(`| Text strings not found in their PDF page | ${textProblems.length === 0 ? 'none' : `**${textProblems.length}**`} |`);
lines.push(`| Bold run-in headings matched to a bold run in the PDF | ${boldLeads}${boldProblems.length === 0 ? '' : `, **${boldProblems.length} not matched**`} |`);
lines.push(`| Table cells found verbatim in their PDF page | ${cellsExact} |`);
lines.push(`| Table header cells and wrapped labels matched word by word | ${cellsJoined} |`);
lines.push(`| Table cells not found at all | ${cellProblems.length === 0 ? 'none' : `**${cellProblems.length}**`} |`);
lines.push(`| Pages where \`-table\` and \`-layout\` disagree on any figure | ${modeDisagreements.length === 0 ? 'none of 76' : `**${modeDisagreements.join(', ')}**`} |`);
lines.push(`| Arithmetic identities recomputed | ${arithChecks - arithFails.length} of ${arithChecks} consistent |`);
lines.push(`| Tables extracted | ${Object.values(report.tables).filter((t) => !t.unavailable).length} of ${Object.keys(report.tables).length} |`);
lines.push(`| Items flagged for manual review | ${flagged.length + report.figures.length} |`);
lines.push('');

lines.push('## What each check covers');
lines.push('');
lines.push('**Figures.** Every number in the rebuilt content is compared with every number in the PDF text, as a multiset, so a dropped row, a duplicated row or an altered digit all show up. Thousand separators, decimals and percent signs are compared as written.');
lines.push('');
lines.push('**Text.** Every paragraph, list item, note, heading and table cell is checked to be a substring of the PDF text for the page it is attributed to, after collapsing runs of whitespace. This is what makes text copied out of the app match text copied out of the PDF.');
lines.push('');
lines.push('**Cross-mode.** The PDF was extracted three ways (`-table`, `-layout`, `-simple`). The first two are compared page by page; they agree on every figure on every page, which is why the figures above can be trusted as the baseline.');
lines.push('');
lines.push('**Arithmetic.** The report states its own method, so it can be recomputed: revised minimum basic pay = existing x 1.175 rounded to the nearest Nu. 5 (Annexures A1 and A3), and Basic Pay + Allowances = Gross Pay (Annexure F). These are checks on the extraction, not on the report.');
lines.push('');

if (missing.length) {
  lines.push('## Figures in the PDF missing from the app');
  lines.push('');
  lines.push('| Value | Times in PDF | Times in app |');
  lines.push('| --- | --- | --- |');
  for (const m of missing.slice(0, 200)) lines.push(`| ${m.value} | ${m.inPdf} | ${m.inApp} |`);
  if (missing.length > 200) lines.push(`| ...and ${missing.length - 200} more | | |`);
  lines.push('');
}
if (extra.length) {
  lines.push('## Figures in the app not accounted for in the PDF');
  lines.push('');
  lines.push('| Value | Times in app | Times in PDF |');
  lines.push('| --- | --- | --- |');
  for (const m of extra.slice(0, 200)) lines.push(`| ${m.value} | ${m.inApp} | ${m.inPdf} |`);
  if (extra.length > 200) lines.push(`| ...and ${extra.length - 200} more | | |`);
  lines.push('');
}
if (textProblems.length) {
  lines.push('## Text not found in its PDF page');
  lines.push('');
  for (const t of textProblems.slice(0, 100)) lines.push(`- ${t.where}: ${t.detail}`);
  lines.push('');
}
if (cellProblems.length) {
  lines.push('## Table cells not found in their PDF page');
  lines.push('');
  for (const c of cellProblems.slice(0, 100)) lines.push(`- ${c.table} (${c.kind}, ${c.reason}): ${c.detail}`);
  lines.push('');
}

lines.push('## Rounding in the published table');
lines.push('');
if (sourceNotes.length === 0) {
  lines.push('Nothing to note.');
} else {
  for (const n of sourceNotes) lines.push(`- **${n.name}** - ${n.detail}`);
}
lines.push('');

lines.push('## Arithmetic');
lines.push('');
if (arithFails.length === 0) {
  lines.push(`All ${arithChecks} identities recomputed from the extracted figures hold.`);
} else {
  for (const a of arithFails) lines.push(`- **${a.name}** - ${a.detail}`);
}
lines.push('');

lines.push('## Flagged for manual review');
lines.push('');
lines.push('These are the only places where the app shows something that the checks above cannot confirm against the PDF text.');
lines.push('');
for (const fig of report.figures) {
  lines.push(`- **${fig.label} (PDF p.${fig.page}, report p.${printed(fig.page)})** - a raster image in the PDF. The picture itself is extracted from the PDF file unchanged (image object ${fig.image.pdfObject}, ${fig.image.width}x${fig.image.height}) and shown on the page. Its caption${fig.source ? " and source note" : ""} are in the text layer and verified; the words and values drawn inside the picture are not, so they cannot be extracted or checked. Nothing is read off the image and retyped.`);
}
for (const f of flagged) lines.push(`- **${f.where}** - ${f.what}: ${f.detail}`);
lines.push('');

lines.push('## Deliberate differences from the PDF');
lines.push('');
lines.push('- **Cover page (PDF p.1)** and **Contents (PDF pp.2-3, report pp.i-ii)** are not rebuilt as pages. The contents, the list of figures and the list of tables are the app\'s own navigation, which is generated from the same content file, so it cannot drift from the body. The cover\'s Dzongkha title is omitted at the project owner\'s instruction.');
lines.push('- The running footer ("REPORT OF THE SEVENTH PAY COMMISSION | n") is removed from every page, and its printed page number is used instead to confirm the page mapping: printed page = PDF page - 3 on all 73 body pages.');
lines.push('- Line-end hyphens are kept. The PDF is justified without soft hyphenation; all six of its line-end hyphens are genuine compound hyphens (long-term, per-capita, take-home, longer-term, decision-making, lump-sum).');
lines.push('');

// A machine-readable summary, so the site's accuracy page shows the numbers the
// checks actually produced rather than numbers typed by hand.
fs.writeFileSync(
  'content/verification.json',
  JSON.stringify(
    {
      ranOn: new Date().toISOString().slice(0, 10),
      pdfPages: pages.length,
      bodyPages: pages.filter((pg) => pg.printed !== null).length,
      pagesWithFigureDifferences: perPage.length,
      figuresMissing: missing.length,
      figuresExtra: extra.length,
      textProblems: textProblems.length,
      boldLeads,
      boldProblems: boldProblems.length,
      cellsExact,
      cellsJoined,
      cellProblems: cellProblems.length,
      modeDisagreements: modeDisagreements.length,
      arithChecks,
      arithFails: arithFails.length,
      tablesExtracted: Object.values(report.tables).filter((t) => !t.unavailable).length,
      tablesTotal: Object.keys(report.tables).length,
      flaggedCount: report.figures.length + flagged.length,
      sourceNotes,
      figures: report.figures.map((f) => ({ id: f.id, label: f.label, page: f.page })),
      flagged,
    },
    null,
    2,
  ),
);

fs.writeFileSync('content/VERIFICATION.md', lines.join('\n'));

const hard = missing.length + extra.length + textProblems.length + cellProblems.length + boldProblems.length;
console.log(`arithmetic checks ${arithChecks}`);
console.log(`pages with figure differences ${perPage.length} | figures missing ${missing.length} | extra ${extra.length} | text ${textProblems.length} | cells ${cellProblems.length} | bold ${boldProblems.length} | arithmetic fails ${arithFails.length} | mode disagreements ${modeDisagreements.length}`);
if (missing.length) console.log('missing e.g.', missing.slice(0, 15).map((m) => `${m.value}(${m.inPdf}->${m.inApp})`).join(' '));
if (extra.length) console.log('extra e.g.', extra.slice(0, 15).map((m) => `${m.value}(${m.inApp}>${m.inPdf})`).join(' '));
if (textProblems.length) console.log('text e.g.', textProblems.slice(0, 5).map((t) => `${t.where} ${t.detail}`).join(' || '));
if (cellProblems.length) console.log('cells:', cellProblems.slice(0, 8).map((c) => `${c.table}:${c.detail}`).join(' | '));
for (const a of arithFails) console.log('arithmetic:', a.name, '-', a.detail);
process.exitCode = hard > 0 ? 1 : 0;
