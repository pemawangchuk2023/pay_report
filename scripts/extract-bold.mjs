// Writes content/bold.json: for every PDF page, the text the report sets in a
// bold font.
//
// The PDF's text layer records the font of every run, so where the report
// prints bold is a fact that can be read out of the file rather than a
// judgement about which lines look like headings.  The content build uses this
// to mark the same words bold on the page, and verify.mjs checks that every
// bold run it marks is one of these.
import fs from 'node:fs';
import { openPdf, pageRuns } from './lib/pdf-text.mjs';
import { readPages, squash } from './lib/source.mjs';

const PDF = 'public/report/REPORT OF THE SEVENTH PAY COMMISSION.pdf';

const pdf = openPdf(PDF);
const textPages = readPages('layout');
if (pdf.pages.length !== textPages.length) {
  throw new Error(
    `the PDF has ${pdf.pages.length} page objects but pdftotext read ${textPages.length} pages`,
  );
}

const cache = new Map();
const pages = {};
let runCount = 0;
let boldCount = 0;

for (let i = 0; i < pdf.pages.length; i++) {
  const runs = pageRuns(pdf, i, cache);
  runCount += runs.length;

  // One run per line, and the maximal spans of adjacent bold runs. A bold
  // heading or lead-in that wraps is drawn as one run per line, so the span is
  // what matches it whole; the spans end wherever ordinary text resumes.
  const bold = [];
  const spans = [];
  let open = null;
  for (const run of runs) {
    const text = squash(run.text);
    if (!run.bold || text === '') {
      if (!run.bold && text !== '') open = null;
      continue;
    }
    bold.push(text);
    if (open === null) {
      open = { text };
      spans.push(open);
    } else {
      open.text = squash(`${open.text} ${text}`);
    }
  }
  if (bold.length > 0) {
    pages[i + 1] = { runs: bold, spans: spans.map((s) => s.text) };
    boldCount += bold.length;
  }
}

fs.writeFileSync(`content/bold.json`, `${JSON.stringify(pages, null, 1)}\n`);
console.log(
  `bold: ${boldCount} runs on ${Object.keys(pages).length} of ${pdf.pages.length} pages ` +
    `(${runCount} runs read in all) -> content/bold.json`,
);
