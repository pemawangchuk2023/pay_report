// Turns one registry entry into a table, reading its cells out of the
// pdftotext output.  Anything that cannot be read is reported, never guessed.
import { lines, cut, gaps, mergeContinuations, mergeLabelUp, spanRowLabels, labelledPairs } from './extract.mjs';
import { numericRow } from './rows.mjs';
import { detectColumns } from './extract.mjs';
import { squash } from './source.mjs';

const cell = (c) => (typeof c === 'string' ? { v: c } : { v: c.v ?? '', ...c });

/** Reads the data rows of one part (one page) of a table. */
function readPart(entry, part) {
  const mode = part.mode ?? entry.mode ?? 'table';
  const split = part.split ?? entry.split ?? 'numeric';
  const groups = new Set((entry.groups ?? []).map(squash));
  const raw = lines(mode, part.page, part.from, part.to);
  const cols = part.cols === 'auto'
    ? detectColumns(mode, part.page, part.from, part.to, 2, true)
    : part.cols;

  if (split === 'cut') {
    let rows = raw.map((l) => cut(l, cols)).filter((r) => r.some((c) => c !== ''));
    // A part may name more than one merge; they are applied in order.
    const merges = part.merge ? (Array.isArray(part.merge) ? part.merge : [part.merge]) : [];
    for (const merge of merges) {
      if (merge === 'continuation') rows = mergeContinuations(rows);
      else if (merge === 'label-up') rows = mergeLabelUp(rows);
      else if (merge === 'span') rows = spanRowLabels(rows).map((r) => r.map(cell));
      else if (merge === 'pairs') rows = labelledPairs(rows).map((r) => r.map(cell));
      else throw new Error(`unknown merge: ${merge}`);
    }
    return rows.map((r) => (Array.isArray(r) ? r.map(cell) : r));
  }

  if (split === 'gaps') {
    return raw
      .map((l) => gaps(l))
      .filter((r) => r.length > 0)
      .map((r) => r.map(cell));
  }

  // Default: label plus figures, which needs no column positions at all.
  const out = [];
  for (const line of raw) {
    const text = squash(line);
    if (text === '') continue;
    if (groups.has(text)) {
      out.push({ groupHeading: true, cells: [cell(text)] });
      continue;
    }
    const row = numericRow(line);
    if (!row) {
      const prev = out[out.length - 1];
      if (!prev || prev.groupHeading) {
        throw new Error(`p.${part.page}: cannot read "${text}"`);
      }
      prev.cells[0].v = squash(`${prev.cells[0].v} ${text}`);
      continue;
    }
    const width = part.width ?? entry.width;
    if (width && row.length !== width) {
      throw new Error(
        `p.${part.page}: expected ${width} cells but read ${row.length} from "${text}"`
      );
    }
    out.push({ groupHeading: false, cells: row.map(cell) });
  }
  return out;
}

/**
 * Builds a table.  Returns `{ table }` on success, or `{ error }` so the caller
 * can record it for manual checking and carry on.
 */
export function buildTable(entry) {
  try {
    if (entry.literal) {
      return {
        table: finish(entry, entry.rows.map((r) => r.map(cell)), [entry.page]),
      };
    }
    const body = [];
    const pages = [];
    for (const part of entry.parts ?? []) {
      for (const row of readPart(entry, part)) {
        if (Array.isArray(row)) body.push({ groupHeading: false, cells: row, page: part.page });
        else body.push({ ...row, page: part.page });
      }
      if (!pages.includes(part.page)) pages.push(part.page);
    }
    if (body.length === 0) throw new Error('no data rows found');
    return { table: finish(entry, body, pages) };
  } catch (e) {
    return { error: e.message };
  }
}

function finish(entry, body, pages) {
  const rows = body.map((r) => (Array.isArray(r) ? { groupHeading: false, cells: r, page: pages[0] } : r));
  const width = Math.max(
    ...rows.filter((r) => !r.groupHeading).map((r) => r.cells.length),
    ...(entry.head ?? []).map((h) =>
      h.reduce((n, c) => n + (typeof c === 'string' ? 1 : c.colSpan ?? 1), 0)
    ),
    0
  );
  return {
    id: entry.id,
    label: entry.label ?? null,
    caption: entry.caption ?? null,
    captionFromPdf: entry.captionFromPdf !== false,
    page: entry.page,
    pages,
    head: (entry.head ?? []).map((r) => r.map(cell)),
    rows,
    width,
    notes: entry.notes ?? [],
    // True when the table's own head row already shows its name, so the page
    // need not print it again above the table.
    nameInHead: entry.nameInHead === true,
    appNote: entry.appNote ?? null,
    reviewNote: entry.reviewNote ?? null,
  };
}
