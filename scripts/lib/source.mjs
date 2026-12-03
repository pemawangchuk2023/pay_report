// Splits the pdftotext output into pages and strips the running footer.
// Pure, no network, no external dependencies.  Shared by the content build and
// the verification script so the two can never disagree about what the PDF says.
import fs from 'node:fs';
import path from 'node:path';

export const SOURCE_DIR = path.join(process.cwd(), 'content', 'source');

/**
 * The running footer, in both of its alignments.  On the rotated landscape
 * pages pdftotext merges it into a line of table text, so it has to be matched
 * anywhere in a line rather than only on a line of its own.
 */
const TITLE = String.raw`REPORT\s+OF\s+THE\s+SEVENTH\s+PAY\s+COMMISSION`;
const NUM = String.raw`([\divx]+)`;
const BAR = String.raw`\s*\|\s*`;
const FOOTER = new RegExp(`(?:${TITLE}${BAR}${NUM})|(?:${NUM}${BAR}${TITLE})`);

/**
 * Reads one pdftotext mode and returns one entry per PDF page.
 *
 * `lines` has the running footer blanked out — replaced by an equal number of
 * spaces, not deleted, so that character column positions stay intact for the
 * fixed-column table parser.  `printed` is the page number the PDF itself
 * prints in that footer (null on pages that print none, such as the cover).
 */
export function readPages(mode) {
  const raw = fs.readFileSync(path.join(SOURCE_DIR, `${mode}.txt`), 'utf8');
  // pdftotext writes \f at the start of every page after the first.
  const chunks = raw.replace(/\r/g, '').split('\f');
  const pages = chunks.map((chunk, i) => {
    let printed = null;
    const lines = chunk.split('\n').map((line) => {
      const m = line.match(FOOTER);
      if (!m) return line.replace(/\s+$/, '');
      printed = m[1] ?? m[2];
      const blanked =
        line.slice(0, m.index) +
        ' '.repeat(m[0].length) +
        line.slice(m.index + m[0].length);
      return blanked.replace(/\s+$/, '');
    });
    while (lines.length && lines[lines.length - 1] === '') lines.pop();
    return { pdfPage: i + 1, printed, lines };
  });
  // A trailing form feed yields one empty trailing chunk.
  while (pages.length && pages[pages.length - 1].lines.length === 0) pages.pop();
  return pages;
}

/** Every number in a string, exactly as written (separators and decimals kept). */
export function numbersIn(text) {
  return text.match(/\d[\d,]*(?:\.\d+)?/g) || [];
}

/** Collapses whitespace runs so comparisons ignore the PDF's column padding. */
export function squash(text) {
  return text.replace(/\s+/g, ' ').trim();
}
