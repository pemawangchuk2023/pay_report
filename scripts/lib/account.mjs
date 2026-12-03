// Collects, per PDF page, every string the rebuilt content shows for that page.
// Shared by the accuracy check and the page-level diagnostic so the two always
// account for content the same way.
export function accountByPage(report) {
  const byPage = new Map();
  const add = (page, text) => {
    if (!text) return;
    if (!byPage.has(page)) byPage.set(page, []);
    byPage.get(page).push(String(text));
  };

  for (const chapter of report.chapters) {
    const heading = chapter.annexure || !chapter.number
      ? chapter.title
      : `${chapter.number}. ${chapter.title}`;
    add(chapter.headingPage ?? chapter.pages[0], heading);
    for (const section of chapter.sections) {
      if (section.title) {
        add(section.page, section.number ? `${section.number} ${section.title}` : section.title);
      }
      for (const block of section.blocks) {
        if (block.kind === 'paragraph') add(block.page, block.text);
        else if (block.kind === 'list-item') add(block.page, `${block.marker} ${block.text}`);
        else if (block.kind === 'note') add(block.page, block.text);
        else if (block.kind === 'formula') {
          if (block.title) add(block.page, block.title);
          for (const row of block.rows) add(block.page, `${row.label} = ${row.value}`);
        }
      }
    }
  }

  for (const table of Object.values(report.tables)) {
    if (table.unavailable) continue;
    if (table.captionText) add(table.pages[0], table.captionText);
    // The PDF reprints a table's header on each page the table runs over.
    const headText = table.head.flatMap((r) => r.map((c) => c.v)).join(' ');
    for (const page of table.pages) add(page, headText);
    for (const row of table.rows) {
      add(row.page ?? table.pages[0], row.cells.map((c) => c.v).join(' '));
    }
    for (const note of table.notes) add(table.pages[table.pages.length - 1], note);
  }

  for (const fig of report.figures) {
    // The app prints the source note under the picture, where the PDF prints
    // it, so it is counted here rather than as a note in the running text.
    if (fig.source) add(fig.page, fig.source);
    add(fig.page, fig.caption);
  }

  return byPage;
}
