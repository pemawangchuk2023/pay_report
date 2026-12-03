import Image from "next/image";
import { ExternalLinkIcon } from "lucide-react";
import type { Block, Section } from "@/lib/report";
import { figures, pdfLink, sectionLabel, sectionText, tableName, tables } from "@/lib/report";
import { DataTable } from "@/components/report/data-table";
import { CopyButton } from "@/components/report/copy-button";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Groups the runs of consecutive list items so they render as real lists. */
type Group = { kind: "list"; items: Extract<Block, { kind: "list-item" }>[] } | { kind: "block"; block: Block };

function group(blocks: Block[]): Group[] {
  const out: Group[] = [];
  for (const block of blocks) {
    if (block.kind === "list-item") {
      const last = out[out.length - 1];
      if (last && last.kind === "list") {
        last.items.push(block);
        continue;
      }
      out.push({ kind: "list", items: [block] });
      continue;
    }
    out.push({ kind: "block", block });
  }
  return out;
}

function FigureBlock({ id }: { id: string }) {
  const figure = figures.find((f) => f.id === id);
  if (!figure) return null;
  return (
    <figure id={figure.id} className="my-8 scroll-mt-24 break-inside-avoid">
      {/* The picture itself, lifted out of the PDF rather than redrawn. */}
      <div className="overflow-hidden rounded-lg border bg-white p-2">
        <Image
          src={figure.image.src}
          alt={figure.alt}
          width={figure.image.width}
          height={figure.image.height}
          className="h-auto w-full"
          sizes="(min-width: 1024px) 56rem, 100vw"
        />
      </div>

      {/* The source note and then the caption, in the order the report prints
          them beneath the picture. */}
      <figcaption className="mt-3">
        {figure.source ? (
          <p className="text-xs text-muted-foreground">{figure.source}</p>
        ) : null}
        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="text-sm font-semibold tracking-tight text-balance">{figure.caption}</p>
          <a
            href={pdfLink(figure.page)}
            target="_blank"
            rel="noreferrer"
            className={cn(buttonVariants({ variant: "ghost", size: "xs" }), "gap-1.5 print:hidden")}
          >
            <ExternalLinkIcon aria-hidden />
            PDF
          </a>
        </div>
      </figcaption>
    </figure>
  );
}

/**
 * The report sets these definitions as a bordered table: a heading across the
 * full width, then a row for each term with the equals sign in its own narrow
 * middle column, everything centred. This renders it the same way.
 */
function FormulaBlock({ block }: { block: Extract<Block, { kind: "formula" }> }) {
  return (
    <div
      id={block.id}
      className="my-6 max-w-4xl scroll-mt-24 overflow-x-auto rounded-lg border print:overflow-visible"
    >
      <table className="w-full border-collapse text-sm">
        {block.title ? (
          <thead>
            <tr>
              <th
                colSpan={3}
                scope="colgroup"
                className="border-b bg-muted px-3 py-2 text-center font-semibold"
              >
                {block.title}
              </th>
            </tr>
          </thead>
        ) : null}
        <tbody>
          {block.rows.map((row, i) => (
            <tr key={i} className="border-b last:border-b-0">
              <th
                scope="row"
                className="w-[34%] border-r px-3 py-2.5 text-center font-medium text-balance"
              >
                {row.label}
              </th>
              <td className="w-12 border-r px-2 py-2.5 text-center text-muted-foreground">=</td>
              <td className="px-3 py-2.5 text-center text-balance">{row.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Ignores numbering punctuation and case when comparing two headings. */
function sameHeading(a: string, b: string): boolean {
  const flatten = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "");
  return flatten(a) === flatten(b);
}

/**
 * Text that the report opens in bold, shown bold here. The bold run comes from
 * the PDF's own fonts, so the emphasis is the report's, not this site's.
 */
function Lead({ text, lead }: { text: string; lead?: string }) {
  if (!lead || !text.startsWith(lead)) return <>{text}</>;
  return (
    <>
      <strong className="font-semibold">{lead}</strong>
      {text.slice(lead.length)}
    </>
  );
}

function BlockBody({ block, heading }: { block: Block; heading: string }) {
  switch (block.kind) {
    case "paragraph":
      return (
        <p className="my-4 text-justify leading-7 hyphens-auto" data-page={block.page}>
          <Lead text={block.text} lead={block.lead} />
        </p>
      );
    case "note":
      return (
        <p className="my-3 text-justify text-sm text-muted-foreground" data-page={block.page}>
          {block.text}
        </p>
      );
    case "table": {
      const table = tables[block.id];
      if (!table) return null;
      return (
        <DataTable
          table={table}
          headingShown={table.nameInHead === true || sameHeading(heading, tableName(table))}
        />
      );
    }
    case "figure":
      return <FigureBlock id={block.id} />;
    case "formula":
      return <FormulaBlock block={block} />;
    default:
      return null;
  }
}

export function SectionView({
  section,
  chapterTitle,
}: {
  section: Section;
  chapterTitle: string;
}) {
  const label = sectionLabel(section);
  const groups = group(section.blocks);
  const heading = section.level >= 3 ? "h3" : "h2";
  const Heading = heading as "h2" | "h3";

  return (
    <section
      id={section.id}
      aria-label={label || chapterTitle}
      className="scroll-mt-20 border-b border-dashed pb-2 last:border-b-0"
    >
      {label ? (
        <div className="group/section mt-10 flex flex-wrap items-start justify-between gap-x-4 gap-y-1 first:mt-0">
          <Heading
            className={cn(
              "min-w-0 flex-1 scroll-mt-20 text-justify font-semibold tracking-tight",
              heading === "h2" ? "text-xl sm:text-2xl" : "text-lg",
            )}
          >
            {label}
          </Heading>
          <div className="flex items-center gap-1">
            <CopyButton
              text={sectionText(section)}
              label="Copy section"
              className="opacity-70 focus-visible:opacity-100 group-hover/section:opacity-100"
            />
          </div>
        </div>
      ) : null}

      {groups.map((item, i) => {
        if (item.kind === "list") {
          return (
            <ul key={i} className="my-4 max-w-4xl space-y-2">
              {item.items.map((entry, j) => (
                <li key={j} className="flex gap-3 leading-7" data-page={entry.page}>
                  <span className="w-6 shrink-0 text-right text-muted-foreground tabular-nums select-none">
                    {entry.marker}
                  </span>
                  <span className="min-w-0 text-justify hyphens-auto">
                    <Lead text={entry.text} lead={entry.lead} />
                  </span>
                </li>
              ))}
            </ul>
          );
        }
        // A table or a figure is given the full width of the column; running
        // text is held to a comfortable line length.
        const wide = item.block.kind === "table" || item.block.kind === "figure";
        return (
          <div key={i} className={wide ? undefined : "max-w-4xl"}>
            <BlockBody block={item.block} heading={label} />
          </div>
        );
      })}
    </section>
  );
}
