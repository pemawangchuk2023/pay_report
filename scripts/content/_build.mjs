// Block builders used by the per-chapter content specs.
//
// Every builder pulls its text out of the pdftotext output rather than taking a
// literal, so prose and table data cannot drift from the PDF.  The only literals
// a spec supplies are structural: ids, heading levels, column headers and
// column/row boundaries.  `scripts/verify.mjs` re-checks every one of those
// against the source text independently.
import { para, paragraphs, gapRows, cutRows, lines } from '../lib/extract.mjs';
import { squash } from '../lib/source.mjs';

/** One paragraph, from a line range on one page. */
export const p = (page, from, to) => ({
  kind: 'paragraph',
  page,
  text: para('layout', page, from, to),
});

/** Every blank-line-separated paragraph in a line range. */
export const ps = (page, from, to) =>
  paragraphs('layout', page, from, to).map((text) => ({
    kind: 'paragraph',
    page,
    text,
  }));

/**
 * A paragraph that is split across a page break in the PDF.  The two halves are
 * joined with a single space, exactly as they read on the page.
 */
export const pJoin = (a, b) => ({
  kind: 'paragraph',
  page: a.page,
  pageEnd: b.page,
  text: squash(`${a.text} ${b.text}`),
});

/** A sub-heading inside a section. */
export const h = (level, page, from, to) => ({
  kind: 'heading',
  level,
  page,
  text: para('layout', page, from, to),
});

/** A run-in bold lead-in followed by its paragraph, e.g. "Adequacy at the lowest level: ..." */
export const lead = (page, from, to, leadText) => {
  const text = para('layout', page, from, to);
  if (!text.startsWith(leadText)) {
    throw new Error(`lead-in "${leadText}" not at the start of p.${page}:${from}`);
  }
  return { kind: 'paragraph', page, lead: leadText, text };
};

/**
 * A list.  `items` is an array of [from, to] line ranges on `page`; each item's
 * marker ("1." or the bullet) is stripped into `marker` so the browser can
 * render a real <ol>/<ul> while the copied text still matches the PDF.
 */
export const list = (page, ordered, items) => ({
  kind: 'list',
  page,
  ordered,
  items: items.map(([from, to]) => {
    const raw = para('layout', page, from, to ?? from);
    const m = raw.match(/^(\d+\.|•|\*)\s+(.*)$/s);
    if (!m) throw new Error(`no list marker on p.${page}:${from} -> ${raw}`);
    return { marker: m[1], text: m[2] };
  }),
});

/** A source note or footnote printed under a section, figure or table. */
export const note = (page, from, to) => ({
  kind: 'note',
  page,
  text: para('layout', page, from, to ?? from),
});

/**
 * A formula or definition box, kept as separate lines because the PDF lays it
 * out as one.  Each entry is a [label, value] pair read off the page.
 */
export const formula = (page, rows) => ({ kind: 'formula', page, rows });

/**
 * A figure whose content is a raster image in the PDF and therefore cannot be
 * text-extracted.  `transcript` is read off the printed page by hand and is
 * always flagged for manual review; nothing in it is derived or calculated.
 */
export const figure = ({ id, label, caption, page, alt, transcript, source }) => ({
  kind: 'figure',
  page,
  figure: {
    id,
    label,
    caption,
    alt,
    transcript: transcript ?? null,
    source: source ?? null,
    unverified: true,
  },
});

const normaliseCell = (c) =>
  typeof c === 'string' ? { v: c } : { v: c.v ?? '', ...c };

/**
 * A table.
 *
 * `head` is the declared header structure (arrays of cells, optionally with
 * `colSpan`/`rowSpan`).  `rows` is extracted from the source text by `gapRows`
 * or `cutRows`, so the data cells are never retyped.
 */
export const table = ({
  id,
  label,
  caption,
  page,
  pages,
  head,
  rows,
  notes,
  numeric,
  rowHeader = true,
  filterable = false,
}) => {
  const body = rows.map((r) => r.map(normaliseCell));
  const width = Math.max(...body.map((r) => r.length), 0);
  return {
    kind: 'table',
    page,
    table: {
      id,
      label: label ?? null,
      caption,
      page,
      pages: pages ?? [page],
      head: (head ?? []).map((r) => r.map(normaliseCell)),
      body,
      width,
      notes: notes ?? [],
      numeric: numeric ?? null,
      rowHeader,
      filterable,
    },
  };
};

export { gapRows, cutRows, lines, para, paragraphs, squash };
