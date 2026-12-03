"use client";

import * as React from "react";
import { FileTextIcon } from "lucide-react";
import type { ReportTable } from "@/lib/report";
import { pdfLink, tableName, tableText } from "@/lib/report";
import { gridify } from "@/lib/table-grid";
import { CopyButton } from "@/components/report/copy-button";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NUMERIC = /^[(]?[\d,]+(?:\.\d+)?[)]?[%*]?$/;

/** A figure, a dash standing for "no figure", or a share such as "15%". */
function isFigure(value: string): boolean {
  const v = value.trim();
  if (v === "" || v === "-" || v === "–") return true;
  return NUMERIC.test(v);
}

export function DataTable({
  table,
  headingShown = false,
}: {
  table: ReportTable;
  /** True when the section heading above already carries this caption. */
  headingShown?: boolean;
}) {
  // Working out which column each cell starts in, the way a browser lays a
  // table out, is what keeps the spanned headers lined up with the body.
  const head = React.useMemo(() => gridify(table.head), [table.head]);
  const body = React.useMemo(() => gridify(table.rows.map((r) => r.cells)), [table.rows]);
  const columns = Math.max(head.columns, body.columns, table.width);

  // Each column is aligned by what it holds: a column of figures reads right,
  // a column of words reads left, and its header follows the same edge so the
  // two line up.
  const alignRight = React.useMemo(() => {
    const figures = new Array<number>(columns).fill(0);
    const words = new Array<number>(columns).fill(0);
    for (const row of body.rows) {
      for (const placed of row) {
        if (placed.colSpan > 1 || placed.col === 0) continue;
        const v = placed.cell.v.trim();
        if (v === "") continue;
        if (isFigure(v)) figures[placed.col] += 1;
        else words[placed.col] += 1;
      }
    }
    return figures.map((n, i) => n > words[i]);
  }, [body.rows, columns]);

  // A wide table is set tighter so that more of it fits before it has to
  // scroll sideways. The figures themselves are untouched.
  const dense = columns >= 8;
  const cellPad = dense ? "px-2 py-1" : "px-3 py-1.5";
  const headPad = dense ? "px-2 py-1.5" : "px-3 py-2";

  const name = tableName(table);
  const headingId = `${table.id}-heading`;

  return (
    <figure
      id={table.id}
      className="group/table my-8 scroll-mt-24 break-inside-avoid"
      aria-labelledby={name ? headingId : undefined}
    >
      <figcaption className="mb-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        {headingShown ? (
          <span className="sr-only" id={headingId}>
            {name}
          </span>
        ) : (
          <h3
            id={headingId}
            className="min-w-0 flex-1 text-base font-semibold tracking-tight text-justify"
          >
            {name}
          </h3>
        )}
        <div className="ml-auto flex shrink-0 items-center gap-1 print:hidden">
          <CopyButton text={tableText(table)} label="Copy table" />
          <a
            href={pdfLink(table.pages[0])}
            target="_blank"
            rel="noreferrer"
            className={cn(buttonVariants({ variant: "ghost", size: "xs" }), "gap-1.5")}
          >
            <FileTextIcon aria-hidden />
            PDF
          </a>
        </div>
      </figcaption>

      {/* Wide tables scroll sideways inside this box; the box is as tall as
          the table, so the page scrolls vertically rather than the table. */}
      <div className="relative overflow-x-auto rounded-lg border print:overflow-visible">
        <table
          className={cn(
            "w-full border-collapse tabular-nums",
            dense ? "text-xs" : "text-sm",
          )}
        >
          {name ? <caption className="sr-only">{name}</caption> : null}
          <thead>
            {head.rows.map((row, r) => (
              <tr key={r}>
                {row.map((placed, i) => (
                  <th
                    key={i}
                    scope={placed.colSpan > 1 ? "colgroup" : "col"}
                    colSpan={placed.colSpan > 1 ? placed.colSpan : undefined}
                    rowSpan={placed.rowSpan > 1 ? placed.rowSpan : undefined}
                    className={cn(
                      "border-r border-b bg-muted text-left align-bottom text-xs font-semibold text-foreground last:border-r-0",
                      headPad,
                      placed.col > 0 && (alignRight[placed.col] ? "text-right" : "text-left"),
                      placed.colSpan > 1 && "text-center",
                      // The row labels stay put while the figures scroll.
                      placed.col === 0 && placed.colSpan === 1 && "sticky left-0 z-20",
                    )}
                  >
                    {placed.cell.v}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {body.rows.map((row, r) => {
              const meta = table.rows[r];
              if (meta.groupHeading) {
                return (
                  <tr key={r}>
                    <th
                      scope="colgroup"
                      colSpan={columns}
                      className={cn(
                        "sticky left-0 border-b bg-background text-left font-semibold",
                        dense ? "text-xs" : "text-sm",
                        cellPad,
                      )}
                    >
                      {meta.cells[0]?.v}
                    </th>
                  </tr>
                );
              }
              return (
                <tr
                  key={r}
                  title={meta.page ? `PDF p. ${meta.page}` : undefined}
                  className="group/row border-b last:border-b-0 hover:bg-muted/40"
                >
                  {row.map((placed, i) => {
                    const value = placed.cell.v;
                    const isHeaderCell = placed.cell.header === true || placed.col === 0;
                    const align =
                      placed.col === 0 || placed.colSpan > 1
                        ? "text-left"
                        : alignRight[placed.col]
                          ? "text-right"
                          : "text-left";
                    const classes = cn(
                      "border-r align-top last:border-r-0",
                      cellPad,
                      align,
                      placed.col === 0 &&
                        "sticky left-0 z-10 bg-background font-medium group-hover/row:bg-muted/40",
                      // A pay-scale code such as EX/ES-1 is one token: keep it
                      // from breaking at its slash or hyphen.
                      !value.includes(" ") && "whitespace-nowrap",
                    );
                    if (isHeaderCell) {
                      return (
                        <th
                          key={i}
                          scope="row"
                          colSpan={placed.colSpan > 1 ? placed.colSpan : undefined}
                          rowSpan={placed.rowSpan > 1 ? placed.rowSpan : undefined}
                          className={classes}
                        >
                          {value}
                        </th>
                      );
                    }
                    return (
                      <td
                        key={i}
                        colSpan={placed.colSpan > 1 ? placed.colSpan : undefined}
                        rowSpan={placed.rowSpan > 1 ? placed.rowSpan : undefined}
                        className={classes}
                      >
                        {value}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {table.notes.length > 0 ? (
        <div className="mt-2 space-y-1">
          {table.notes.map((note, i) => (
            <p key={i} className="text-xs text-muted-foreground">
              {note}
            </p>
          ))}
        </div>
      ) : null}
    </figure>
  );
}
