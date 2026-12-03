import data from "@/content/report.json";
import flaggedData from "@/content/flagged.json";

export type Cell = {
  v: string;
  colSpan?: number;
  rowSpan?: number;
  header?: boolean;
};

export type TableRow = {
  groupHeading: boolean;
  cells: Cell[];
  page?: number;
};

export type ReportTable = {
  id: string;
  label: string | null;
  caption: string | null;
  captionFromPdf: boolean;
  captionText?: string;
  page: number;
  pages: number[];
  head: Cell[][];
  rows: TableRow[];
  width: number;
  notes: string[];
  /** The table's own head row already shows its name. */
  nameInHead?: boolean;
  appNote?: string | null;
  reviewNote?: string | null;
  unavailable?: string;
};

export type FigureImage = {
  id: string;
  /** Served path of the picture lifted out of the PDF. */
  src: string;
  width: number;
  height: number;
  /** The image object in the PDF it came from. */
  pdfObject: number;
};

export type Figure = {
  id: string;
  label: string;
  caption: string;
  page: number;
  /** The words drawn inside the picture are not in the PDF's text layer. */
  unverified: boolean;
  alt: string;
  source: string | null;
  relatedText: string;
  image: FigureImage;
};

/** The opening words the report sets in bold, if it does. Always a prefix of `text`. */
type Lead = { lead?: string };

export type Block =
  | ({ kind: "paragraph"; text: string; page: number; pageEnd?: number } & Lead)
  | ({ kind: "list-item"; marker: string; text: string; page: number } & Lead)
  | { kind: "note"; text: string; page: number }
  | { kind: "table"; id: string; page: number }
  | { kind: "figure"; id: string; page: number }
  | {
      kind: "formula";
      id: string;
      page: number;
      title: string | null;
      rows: { label: string; value: string }[];
    };

export type Section = {
  id: string;
  number: string | null;
  title: string | null;
  level: number;
  page: number;
  blocks: Block[];
};

export type Chapter = {
  slug: string;
  number: string | null;
  title: string;
  pages: [number, number];
  annexure: boolean;
  headingPage: number;
  sections: Section[];
};

export type Meta = {
  title: string;
  authority: string;
  submitted: string;
  pdfFile: string;
  pdfPages: number;
  pageOffset: number;
  builtFrom: string;
};

type ReportData = {
  meta: Meta;
  chapters: Chapter[];
  tables: Record<string, ReportTable>;
  figures: Figure[];
};

export const report = data as unknown as ReportData;
export const meta = report.meta;
export const chapters = report.chapters;
export const tables = report.tables;
export const figures = report.figures;

export type Flagged = { where: string; what: string; detail: string };
export const flagged = flaggedData as Flagged[];

/** The page number the report itself prints, for a page of the PDF file. */
export function printedPage(pdfPage: number): number {
  return pdfPage - meta.pageOffset;
}

/**
 * How a source is cited in the UI. Both numbers are given because the PDF
 * file's pages run three ahead of the page numbers printed in the report.
 */
export function citation(pages: number[] | number): string {
  const list = Array.isArray(pages) ? pages : [pages];
  const pdf = list.length > 1 ? `${list[0]}\u2013${list[list.length - 1]}` : `${list[0]}`;
  const printed =
    list.length > 1
      ? `${printedPage(list[0])}\u2013${printedPage(list[list.length - 1])}`
      : `${printedPage(list[0])}`;
  return `PDF p. ${pdf} (report p. ${printed})`;
}

/** Link to a page of the original PDF, opened at that page. */
export function pdfLink(page: number): string {
  return `${meta.pdfFile}#page=${page}`;
}

export function chapterBySlug(slug: string): Chapter | undefined {
  return chapters.find((c) => c.slug === slug);
}

export function chapterLabel(chapter: Chapter): string {
  if (chapter.annexure) return chapter.title;
  return chapter.number ? `${chapter.number}. ${chapter.title}` : chapter.title;
}

/** Short label for breadcrumbs and the sidebar. */
export function chapterShort(chapter: Chapter): string {
  if (chapter.annexure) {
    return chapter.title.replace(/^Annexure ([A-F])[:.]\s*/, "Annexure $1 \u2014 ");
  }
  return chapter.number ? `${chapter.number}. ${chapter.title}` : chapter.title;
}

export function sectionLabel(section: Section): string {
  if (!section.title) return "";
  return section.number ? `${section.number} ${section.title}` : section.title;
}

export function neighbours(slug: string) {
  const i = chapters.findIndex((c) => c.slug === slug);
  return {
    previous: i > 0 ? chapters[i - 1] : null,
    next: i >= 0 && i < chapters.length - 1 ? chapters[i + 1] : null,
  };
}

/** Every table in reading order, for the list of tables. */
export function tableList(): { table: ReportTable; chapter: Chapter }[] {
  const out: { table: ReportTable; chapter: Chapter }[] = [];
  for (const chapter of chapters) {
    for (const section of chapter.sections) {
      for (const block of section.blocks) {
        if (block.kind !== "table") continue;
        const table = tables[block.id];
        if (table) out.push({ table, chapter });
      }
    }
  }
  return out;
}

export type SearchEntry = {
  href: string;
  chapter: string;
  section: string;
  kind: "section" | "text" | "table" | "figure";
  text: string;
  cite: string;
};

/** Plain text of a section, for the "Copy section" button. */
export function sectionText(section: Section): string {
  const parts: string[] = [];
  if (section.title) parts.push(sectionLabel(section));
  for (const block of section.blocks) {
    if (block.kind === "paragraph" || block.kind === "note") parts.push(block.text);
    else if (block.kind === "list-item") parts.push(`${block.marker} ${block.text}`);
    else if (block.kind === "formula") {
      if (block.title) parts.push(block.title);
      for (const row of block.rows) parts.push(`${row.label} = ${row.value}`);
    } else if (block.kind === "table") {
      const table = tables[block.id];
      if (table) parts.push(tableText(table));
    } else if (block.kind === "figure") {
      const figure = figures.find((f) => f.id === block.id);
      if (figure) parts.push(figure.caption);
    }
  }
  return parts.join("\n\n");
}

/**
 * How a table is named. The caption is the PDF's own caption line; where the
 * report prints the number inside that line, the number is not repeated.
 */
export function tableName(table: ReportTable): string {
  const caption = table.caption;
  if (!caption) return table.label ?? table.id;
  if (table.label && !caption.startsWith(table.label)) return `${table.label}: ${caption}`;
  return caption;
}

/** Tab-separated text of a table, for the "Copy table" button. */
export function tableText(table: ReportTable): string {
  const lines: string[] = [];
  const name = tableName(table);
  if (name) lines.push(name);
  for (const row of table.head) lines.push(row.map((c) => c.v).join("\t"));
  for (const row of table.rows) lines.push(row.cells.map((c) => c.v).join("\t"));
  for (const note of table.notes) lines.push(note);
  return lines.join("\n");
}

export type NavSection = { id: string; label: string };
export type NavChapter = {
  slug: string;
  label: string;
  annexure: boolean;
  sections: NavSection[];
};

/** The sidebar's contents: small enough to ship with every page. */
export function navData(): NavChapter[] {
  return chapters.map((chapter) => ({
    slug: chapter.slug,
    label: chapterShort(chapter),
    annexure: chapter.annexure,
    sections: chapter.sections
      .filter((section) => section.title !== null)
      .map((section) => ({ id: section.id, label: sectionLabel(section) })),
  }));
}
