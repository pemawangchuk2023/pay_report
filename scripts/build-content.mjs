// Builds content/report.json from the pdftotext output.
//
// Prose is lifted line by line out of the -layout text and re-joined into
// paragraphs; tables come from the registries; nothing is retyped.  Anything
// the build cannot account for is written to content/flagged.json for a human
// to check, which is why the build never invents a value to fill a gap.
import fs from 'node:fs';
import path from 'node:path';
import { readPages, squash } from './lib/source.mjs';
import { buildTable } from './lib/build-table.mjs';
import { TABLES } from './tables.mjs';
import { ANNEXURES } from './annexures.mjs';
import { ANNEXURE_E, ANNEXURE_F } from './annexures-ef.mjs';
import { OUTLINE, TABLE_PLACEMENT } from './outline.mjs';
import { FIGURES } from './figures.mjs';

// The figure pictures lifted out of the PDF by scripts/extract-images.mjs.
const FIGURE_IMAGES = JSON.parse(fs.readFileSync('content/figure-images.json', 'utf8'));
const figuresWithImages = FIGURES.map((figure) => {
  const image = FIGURE_IMAGES.find((i) => i.id === figure.id) ?? null;
  if (!image) throw new Error(`${figure.id}: no image extracted from the PDF`);
  return { ...figure, image };
});
import { FORMULAS } from './formulas.mjs';
import { buildFormula } from './lib/build-formula.mjs';

// Where the report sets text in a bold font, read out of the PDF itself by
// scripts/extract-bold.mjs rather than guessed at from the shape of a line.
const BOLD = JSON.parse(fs.readFileSync('content/bold.json', 'utf8'));

const PAGE_OFFSET = 3; // printed page = PDF page - 3
const pages = readPages('layout');
const flagged = [];
const flag = (where, what, detail) => flagged.push({ where, what, detail });

const ENTRIES = [...TABLES, ...ANNEXURES, ...ANNEXURE_E, ...ANNEXURE_F];

/** Lines of the -layout text that a table covers, and so are not prose. */
const skip = new Set();
for (const entry of ENTRIES) {
  for (const [page, from, to] of entry.layoutSkip ?? []) {
    for (let i = from; i <= to; i++) skip.add(`${page}:${i}`);
  }
}

// ---- tables ---------------------------------------------------------------
const tables = {};
for (const entry of ENTRIES) {
  const { table, error } = buildTable(entry);
  if (error) {
    flag(`PDF p.${entry.page}`, `table ${entry.label ?? entry.id} could not be extracted`, error);
    tables[entry.id] = {
      id: entry.id, label: entry.label ?? null, caption: entry.caption ?? null,
      page: entry.page, pages: [entry.page], head: [], rows: [], width: 0,
      notes: [], unavailable: error,
    };
    continue;
  }
  tables[entry.id] = table;
}

// ---- prose ----------------------------------------------------------------
const LIST_MARKER = /^(\d+\.|[a-z]\.|i{1,3}\.|iv\.|v\.|vi\.|•)\s+(.*)$/;
const TABLE_CAPTION = /^Table \d+[:.]/;
const FIGURE_CAPTION = /^Figure \d+:/;
const NOTE_LINE = /^(Source:|\*)/;

/** A line that belongs to a table or a formula box, not to the prose. */
function isGridLine(line) {
  return /\S\s{2,}\S/.test(line.replace(/^\s+/, ''));
}

const sentenceEnd = (t) => /[.;:?!”’)]$/.test(t);

/**
 * Whether a line can begin a paragraph.  The body text of this PDF is
 * justified, so every paragraph's first line runs the full measure; a short
 * line standing on its own is a cell left over from a table.
 */
function isProseStart(text) {
  const tokens = text.split(' ').filter(Boolean);
  if (tokens.length < 4) return false;
  return tokens.some((t) => /[A-Za-z]{3}/.test(t));
}

function buildChapter(chapter) {
  const declared = chapter.sections.map((s) => ({
    ...s,
    heading: s.number ? `${s.number} ${s.title}` : s.title,
    headingDotted: s.number ? `${s.number}. ${s.title}` : s.title,
    blocks: [],
    page: null,
  }));
  const intro = { number: null, title: null, heading: null, blocks: [], page: chapter.pages[0], intro: true };
  const sections = [intro, ...declared];
  let current = intro;
  let headingPage = chapter.pages[0];
  let pending = null; // open paragraph, possibly continuing over a page break

  const closeParagraph = () => {
    if (pending && pending.text) current.blocks.push(pending);
    pending = null;
  };

  for (let pg = chapter.pages[0]; pg <= chapter.pages[1]; pg++) {
    const { lines } = pages[pg - 1];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const text = squash(line);
      if (text === '') {
        closeParagraph();
        continue;
      }

      // The chapter's own heading.
      const chapterHeading = chapter.number && !chapter.annexure
        ? `${chapter.number}. ${chapter.title}`
        : chapter.title;
      if (text === chapterHeading || text === squash(chapterHeading)) {
        closeParagraph();
        headingPage = pg;
        continue;
      }

      // A declared section heading, possibly wrapped over the next line.
      const match = findHeading(declared, lines, i);
      if (match) {
        closeParagraph();
        current = match.section;
        current.page = pg;
        i += match.extra;
        continue;
      }

      // A table caption: emit the table here and skip its grid.
      if (TABLE_CAPTION.test(text)) {
        closeParagraph();
        const id = tableIdForCaption(text);
        if (id) {
          const ids = [id, ...ENTRIES.filter((e) => e.follows === id).map((e) => e.id)];
          for (const each of ids) current.blocks.push({ kind: 'table', id: each, page: pg });
          if (tables[id]) {
            // captionText is the caption line exactly as the PDF prints it.
            // On a few tables pdftotext puts the caption and the first column
            // header on one line; those entries carry the caption on its own
            // in the registry, quoted from the report's own list of tables, and
            // that is what the page shows. Nothing is shortened by guesswork.
            tables[id].captionText = text;
            if (!tables[id].caption) tables[id].caption = text;
          }
        } else {
          flag(`PDF p.${pg}`, 'table caption with no registry entry', text);
        }
        continue;
      }

      if (FIGURE_CAPTION.test(text)) {
        closeParagraph();
        const joined = joinCaption(lines, i);
        const fig = FIGURES.find((f) => joined.text.startsWith(f.captionStart));
        if (fig) {
          // The PDF prints the source note and then the caption under the
          // picture. The figure block renders both, so the note line that was
          // read a moment ago is taken out of the running text rather than
          // shown twice.
          const last = current.blocks[current.blocks.length - 1];
          if (fig.source && last && last.kind === 'note' && last.text === fig.source) {
            current.blocks.pop();
          }
          current.blocks.push({ kind: 'figure', id: fig.id, page: pg });
          i += joined.extra;
        } else {
          flag(`PDF p.${pg}`, 'figure caption with no entry', joined.text);
        }
        continue;
      }

      if (chapter.annexure || isGridLine(line) || skip.has(`${pg}:${i}`)) {
        closeParagraph();
        continue; // table or formula content, handled separately
      }

      if (NOTE_LINE.test(text) && !isGridLine(line)) {
        closeParagraph();
        pending = { kind: 'note', text, page: pg };
        continue;
      }

      if (pending && pending.kind === 'note' && !isProseStart(text)) {
        pending.text = squash(`${pending.text} ${text}`);
        continue;
      }

      if (!pending && !isProseStart(text)) {
        continue; // a fragment of a table, not the start of a paragraph
      }

      const li = text.match(LIST_MARKER);
      if (li && /^\s{2,}/.test(line) === false && !pending) {
        current.blocks.push({ kind: 'list-item', marker: li[1], text: li[2], page: pg });
        pending = { kind: 'list-item-cont', ref: current.blocks.length - 1, text: '', page: pg };
        continue;
      }
      if (li && !pending) {
        current.blocks.push({ kind: 'list-item', marker: li[1], text: li[2], page: pg });
        pending = { kind: 'list-item-cont', ref: current.blocks.length - 1, text: '', page: pg };
        continue;
      }

      if (pending && pending.kind === 'list-item-cont') {
        const item = current.blocks[pending.ref];
        item.text = squash(`${item.text} ${text}`);
        continue;
      }

      if (pending && pending.kind === 'note') {
        pending.text = squash(`${pending.text} ${text}`);
        continue;
      }

      if (pending) {
        pending.text = squash(`${pending.text} ${text}`);
      } else {
        pending = { kind: 'paragraph', text, page: pg, pageEnd: pg };
      }
      if (pending && pending.kind === 'paragraph') pending.pageEnd = pg;
    }

    // At a page break an open paragraph continues only if it has not ended.
    if (pending && pending.kind === 'paragraph' && sentenceEnd(pending.text)) closeParagraph();
    if (pending && pending.kind === 'list-item-cont') pending = null;
  }
  closeParagraph();

  // The definition boxes, which take the place of a table in their section.
  for (const spec of FORMULAS) {
    if (spec.page < chapter.pages[0] || spec.page > chapter.pages[1]) continue;
    const target = spec.section
      ? sections.find((s) => s.number === spec.section)
      : intro;
    if (!target) continue;
    try {
      target.blocks.push(buildFormula(spec));
    } catch (e) {
      flag(`PDF p.${spec.page}`, 'definition box could not be read', e.message);
    }
  }

  // Any table placed in this chapter that no caption line introduced (the
  // annexure tables, whose heading is the section heading itself).
  for (const [id, where] of Object.entries(TABLE_PLACEMENT)) {
    const section = sections.find((s) => (s.number ?? null) === where);
    if (!section) continue;
    if (!sections.some((s) => s.blocks.some((b) => b.kind === 'table' && b.id === id))) {
      section.blocks.push({ kind: 'table', id, page: tables[id]?.page ?? section.page });
    }
  }

  return {
    headingPage,
    slug: chapter.slug,
    number: chapter.number,
    title: chapter.title,
    pages: chapter.pages,
    annexure: !!chapter.annexure,
    sections: sections
      .filter((s) => s.blocks.length > 0)
      .map((s, idx) => ({
        id: s.number ? slugOf(s.number) : `${chapter.slug}-intro-${idx}`,
        number: s.number ?? null,
        title: s.title ?? null,
        level: s.number ? s.number.split('.').length : 1,
        page: s.page ?? chapter.pages[0],
        blocks: s.blocks,
      })),
  };
}

const slugOf = (number) => `s-${String(number).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

/** Matches a declared section heading at `i`, joining up to two wrapped lines. */
function findHeading(declared, lines, i) {
  for (let extra = 0; extra <= 2; extra++) {
    const joined = squash(lines.slice(i, i + extra + 1).join(' '));
    const section = declared.find(
      (s) =>
        joined === s.heading ||
        joined === s.headingDotted ||
        joined.startsWith(`${s.headingDotted} `) ||
        joined.startsWith(`${s.heading} `)
    );
    if (section) return { section, extra };
  }
  return null;
}

function joinCaption(lines, i) {
  for (let extra = 0; extra <= 2; extra++) {
    const next = lines[i + extra + 1];
    if (next === undefined || squash(next) === '') {
      return { text: squash(lines.slice(i, i + extra + 1).join(' ')), extra };
    }
  }
  return { text: squash(lines[i]), extra: 0 };
}

function tableIdForCaption(text) {
  const m = text.match(/^Table (\d+)/);
  if (!m) return null;
  return `table-${m[1]}`;
}

// ---- assemble -------------------------------------------------------------
const chapters = OUTLINE.map(buildChapter);

// The report opens many of its paragraphs and list items with a bold run-in
// heading ("Night Duty Allowance: ..."). The bold text is taken from the PDF's
// own font information, so the page emphasises exactly the words the report
// emphasises: the longest bold run on that page which the block begins with.
{
  let marked = 0;
  for (const chapter of chapters) {
    for (const section of chapter.sections) {
      for (const block of section.blocks) {
        if (block.kind !== 'paragraph' && block.kind !== 'list-item') continue;
        const page = BOLD[block.page];
        if (!page) continue;
        let lead = null;
        for (const run of [...page.spans, ...page.runs]) {
          if (!block.text.startsWith(run)) continue;
          if (lead === null || run.length > lead.length) lead = run;
        }
        if (lead) {
          block.lead = lead;
          marked += 1;
        }
      }
    }
  }
  console.log(`bold run-in headings marked ${marked}`);
}

// A table that no section introduced goes under its own chapter heading, so
// that no table can be left out of the site. The chapter is the one whose page
// range contains the table and is the narrowest: annexure page ranges overlap
// where one annexure ends on the page the next one begins.
{
  const placed = new Set();
  for (const chapter of chapters) {
    for (const section of chapter.sections) {
      for (const block of section.blocks) {
        if (block.kind === 'table') placed.add(block.id);
      }
    }
  }
  for (const [id, table] of Object.entries(tables)) {
    if (placed.has(id)) continue;
    const home = chapters
      .filter((c) => table.page >= c.pages[0] && table.page <= c.pages[1])
      .sort((a, b) => a.pages[1] - a.pages[0] - (b.pages[1] - b.pages[0]) || b.pages[0] - a.pages[0])[0];
    if (!home) {
      flag(`PDF p.${table.page}`, 'table belongs to no chapter', id);
      continue;
    }
    home.sections.unshift({
      id: `${home.slug}-${id}`,
      number: null,
      title: null,
      level: 1,
      page: table.page,
      blocks: [{ kind: 'table', id, page: table.page }],
    });
  }
}

for (const chapter of OUTLINE) {
  for (const s of chapter.sections) {
    const built = chapters.find((c) => c.slug === chapter.slug);
    if (!built.sections.some((b) => b.number === (s.number ?? null) && b.title === s.title)) {
      flag(`chapter ${chapter.title}`, 'declared section not found in the body text', s.number ? `${s.number} ${s.title}` : s.title);
    }
  }
}

const tableNoteTexts = new Set(
  Object.values(tables).flatMap((t) => t.notes.map((n) => squash(n)))
);
for (const chapter of chapters) {
  for (const section of chapter.sections) {
    section.blocks = section.blocks.filter(
      (b) => !(b.kind === 'note' && tableNoteTexts.has(squash(b.text)))
    );
  }
}

// A cell of a table can also survive as a paragraph: pdftotext emits the grid
// in its -table output and the same label again, on its own line, in -layout
// output.  Such leftovers are long enough to pass isProseStart, so they are
// dropped here instead -- a paragraph beside a table whose text is nothing but
// that table's own cell text, one cell or several run together.
const cellTexts = (id) => {
  const t = tables[id];
  if (!t) return [];
  const out = [];
  for (const row of t.head ?? []) for (const c of row) out.push(squash(c.v));
  for (const row of t.rows ?? []) for (const c of row.cells ?? []) out.push(squash(c.v));
  return out.filter(Boolean);
};
/**
 * Whether text is one or more of these cells run together and nothing else,
 * or the tail of a single cell that pdftotext wrapped over two lines.
 */
const isOnlyCells = (text, cells) => {
  let rest = squash(text);
  if (!rest) return false;
  if (cells.some((c) => c.length > rest.length && c.includes(rest))) return true;
  for (;;) {
    const cell = cells
      .filter((c) => rest === c || rest.startsWith(`${c} `))
      .sort((a, b) => b.length - a.length)[0];
    if (!cell) return false;
    rest = rest.slice(cell.length).trim();
    if (!rest) return true;
  }
};
for (const chapter of chapters) {
  for (const section of chapter.sections) {
    const cells = section.blocks
      .filter((b) => b.kind === 'table')
      .flatMap((b) => cellTexts(b.id));
    if (!cells.length) continue;
    section.blocks = section.blocks.filter((b) => {
      if (b.kind !== 'paragraph' || !isOnlyCells(b.text, cells)) return true;
      flag(`PDF p.${b.page}`, 'table cell left in the prose, dropped', b.text);
      return false;
    });
  }
}

const report = {
  meta: {
    title: 'REPORT OF THE SEVENTH PAY COMMISSION',
    authority: 'Royal Government of Bhutan',
    submitted: '29 November 2026',
    // Percent-encoded, because the file name contains spaces.
    pdfFile: '/report/REPORT%20OF%20THE%20SEVENTH%20PAY%20COMMISSION.pdf',
    pdfPages: pages.length,
    pageOffset: PAGE_OFFSET,
    builtFrom: 'pdftotext (Xpdf 4.06) -layout and -table output, extracted locally',
  },
  chapters,
  tables,
  figures: figuresWithImages,
};

fs.mkdirSync(path.join('content'), { recursive: true });
fs.writeFileSync('content/report.json', JSON.stringify(report, null, 1));
fs.writeFileSync('content/flagged.json', JSON.stringify(flagged, null, 1));

const blocks = chapters.reduce((n, c) => n + c.sections.reduce((m, s) => m + s.blocks.length, 0), 0);
console.log(`chapters ${chapters.length}  sections ${chapters.reduce((n, c) => n + c.sections.length, 0)}  blocks ${blocks}  tables ${Object.keys(tables).length}`);
if (flagged.length) {
  console.log(`\nflagged (${flagged.length}):`);
  for (const f of flagged) console.log(`  ${f.where}: ${f.what} - ${f.detail}`);
}
