// Builds public/search-index.json from content/report.json.
//
// The index is a static file so the reading pages stay small: the search dialog
// loads it once, on first open. Everything is local; nothing is sent anywhere.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const report = JSON.parse(fs.readFileSync(path.join(root, 'content', 'report.json'), 'utf8'));
const { meta, chapters, tables, figures } = report;

const printed = (page) => page - meta.pageOffset;

function citation(pages) {
  const list = Array.isArray(pages) ? pages : [pages];
  const a = list[0];
  const b = list[list.length - 1];
  const pdf = list.length > 1 ? `${a}\u2013${b}` : `${a}`;
  const rep = list.length > 1 ? `${printed(a)}\u2013${printed(b)}` : `${printed(a)}`;
  return `PDF p. ${pdf} (report p. ${rep})`;
}

function chapterShort(chapter) {
  if (chapter.annexure) {
    return chapter.title.replace(/^Annexure ([A-F])[:.]\s*/, 'Annexure $1 \u2014 ');
  }
  return chapter.number ? `${chapter.number}. ${chapter.title}` : chapter.title;
}

const entries = [];
const push = (entry) => entries.push(entry);

for (const chapter of chapters) {
  const chapterName = chapterShort(chapter);
  for (const section of chapter.sections) {
    const sectionName = section.title
      ? section.number
        ? `${section.number} ${section.title}`
        : section.title
      : chapterName;
    const anchor = `/r/${chapter.slug}/#${section.id}`;
    if (section.title) {
      push({ h: anchor, c: chapterName, s: sectionName, k: 'section', t: sectionName, p: citation(section.page) });
    }
    for (const block of section.blocks) {
      if (block.kind === 'paragraph' || block.kind === 'note') {
        push({ h: anchor, c: chapterName, s: sectionName, k: 'text', t: block.text, p: citation(block.page) });
      } else if (block.kind === 'list-item') {
        push({ h: anchor, c: chapterName, s: sectionName, k: 'text', t: `${block.marker} ${block.text}`, p: citation(block.page) });
      } else if (block.kind === 'formula') {
        for (const row of block.rows) {
          push({ h: anchor, c: chapterName, s: sectionName, k: 'text', t: `${row.label} = ${row.value}`, p: citation(block.page) });
        }
      } else if (block.kind === 'table') {
        const table = tables[block.id];
        if (!table) continue;
        const name = table.caption
          ? table.label && !table.caption.startsWith(table.label)
            ? `${table.label}: ${table.caption}`
            : table.caption
          : (table.label ?? table.id);
        const cells = table.rows
          .flatMap((r) => r.cells.map((c) => c.v))
          .filter(Boolean)
          .join(' ');
        const heads = table.head.flatMap((r) => r.map((c) => c.v)).filter(Boolean).join(' ');
        push({
          h: `/r/${chapter.slug}/#${table.id}`,
          c: chapterName,
          s: sectionName,
          k: 'table',
          t: `${name} ${heads} ${cells}`.trim(),
          n: name || table.id,
          p: citation(table.pages),
        });
      } else if (block.kind === 'figure') {
        const figure = figures.find((f) => f.id === block.id);
        if (!figure) continue;
        push({
          h: `/r/${chapter.slug}/#${figure.id}`,
          c: chapterName,
          s: sectionName,
          k: 'figure',
          t: figure.caption,
          p: citation(figure.page),
        });
      }
    }
  }
}

const out = path.join(root, 'public', 'search-index.json');
fs.writeFileSync(out, JSON.stringify({ entries }));
const kb = (fs.statSync(out).size / 1024).toFixed(0);
console.log(`search index: ${entries.length} entries, ${kb} kB -> public/search-index.json`);
