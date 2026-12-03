import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon, ArrowRightIcon, ExternalLinkIcon } from "lucide-react";
import {
  chapterBySlug,
  chapterLabel,
  chapterShort,
  chapters,
  neighbours,
  pdfLink,
  sectionText,
} from "@/lib/report";
import { SectionView } from "@/components/report/blocks";
import { CopyButton } from "@/components/report/copy-button";
import { BackToTop } from "@/components/report/back-to-top";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function generateStaticParams() {
  return chapters.map((chapter) => ({ slug: chapter.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/r/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const chapter = chapterBySlug(slug);
  if (!chapter) return { title: "Not found" };
  return {
    title: chapterShort(chapter),
    description: `${chapterLabel(chapter)} - Report of the Seventh Pay Commission.`,
  };
}

export default async function ChapterPage({ params }: PageProps<"/r/[slug]">) {
  const { slug } = await params;
  const chapter = chapterBySlug(slug);
  if (!chapter) notFound();

  const { previous, next } = neighbours(chapter.slug);
  const whole = chapter.sections.map((section) => sectionText(section)).join("\n\n");

  return (
    <article className="mx-auto w-full max-w-6xl">
      <nav aria-label="Breadcrumb" className="mb-4 text-xs text-muted-foreground print:hidden">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="rounded hover:text-foreground hover:underline">
              Contents
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li>{chapter.annexure ? "Annexures" : "Report"}</li>
          <li aria-hidden>/</li>
          <li aria-current="page" className="font-medium text-foreground">
            {chapterShort(chapter)}
          </li>
        </ol>
      </nav>

      <header className="max-w-4xl border-b pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-balance sm:text-3xl">
          {chapterLabel(chapter)}
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex items-center gap-1 print:hidden">
            <CopyButton text={whole} label="Copy chapter" variant="outline" size="xs" />
            <a
              href={pdfLink(chapter.pages[0])}
              target="_blank"
              rel="noreferrer"
              className={cn(buttonVariants({ variant: "ghost", size: "xs" }), "gap-1.5")}
            >
              <ExternalLinkIcon aria-hidden />
              Open in the PDF
            </a>
          </div>
        </div>
      </header>

      <div className="mt-2">
        {chapter.sections.map((section) => (
          <SectionView key={section.id} section={section} chapterTitle={chapter.title} />
        ))}
      </div>

      <nav
        aria-label="Previous and next"
        className="mt-12 grid gap-3 border-t pt-6 sm:grid-cols-2 print:hidden"
      >
        {previous ? (
          <Link
            href={`/r/${previous.slug}`}
            rel="prev"
            className="group flex flex-col gap-1 rounded-lg border p-4 transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <ArrowLeftIcon aria-hidden className="size-3.5" />
              Previous
            </span>
            <span className="text-sm font-medium text-pretty">{chapterShort(previous)}</span>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link
            href={`/r/${next.slug}`}
            rel="next"
            className="group flex flex-col items-end gap-1 rounded-lg border p-4 text-right transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:col-start-2"
          >
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              Next
              <ArrowRightIcon aria-hidden className="size-3.5" />
            </span>
            <span className="text-sm font-medium text-pretty">{chapterShort(next)}</span>
          </Link>
        ) : null}
      </nav>

      <BackToTop />
    </article>
  );
}
