// Primitives for lifting text out of the pdftotext output.
//
// Nothing here invents content: every string returned is a substring of the
// extracted PDF text, with whitespace collapsed.  The two table strategies are
// deliberately different so that the right one can be picked per table:
//
//   gaps()  - split a row wherever two or more spaces occur.  Correct for
//             narrow tables whose cell text never contains a wide gap.
//   cut()   - slice each row at fixed character columns.  Correct for the wide
//             rotated tables, where cell text is sparse and ragged but the
//             column positions are stable.
import { readPages, squash } from './source.mjs';

const CACHE = new Map();
function pages(mode) {
  if (!CACHE.has(mode)) CACHE.set(mode, readPages(mode));
  return CACHE.get(mode);
}

/** One page, by PDF page number (1-based, as the file is paginated). */
export function page(mode, pdfPage) {
  const p = pages(mode)[pdfPage - 1];
  if (!p) throw new Error(`no PDF page ${pdfPage} in ${mode}.txt`);
  return p;
}

/** Raw lines `from`..`to` inclusive, 0-based within the page. */
export function lines(mode, pdfPage, from, to = from) {
  return page(mode, pdfPage).lines.slice(from, to + 1);
}

/** A ruler plus numbered lines, for working out column boundaries by eye. */
export function ruler(mode, pdfPage, from, to) {
  const ls = page(mode, pdfPage).lines;
  const width = Math.max(...ls.map((l) => l.length), 0);
  let tens = '';
  for (let i = 0; i < width; i += 10) tens += String(i).padEnd(10, ' ');
  const ones = Array.from({ length: width }, (_, i) => String(i % 10)).join('');
  const body = ls
    .map((l, i) => String(i).padStart(3) + '|' + l)
    .slice(from ?? 0, (to ?? ls.length - 1) + 1);
  return ['   |' + tens, '   |' + ones, ...body].join('\n');
}

/**
 * Joins wrapped prose lines into paragraphs.  A blank line ends a paragraph;
 * everything else is joined with a single space.  Line-end hyphens are kept,
 * because this PDF is justified without soft hyphenation - all six of its
 * line-end hyphens are genuine compound hyphens.
 */
export function paragraphs(mode, pdfPage, from, to) {
  const out = [];
  let cur = [];
  for (const line of lines(mode, pdfPage, from, to)) {
    if (line.trim() === '') {
      if (cur.length) out.push(squash(cur.join(' ')));
      cur = [];
    } else {
      cur.push(line.trim());
    }
  }
  if (cur.length) out.push(squash(cur.join(' ')));
  return out.filter(Boolean);
}

/** A single paragraph from a line range, ignoring blank lines inside it. */
export function para(mode, pdfPage, from, to = from) {
  return squash(lines(mode, pdfPage, from, to).join(' '));
}

/** Splits a row at every run of two or more spaces. */
export function gaps(line) {
  return line
    .split(/\s{2,}/)
    .map((s) => squash(s))
    .filter((s) => s !== '');
}

/**
 * Slices a row at fixed character columns.  `starts` lists the first character
 * column of each field; the last field runs to the end of the line.  Returns
 * one entry per column, empty string where the row has no value there.
 */
export function cut(line, starts) {
  return starts.map((start, i) => {
    const end = i + 1 < starts.length ? starts[i + 1] : line.length;
    return squash(line.slice(start, end));
  });
}

/** `cut` applied to a range of rows, dropping rows that come out entirely empty. */
export function cutRows(mode, pdfPage, from, to, starts) {
  return lines(mode, pdfPage, from, to)
    .map((l) => cut(l, starts))
    .filter((r) => r.some((c) => c !== ''));
}

/** `gaps` applied to a range of rows, dropping blank rows. */
export function gapRows(mode, pdfPage, from, to) {
  return lines(mode, pdfPage, from, to)
    .map((l) => gaps(l))
    .filter((r) => r.length > 0);
}

/**
 * Folds wrapped cell text back into the row above.
 *
 * In the rotated tables a long label sometimes wraps onto a second physical
 * line ("Existing" / "Entry").  Such a line has no row label in the first
 * column and contains no digits, so it can be recognised without guessing, and
 * its fragments are appended to the matching cells of the row above.
 */
export function mergeContinuations(rows) {
  const out = [];
  for (const row of rows) {
    const isContinuation =
      out.length > 0 &&
      row[0] === '' &&
      !row.some((c) => /\d/.test(c)) &&
      row.some((c) => c !== '');
    if (!isContinuation) {
      out.push([...row]);
      continue;
    }
    const prev = out[out.length - 1];
    row.forEach((c, i) => {
      if (c === '') return;
      prev[i] = prev[i] ? `${prev[i]} ${c}` : c;
    });
  }
  return out;
}

/**
 * Works out a table's column boundaries from the text itself.
 *
 * A character position is a gutter when it is blank on every row of the table.
 * Columns are the runs between gutters that are at least `minGap` wide, so the
 * single spaces inside a cell's own text are not mistaken for boundaries.
 * This keeps the boundaries derived from the PDF rather than eyeballed.
 */
export function detectColumns(mode, pdfPage, from, to, minGap = 2, dataOnly = false) {
  let rows = lines(mode, pdfPage, from, to).filter((l) => l.trim() !== '');
  // Group heading and wrapped-label lines carry no digits.  They can stretch
  // across a gutter, so when asked they are left out of the boundary search.
  if (dataOnly) rows = rows.filter((l) => /\d/.test(l));
  const width = Math.max(...rows.map((l) => l.length), 0);
  const filled = new Array(width).fill(false);
  for (const row of rows) {
    for (let i = 0; i < row.length; i++) {
      if (row[i] !== ' ') filled[i] = true;
    }
  }
  const starts = [];
  let i = 0;
  while (i < width) {
    if (!filled[i]) {
      i++;
      continue;
    }
    starts.push(i);
    // Advance to the end of this column: the next gutter of at least minGap.
    while (i < width) {
      if (!filled[i]) {
        let j = i;
        while (j < width && !filled[j]) j++;
        if (j - i >= minGap) break;
        i = j;
      } else {
        i++;
      }
    }
  }
  return starts;
}

/**
 * Rebuilds the rotated tables whose row label is printed on a line of its own,
 * vertically centred between the two measure rows it covers ("Existing" and
 * "Revised (Local)").  The label becomes one cell spanning both rows, which is
 * how the PDF draws it.
 */
export function spanRowLabels(rows) {
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const labelOnly = row[0] !== '' && row.slice(1).every((c) => c === '');
    if (!labelOnly) continue;
    const before = rows[i - 1];
    const after = rows[i + 1];
    if (!before || !after) {
      throw new Error(`row label "${row[0]}" has no pair of measure rows`);
    }
    out.push([
      { v: row[0], rowSpan: 2, header: true },
      ...before.slice(1).map((v) => ({ v })),
    ]);
    out.push(after.slice(1).map((v) => ({ v })));
  }
  return out;
}

/**
 * Folds a wrapped row label back into the row above.
 *
 * Several annexure tables print a long position title over two lines
 * ("Cabinet" / "Secretary").  The second line carries only the label, so it is
 * appended to the preceding row's first cell.
 */
export function mergeLabelUp(rows) {
  const out = [];
  for (const row of rows) {
    const labelOnly = row[0] !== '' && row.slice(1).every((c) => c === '');
    if (labelOnly && out.length) {
      const prev = out[out.length - 1];
      // "Ambassador/" above "Head" is one label the PDF broke across two
      // lines, so no space is put back where the break followed a slash or a
      // hyphen; anywhere else the break stood for a space.
      const joiner = /[/-]$/.test(prev[0]) ? '' : ' ';
      prev[0] = `${prev[0]}${joiner}${row[0]}`.replace(/\s+/g, " ").trim();
      continue;
    }
    out.push([...row]);
  }
  return out;
}

/**
 * Parses a table body that mixes data rows, wrapped row labels and full-width
 * group heading rows ("Judiciary", "Privy Council").
 *
 * A row holding only a first-column value is ambiguous on its own, so the blank
 * lines decide, exactly as they do visually on the page:
 *
 *   - directly under a data row, with no blank line between, it is the rest of
 *     a wrapped label and is folded into that row;
 *   - set off by a blank line, it is a group heading and becomes a row whose
 *     single cell spans the table.
 *
 * `split` is either a `gaps`-style tokeniser or a `cut` with fixed columns.
 */
export function tableRows(mode, pdfPage, from, to, split) {
  const raw = lines(mode, pdfPage, from, to);
  const out = [];
  let prevBlank = true;
  for (const line of raw) {
    if (line.trim() === '') {
      prevBlank = true;
      continue;
    }
    const cells = split(line);
    const labelOnly =
      cells.length > 0 && cells[0] !== '' && cells.slice(1).every((c) => c === '');
    if (labelOnly && !prevBlank && out.length && !out[out.length - 1].groupHeading) {
      const prev = out[out.length - 1];
      prev.cells[0] = `${prev.cells[0]} ${cells[0]}`;
    } else if (labelOnly) {
      out.push({ groupHeading: true, cells: [cells[0]] });
    } else {
      out.push({ groupHeading: false, cells });
    }
    prevBlank = false;
  }
  return out;
}

/** `tableRows` with the two-or-more-spaces tokeniser. */
export const gapTable = (mode, pdfPage, from, to) =>
  tableRows(mode, pdfPage, from, to, (l) => gaps(l));

/** `tableRows` with fixed character columns. */
export const cutTable = (mode, pdfPage, from, to, starts) =>
  tableRows(mode, pdfPage, from, to, (l) => cut(l, starts));

/**
 * Builds the annexure pay-scale tables, which need both pdftotext modes.
 *
 * `-layout` keeps a wrapped row label adjacent to its own data line, so it is
 * the only reliable guide to which label belongs to which row and which
 * label-only line is really a group heading.  `-table` is the only mode that
 * leaves a two-space gutter between every numeric column, so it is the only
 * one the fixed-column slicer can read.
 *
 * So the labels are taken from `-layout` and the figures from `-table`, and the
 * two are zipped in order.  If the modes disagree about how many data rows the
 * table has, that is an extraction failure and it throws rather than guessing.
 */
export function payTable(pdfPage, layoutRange, tableRange, starts) {
  const [lf, lt] = layoutRange;
  const [tf, tt] = tableRange;

  // Labels and structure, from -layout.
  const structure = [];
  let prevBlank = true;
  for (const line of lines('layout', pdfPage, lf, lt)) {
    if (line.trim() === '') {
      prevBlank = true;
      continue;
    }
    const hasDigits = /\d/.test(line);
    if (hasDigits) {
      const label = squashLabel(line);
      structure.push({ groupHeading: false, label });
    } else if (prevBlank || structure.length === 0) {
      structure.push({ groupHeading: true, label: line.trim() });
    } else {
      const prev = structure[structure.length - 1];
      prev.label = `${prev.label} ${line.trim()}`.replace(/\s+/g, ' ').trim();
    }
    prevBlank = false;
  }

  // Figures, from -table: every line of the range that carries a number.
  const data = lines('table', pdfPage, tf, tt)
    .filter((l) => /\d/.test(l))
    .map((l) => cut(l, starts));

  const expected = structure.filter((r) => !r.groupHeading).length;
  if (expected !== data.length) {
    throw new Error(
      `p.${pdfPage}: -layout found ${expected} data rows but -table found ${data.length}`
    );
  }

  let i = 0;
  return structure.map((row) =>
    row.groupHeading
      ? { groupHeading: true, cells: [row.label] }
      : { groupHeading: false, cells: [row.label, ...data[i++].slice(1)] }
  );
}

/**
 * The label part of a data line: everything before the first column gutter that
 * is followed by a figure.  Splitting on the gutter rather than on the first
 * digit keeps labels such as "EX1/ES1" and "P2/SS1" intact.
 */
function squashLabel(line) {
  const m = line.match(/\s{2,}(?=[\d-])/);
  const head = m ? line.slice(0, m.index) : line;
  return head.replace(/\s+/g, ' ').trim();
}

/**
 * Rebuilds the row labels of the rotated "Existing / Revised" tables.
 *
 * Those tables print a position label once for a pair of measure rows, and
 * pdftotext puts it on a line of its own.  Which row it belongs to depends on
 * what the preceding line holds, and that is decidable without guessing:
 *
 *   - if the preceding row already has a label, the lone label is the rest of a
 *     wrapped label ("Ambassador/" then "Head") and is joined to it;
 *   - otherwise the label is printed centred between its two rows, so it spans
 *     them both.
 *
 * Any row that carries both a label and figures stands on its own, which is how
 * the single "Bhutan" row of Annexure E2 is kept.
 */
export function labelledPairs(rows) {
  // Fold wrapped labels into the row above them.
  const folded = [];
  for (const row of rows) {
    const labelOnly = row[0] !== '' && row.slice(1).every((c) => c === '');
    const prev = folded[folded.length - 1];
    if (labelOnly && prev && prev[0] !== '') {
      // Same rule as mergeLabelUp: a break after a slash or a hyphen was
      // not a space in the original label.
      const joiner = /[/-]$/.test(prev[0]) ? "" : " ";
      prev[0] = `${prev[0]}${joiner}${row[0]}`.replace(/\s+/g, " ").trim();
      continue;
    }
    folded.push([...row]);
  }

  // A lone label that survives is a centred label spanning the rows either side.
  const isLabel = folded.map((r) => r[0] !== '' && r.slice(1).every((c) => c === ''));
  const out = [];
  for (let i = 0; i < folded.length; i++) {
    if (isLabel[i]) continue;
    const row = folded[i];
    if (isLabel[i + 1]) {
      out.push([
        { v: folded[i + 1][0], rowSpan: 2, header: true },
        ...row.slice(1).map((v) => ({ v })),
      ]);
      continue;
    }
    if (isLabel[i - 1]) {
      out.push(row.slice(1).map((v) => ({ v })));
      continue;
    }
    // A label of its own on the row, with the next row continuing under it.
    const next = folded[i + 1];
    if (row[0] !== '' && next && next[0] === '' && !isLabel[i + 1]) {
      out.push([{ v: row[0], rowSpan: 2, header: true }, ...row.slice(1).map((v) => ({ v }))]);
      out.push(next.slice(1).map((v) => ({ v })));
      i++;
      continue;
    }
    out.push(row.map((v) => ({ v })));
  }
  return out;
}
