import type { Metadata } from "next";
import Link from "next/link";
import { CheckIcon, TriangleAlertIcon } from "lucide-react";
import verification from "@/content/verification.json";
import { meta } from "@/lib/report";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Accuracy and sources",
  description:
    "How the text and figures on this site were extracted from the PDF and checked against it, and what is flagged for manual review.",
};

const v = verification;

const CHECKS: { label: string; value: string; clean: boolean }[] = [
  {
    label: "Figures in the PDF that are missing from this site",
    value: v.figuresMissing === 0 ? "none" : String(v.figuresMissing),
    clean: v.figuresMissing === 0,
  },
  {
    label: "Figures on this site that are not in the PDF",
    value: v.figuresExtra === 0 ? "none" : String(v.figuresExtra),
    clean: v.figuresExtra === 0,
  },
  {
    label: "Pages where any figure differs from the PDF",
    value: v.pagesWithFigureDifferences === 0 ? `none of ${v.pdfPages}` : String(v.pagesWithFigureDifferences),
    clean: v.pagesWithFigureDifferences === 0,
  },
  {
    label: "Paragraphs, list items and notes not found in their PDF page",
    value: v.textProblems === 0 ? "none" : String(v.textProblems),
    clean: v.textProblems === 0,
  },
  {
    label: "Bold run-in headings matched to a bold run in the PDF",
    value: v.boldProblems === 0 ? v.boldLeads.toLocaleString("en-US") : String(v.boldProblems),
    clean: v.boldProblems === 0,
  },
  {
    label: "Table cells found verbatim in their PDF page",
    value: v.cellsExact.toLocaleString("en-US"),
    clean: true,
  },
  {
    label: "Header cells and wrapped labels matched word by word",
    value: v.cellsJoined.toLocaleString("en-US"),
    clean: true,
  },
  {
    label: "Table cells not found at all",
    value: v.cellProblems === 0 ? "none" : String(v.cellProblems),
    clean: v.cellProblems === 0,
  },
  {
    label: "Pages where the two independent PDF readings disagree",
    value: v.modeDisagreements === 0 ? `none of ${v.pdfPages}` : String(v.modeDisagreements),
    clean: v.modeDisagreements === 0,
  },
  {
    label: "Arithmetic identities recomputed from the extracted figures",
    value: `${v.arithChecks - v.arithFails} of ${v.arithChecks} consistent`,
    clean: v.arithFails === 0,
  },
  {
    label: "Tables rebuilt as real tables",
    value: `${v.tablesExtracted} of ${v.tablesTotal}`,
    clean: v.tablesExtracted === v.tablesTotal,
  },
];

export default function AccuracyPage() {
  return (
    <div className="mx-auto w-full max-w-3xl">
      <nav aria-label="Breadcrumb" className="mb-4 text-xs text-muted-foreground print:hidden">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="rounded hover:text-foreground hover:underline">
              Contents
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li aria-current="page" className="font-medium text-foreground">
            Accuracy and sources
          </li>
        </ol>
      </nav>

      <header className="border-b pb-5">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Accuracy and sources</h1>
        <p className="mt-2 text-muted-foreground">
          Every word, figure and table on this site was taken from the original PDF by machine and
          then checked back against it. Nothing was summarised, reworded, rounded or reformatted,
          and no value was estimated or filled in.
        </p>
      </header>

      <section aria-labelledby="results" className="mt-8">
        <h2 id="results" className="text-lg font-semibold tracking-tight">
          Result of the last check
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Run on {v.ranOn} over all {v.pdfPages} pages of the PDF.
        </p>
        <dl className="mt-4 divide-y rounded-lg border">
          {CHECKS.map((check) => (
            <div
              key={check.label}
              className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3"
            >
              <dt className="text-sm text-pretty">{check.label}</dt>
              <dd
                className={cn(
                  "flex items-center gap-1.5 text-sm font-medium tabular-nums",
                  check.clean ? "text-foreground" : "text-amber-600 dark:text-amber-400",
                )}
              >
                {check.clean ? (
                  <CheckIcon aria-hidden className="size-4 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <TriangleAlertIcon aria-hidden className="size-4" />
                )}
                {check.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="method" className="mt-10 space-y-4">
        <h2 id="method" className="text-lg font-semibold tracking-tight">
          How it was done
        </h2>
        <p className="leading-7">
          The PDF was read locally with <code className="rounded bg-muted px-1 py-0.5 text-sm">pdftotext</code>{" "}
          in three different modes. Prose was taken from the mode that preserves the printed line
          layout; table data was taken from the mode that preserves column structure. The two were
          then compared page by page: on every page of the PDF, both readings produce the same set
          of figures, so a figure on this site is one that two independent readings of the page
          agree on.
        </p>
        <p className="leading-7">
          The structure of each table was declared by hand: its identifier, its column headers and
          the lines of the page it occupies. The contents of every cell were extracted from the
          PDF text, never typed. The check then searched for each cell&rsquo;s text in its own page
          of the PDF, and for each paragraph in its own page, and reported anything it could not
          find. It also recomputed {v.arithChecks} arithmetic identities that the report states
          about itself, such as the revised minimum basic pay being the existing figure times 1.175
          rounded to the nearest Nu. 5.
        </p>
        <p className="leading-7">
          Bold is not a judgement either. The PDF records the font of every run of text, so the
          file was read a second time to decode those runs through each font&rsquo;s character map.
          Where this site sets words in bold &mdash; a table&rsquo;s banner and column headings, the
          group headings inside a pay-scale table, and the run-in heading that opens a paragraph or
          a list item &mdash; it is because the report sets those same words in a bold font. The
          check confirms that each of the {v.boldLeads} run-in headings is one of those bold runs
          and is the opening of the text it sits in.
        </p>
        <p className="leading-7">
          Each section, table and figure records the page of the PDF it came from, and the
          &ldquo;PDF&rdquo; link beside it opens the original at that page. The mapping between
          the pages of the PDF file and the page numbers printed in the report was confirmed
          mechanically against the running footer of every page that carries one.
        </p>
        <p className="leading-7">
          Everything on this site is generated from one content file, which is built from the local
          PDF and committed to the project. The browser never parses the PDF, and nothing is sent
          anywhere: there is no analytics, no tracking, no cookies and no request to any third
          party. The only thing stored in your browser is whether you chose light or dark mode.
        </p>
      </section>

      {v.sourceNotes.length > 0 ? (
        <section aria-labelledby="rounding" className="mt-10">
          <h2 id="rounding" className="text-lg font-semibold tracking-tight">
            Rounding in the published report
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Differences that are in the report as published. They are reproduced here as printed
            and have not been corrected.
          </p>
          <ul className="mt-4 space-y-3">
            {v.sourceNotes.map((note, i) => (
              <li key={i} className="rounded-lg border p-4">
                <h3 className="text-sm font-semibold">{note.name}</h3>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{note.detail}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="differences" className="mt-10">
        <h2 id="differences" className="text-lg font-semibold tracking-tight">
          Deliberate differences from the PDF
        </h2>
        <ul className="mt-3 space-y-2 text-sm leading-6">
          <li className="flex gap-2">
            <span aria-hidden className="text-muted-foreground">
              &bull;
            </span>
            <span>
              The cover page and the Contents pages of the PDF are not rebuilt as pages. This
              site&rsquo;s own navigation replaces them and is generated from the same content
              file, so it cannot drift from the body of the report.
            </span>
          </li>
          <li className="flex gap-2">
            <span aria-hidden className="text-muted-foreground">
              &bull;
            </span>
            <span>
              The Dzongkha title on the cover is omitted, at the project owner&rsquo;s instruction.
            </span>
          </li>
          <li className="flex gap-2">
            <span aria-hidden className="text-muted-foreground">
              &bull;
            </span>
            <span>
              The running footer printed on every page is not repeated. Its page number was used
              instead to confirm the mapping between PDF pages and the report&rsquo;s own page
              numbers.
            </span>
          </li>
          <li className="flex gap-2">
            <span aria-hidden className="text-muted-foreground">
              &bull;
            </span>
            <span>
              Hyphens at the ends of lines are kept, because all of them in this report are genuine
              compound hyphens rather than soft hyphenation.
            </span>
          </li>
        </ul>
      </section>

      <p className="mt-10 border-t pt-6 text-sm text-muted-foreground">
        The original document remains authoritative.{" "}
        <a href={meta.pdfFile} target="_blank" rel="noreferrer" className="underline">
          Open the PDF
        </a>
        . The full check report is in the project at{" "}
        <code className="rounded bg-muted px-1 py-0.5 text-xs">content/VERIFICATION.md</code>.
      </p>
    </div>
  );
}
