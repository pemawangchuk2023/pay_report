import type { Metadata } from "next";
import Link from "next/link";
import { chapterShort, tableList, tableName } from "@/lib/report";

export const metadata: Metadata = {
  title: "List of tables",
  description: "Every table in the Report of the Seventh Pay Commission, with its source page.",
};

export default function TablesPage() {
  const list = tableList();

  return (
    <div className="mx-auto w-full max-w-4xl">
      <nav aria-label="Breadcrumb" className="mb-4 text-xs text-muted-foreground print:hidden">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="rounded hover:text-foreground hover:underline">
              Contents
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li aria-current="page" className="font-medium text-foreground">
            List of tables
          </li>
        </ol>
      </nav>

      <header className="border-b pb-5">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">List of tables</h1>
        <p className="mt-2 text-muted-foreground">
          All {list.length} tables in the report, in the order they appear. Each is rebuilt as a
          real table on its chapter page.
        </p>
      </header>

      <ul className="mt-6 divide-y">
        {list.map(({ table, chapter }) => {
          const name = tableName(table);
          const rowCount = table.rows.filter((r) => !r.groupHeading).length;
          return (
            <li key={table.id} className="py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <Link
                  href={`/r/${chapter.slug}#${table.id}`}
                  className="rounded text-sm font-medium text-pretty hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  {name || table.id}
                </Link>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {chapterShort(chapter)} &middot; {rowCount} {rowCount === 1 ? "row" : "rows"}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
