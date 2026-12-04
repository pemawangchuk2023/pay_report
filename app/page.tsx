import Link from "next/link";
import {
  BookOpenIcon,
  ExternalLinkIcon,
  InfoIcon,
  ShieldCheckIcon,
  TableIcon,
} from "lucide-react";
import {
  chapterLabel,
  chapters,
  meta,
  printedPage,
  sectionLabel,
  tableList,
} from "@/lib/report";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function ContentsPage() {
  const body = chapters.filter((chapter) => !chapter.annexure);
  const annexures = chapters.filter((chapter) => chapter.annexure);
  const tableCount = tableList().length;

  function ChapterCard({ chapter }: { chapter: (typeof chapters)[number] }) {
    return (
      <li className="rounded-lg border p-4 transition-colors hover:border-foreground/20">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 className="text-base font-semibold tracking-tight text-balance">
            <Link
              href={`/r/${chapter.slug}`}
              className="rounded hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {chapterLabel(chapter)}
            </Link>
          </h3>
          <span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
            {chapter.pages[0] === chapter.pages[1]
              ? `p. ${printedPage(chapter.pages[0])}`
              : `pp. ${printedPage(chapter.pages[0])}-${printedPage(chapter.pages[1])}`}
          </span>
        </div>
        {chapter.sections.some((s) => s.title) ? (
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            {chapter.sections
              .filter((section) => section.title)
              .map((section) => (
                <li key={section.id} className="text-sm text-muted-foreground">
                  <Link
                    href={`/r/${chapter.slug}#${section.id}`}
                    className="rounded hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    {sectionLabel(section)}
                  </Link>
                </li>
              ))}
          </ul>
        ) : null}
      </li>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl">
      <header className="border-b pb-6">
        <p className="text-sm font-medium text-muted-foreground">{meta.authority}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
          {meta.title}
        </h1>
        {/* The one thing a reader should know before anything else: this is a
            reading copy, not the Government's own publication. */}
        <aside
          aria-label="About this site"
          className="mt-5 flex gap-3.5 rounded-lg border border-l-4 border-l-amber-500 bg-muted/40 p-4 sm:gap-4 sm:p-5"
        >
          <InfoIcon
            className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400"
            aria-hidden
          />
          <div className="min-w-0 space-y-2">
            <p className="font-semibold tracking-tight text-pretty">
              This web application is not official and has no link to the Royal Government of
              Bhutan.
            </p>
            <p className="text-justify text-sm leading-6 text-muted-foreground hyphens-auto">
              It was developed for personal use, to make the Seventh Pay Commission report easier
              to read online. Every word, text and number has been copied exactly from the original
              PDF, which remains the authoritative document.
            </p>
            {/* The line a reader should leave with, set apart so it is not
                lost at the end of a paragraph. */}
            <p className="border-t pt-3">
              <span className="inline-flex items-center gap-2 rounded-full bg-amber-500/15 px-3.5 py-1.5 text-sm font-semibold text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
                <BookOpenIcon className="size-4 shrink-0" aria-hidden />
                It is for reading purposes only.
              </span>
            </p>
          </div>
        </aside>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link
            href={`/r/${chapters[0].slug}`}
            className={cn(buttonVariants({ variant: "default", size: "sm" }))}
          >
            Start reading
          </Link>
          <Link
            href="/tables"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-1.5")}
          >
            <TableIcon aria-hidden />
            All {tableCount} tables
          </Link>
          <Link
            href="/accuracy"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-1.5")}
          >
            <ShieldCheckIcon aria-hidden />
            Accuracy and sources
          </Link>
          <a
            href={meta.pdfFile}
            target="_blank"
            rel="noreferrer"
            className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "gap-1.5")}
          >
            <ExternalLinkIcon aria-hidden />
            Original PDF
          </a>
        </div>
      </header>

      <section aria-labelledby="contents-report" className="mt-8">
        <h2 id="contents-report" className="text-lg font-semibold tracking-tight">
          Report
        </h2>
        <ul className="mt-3 space-y-3">
          {body.map((chapter) => (
            <ChapterCard key={chapter.slug} chapter={chapter} />
          ))}
        </ul>
      </section>

      {annexures.length > 0 ? (
        <section aria-labelledby="contents-annexures" className="mt-10">
          <h2 id="contents-annexures" className="text-lg font-semibold tracking-tight">
            Annexures
          </h2>
          <ul className="mt-3 space-y-3">
            {annexures.map((chapter) => (
              <ChapterCard key={chapter.slug} chapter={chapter} />
            ))}
          </ul>
        </section>
      ) : null}

      <p className="mt-10 text-xs text-muted-foreground">
        Page numbers above are the numbers printed in the report.
      </p>
    </div>
  );
}
