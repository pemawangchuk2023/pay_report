import type { Cell } from "@/lib/report";

export type PlacedCell = {
  cell: Cell;
  row: number;
  col: number;
  colSpan: number;
  rowSpan: number;
};

export type Grid = {
  /** Cells in document order, each with the column it starts at. */
  rows: PlacedCell[][];
  columns: number;
};

/**
 * Work out which column every cell sits in, following the same rules a browser
 * uses to lay out a table with colspan and rowspan. Knowing the column lets the
 * column filter hide a column and still leave the spanned headers correct.
 */
export function gridify(rows: Cell[][]): Grid {
  const occupied: boolean[][] = [];
  const placed: PlacedCell[][] = [];
  let columns = 0;

  const take = (r: number, c: number) => {
    occupied[r] ??= [];
    return occupied[r][c] === true;
  };
  const fill = (r: number, c: number) => {
    occupied[r] ??= [];
    occupied[r][c] = true;
  };

  rows.forEach((row, r) => {
    const out: PlacedCell[] = [];
    let c = 0;
    for (const cell of row) {
      while (take(r, c)) c++;
      const colSpan = cell.colSpan ?? 1;
      const rowSpan = cell.rowSpan ?? 1;
      for (let dr = 0; dr < rowSpan; dr++) {
        for (let dc = 0; dc < colSpan; dc++) fill(r + dr, c + dc);
      }
      out.push({ cell, row: r, col: c, colSpan, rowSpan });
      c += colSpan;
      if (c > columns) columns = c;
    }
    placed.push(out);
  });

  return { rows: placed, columns };
}
