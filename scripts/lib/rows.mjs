// Row-reading strategies.  Each returns cells that are substrings of the
// pdftotext output, with whitespace collapsed; none of them can introduce a
// value that is not on the page.
import { lines, cut, gaps } from './extract.mjs';
import { squash } from './source.mjs';

/**
 * Splits a row into its label and its figures.
 *
 * Reliable for any table whose data cells are all numeric, which is most of the
 * annexure tables.  It does not depend on column positions, so it is immune to
 * the ragged spacing pdftotext produces when a column's values differ in width.
 */
export function numericRow(line) {
  // The label ends at the first column gutter that is followed by a figure, so
  // a label that itself contains digits ("ES-1", "P2/SS1") stays intact.
  const m = line.match(/\s{2,}(?=[\d(-])/);
  if (!m) return null;
  const label = squash(line.slice(0, m.index));
  const figures = line.slice(m.index).match(/-|\(?[\d,]+(?:\.\d+)?\)?[%*]?/g) || [];
  if (figures.length === 0) return null;
  return [label, ...figures.map((f) => squash(f))];
}
export function numericRows(mode, pdfPage, from, to, width, label = '') {
  const out = [];
  for (const line of lines(mode, pdfPage, from, to)) {
    if (line.trim() === '') continue;
    const row = numericRow(line);
    if (!row) {
      // A line with no figure at all is the rest of a wrapped label.
      if (out.length) {
        const prev = out[out.length - 1];
        prev[0] = squash(`${prev[0]} ${line}`);
        continue;
      }
      throw new Error(`${label}p.${pdfPage}: no figures on "${squash(line)}"`);
    }
    if (width && row.length !== width) {
      throw new Error(
        `${label}p.${pdfPage}: expected ${width} cells, read ${row.length} from "${squash(line)}"`
      );
    }
    out.push(row);
  }
  return out;
}

/** Fixed-column slicing over a line range, keeping empty cells. */
export function cutRowsKeep(mode, pdfPage, from, to, starts) {
  return lines(mode, pdfPage, from, to)
    .map((l) => cut(l, starts))
    .filter((r) => r.some((c) => c !== ''));
}

/** Two-or-more-spaces splitting over a line range. */
export function gapRowsOf(mode, pdfPage, from, to) {
  return lines(mode, pdfPage, from, to)
    .map((l) => gaps(l))
    .filter((r) => r.length > 0);
}
