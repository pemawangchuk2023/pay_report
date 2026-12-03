import Link from "next/link";
import { ExternalLinkIcon, ShieldCheckIcon, TableIcon } from "lucide-react";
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
        <p className="mt-3 text-muted-foreground">
          This web application was built to make the Seventh Pay Commission report easier to read
          online, as an alternative to the original PDF. Every word, text and number has been copied
          exactly from the source. It is intended for reading purposes only.
        </p>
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
