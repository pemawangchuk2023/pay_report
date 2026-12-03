# Report of the Seventh Pay Commission — reading site

The full text, tables, figures and annexures of the **Report of the Seventh Pay Commission**
(Royal Government of Bhutan, submitted 29 November 2026) as web pages, so any section can be
found and read without opening the PDF.

The original PDF remains the authoritative document and is served from the site at
`/report/REPORT OF THE SEVENTH PAY COMMISSION.pdf`.

## Running it

```bash
npm install
npm run dev      # development server on http://localhost:3000
npm run build    # static site, written to out/
npm start        # serves out/ on http://localhost:3000 (PORT=4000 to change)
```

`npm run build` produces a plain folder of HTML, CSS, JS and images (`output: "export"`). It
needs no Node process at request time and can be served by any web server.

## Rebuilding the content

The pages render from `content/report.json`, which is built once from the PDF and committed.
The browser never parses the PDF.

```bash
npm run check    # extract figures, rebuild the content, rebuild the search index, verify
npm run content  # extract and rebuild without the verification pass
npm run verify   # verify the committed content against the PDF text
npm run figures  # re-extract the figure pictures from the PDF
npm run lint
npm run typecheck
```

`npm run check` exits non-zero if any figure, passage or table cell on the site cannot be found
in the PDF.

## How the content was produced

`content/source/{layout,table,simple}.txt` are three readings of the PDF made locally with
`pdftotext` (Xpdf 4.06) and committed, so the build is reproducible without that tool.

- Prose comes from the reading that preserves the printed line layout.
- Table data comes from the reading that preserves column structure.
- The two are compared page by page. On every page of the PDF both readings produce the same
  set of figures.
- Each table's *structure* is declared by hand in `scripts/tables.mjs`, `scripts/annexures.mjs`
  and `scripts/annexures-ef.mjs`: its identifier, its column headers, and which lines of which
  page it occupies. Every *value* is extracted from the PDF text. Nothing is retyped.
- The two figures are pictures rather than text. `scripts/extract-images.mjs` reads the PDF's
  own image objects out of the file with Node alone and writes them to `public/figures/`, so the
  site shows the report's own artwork rather than a redrawing of it.
- **Bold comes from the PDF, not from judgement.** `pdftotext` drops font information, so
  `scripts/extract-bold.mjs` walks the PDF's content streams itself, decodes every run of text
  through its font's ToUnicode character map, and writes the runs the report sets in a bold font
  to `content/bold.json`. The build marks a run-in heading bold only when that exact text is one
  of those runs and opens the paragraph or list item it belongs to.

### What the verification does

`npm run verify` writes `content/VERIFICATION.md` and `content/verification.json`, and the site
shows the result on its **Accuracy and sources** page. It checks that:

- every number on a page of the site appears, the same number of times, on that page of the PDF,
  and the other way round;
- every paragraph, list item and note is found verbatim in its own page of the PDF;
- every table cell, header and caption is found in one of the pages its table spans;
- every bold run-in heading the site shows is a run the PDF itself draws in a bold font;
- the two independent readings of the PDF agree on every figure of every page;
- 121 arithmetic identities the report states about itself still hold — for example that revised
  minimum basic pay is the existing figure times 1.175 rounded to the nearest Nu. 5.

Anything the build cannot account for is written to `content/flagged.json` rather than guessed,
and shown in the review list on the Accuracy page.

### Known, deliberate differences from the PDF

- The cover page and Contents pages are not rebuilt; the site's navigation replaces them and is
  generated from the same content file.
- The Dzongkha cover title is omitted, at the project owner's instruction.
- The running footer is not repeated. Its page number was used to confirm that the page numbers
  printed in the report run three behind the pages of the PDF file.
- Table 17's five components sum to 7,660.5 where the report prints 7,660.6 as the total. That
  difference is in the report as published and is reproduced as printed.
- The words drawn inside the two figures are part of the pictures and are not in the PDF's text
  layer, so they cannot be checked the way the rest of the site is. Nothing is read off them.

## Privacy

Everything is processed locally and everything the site needs is served from the site.

- No analytics, no tracking, no cookies, no third-party requests at runtime.
- The only thing stored in the browser is whether you chose light or dark mode and whether the
  sidebar is open.
- The PDF and its contents were never sent anywhere.

## Reading features

- Sidebar contents that can be collapsed, with the section you are reading marked.
- Breadcrumbs, previous/next chapter, back to top.
- `Ctrl`/`Cmd` + `K`, or `/`, searches the whole report — headings, prose, table values — and
  jumps to the match. The index is a static file loaded on first use.
- Every table is a real HTML table with sticky headers, horizontal scroll and a **Copy table**
  button; every section has a **Copy section** button. Copied text is the text extracted from the
  PDF, character for character.
- Light and dark mode, justified body text as in the report, tabular figures so amount columns
  line up, and a print stylesheet that prints any chapter as a plain document.

## Layout

```
app/                 pages: contents, /r/<chapter>, /tables, /accuracy
components/report/   the reading interface
components/ui/       shadcn components, as installed
lib/report.ts        types and helpers over content/report.json
content/             report.json, the search source text, the verification report
scripts/             extraction, figure extraction, verification, the preview server
public/report/       the original PDF
public/figures/      the figure pictures extracted from the PDF
```
