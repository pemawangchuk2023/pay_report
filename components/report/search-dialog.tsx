"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { FileTextIcon, HashIcon, ImageIcon, TableIcon } from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Command as CommandPrimitive } from "cmdk";

type Entry = {
  h: string;
  c: string;
  s: string;
  k: "section" | "text" | "table" | "figure";
  t: string;
  n?: string;
  p: string;
};

type Hit = { entry: Entry; score: number; at: number };

const ICONS = {
  section: HashIcon,
  text: FileTextIcon,
  table: TableIcon,
  figure: ImageIcon,
} as const;

function escapeForRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, (m) => "\\" + m);
}

/**
 * Ranks entries by where and how often the query appears. Matching is done on
 * the report's own words, so a search for an amount such as "24,375" finds the
 * table row that prints it.
 */
function search(entries: Entry[], query: string): Hit[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];
  const hits: Hit[] = [];
  for (const entry of entries) {
    const haystack = entry.t.toLowerCase();
    const title = `${entry.c} ${entry.s}`.toLowerCase();
    let score = 0;
    let at = -1;
    let matchedAll = true;
    for (const term of terms) {
      const inText = haystack.indexOf(term);
      const inTitle = title.indexOf(term);
      if (inText < 0 && inTitle < 0) {
        matchedAll = false;
        break;
      }
      if (inText >= 0) {
        score += 10;
        if (inText === 0) score += 4;
        if (at < 0) at = inText;
      }
      if (inTitle >= 0) score += 8;
    }
    if (!matchedAll) continue;
    if (entry.k === "section") score += 6;
    if (entry.t.length < 200) score += 2;
    hits.push({ entry, score, at: at < 0 ? 0 : at });
  }
  hits.sort((a, b) => b.score - a.score || a.entry.t.length - b.entry.t.length);
  return hits.slice(0, 40);
}

/** A short piece of the matching text, with the query term marked. */
function Snippet({ text, at, terms }: { text: string; at: number; terms: string[] }) {
  const start = Math.max(0, at - 50);
  const end = Math.min(text.length, start + 190);
  const slice = `${start > 0 ? "\u2026" : ""}${text.slice(start, end)}${
    end < text.length ? "\u2026" : ""
  }`;
  const pattern = terms.filter(Boolean).map(escapeForRegExp).join("|");
  if (!pattern) return <>{slice}</>;
  const parts = slice.split(new RegExp(`(${pattern})`, "gi"));
  return (
    <>
      {parts.map((part, i) =>
        terms.some((t) => t.toLowerCase() === part.toLowerCase()) ? (
          <mark key={i} className="rounded bg-primary/20 text-foreground">
            {part}
          </mark>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        ),
      )}
    </>
  );
}

export function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [entries, setEntries] = React.useState<Entry[] | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [query, setQuery] = React.useState("");

  // The index is a static file in this site; it is loaded on first open so the
  // reading pages stay light. Nothing leaves the browser.
  React.useEffect(() => {
    if (!open || entries || failed) return;
    let cancelled = false;
    fetch("/search-index.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: { entries: Entry[] }) => {
        if (!cancelled) setEntries(data.entries);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [open, entries, failed]);

  const terms = query.trim().split(/\s+/).filter(Boolean);
  const hits = React.useMemo(() => (entries ? search(entries, query) : []), [entries, query]);

  function go(href: string) {
    onOpenChange(false);
    setQuery("");
    router.push(href);
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search the report"
      description="Search every section, paragraph and table in the report."
      className="max-w-2xl"
    >
      <CommandPrimitive shouldFilter={false} loop className="flex size-full flex-col overflow-hidden">
        <CommandInput
          value={query}
          onValueChange={setQuery}
          placeholder="Search sections, text, tables and figures…"
          autoFocus
        />
        <CommandList className="max-h-[60vh] p-1.5">
          {query.trim() === "" ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              Type to search the whole report — a heading, a phrase or an amount.
            </p>
          ) : failed ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              The search index could not be loaded.
            </p>
          ) : !entries ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              Loading the index…
            </p>
          ) : hits.length === 0 ? (
            <CommandEmpty>No match for &ldquo;{query}&rdquo;.</CommandEmpty>
          ) : (
            hits.map((hit, i) => {
              const Icon = ICONS[hit.entry.k];
              return (
                <CommandItem
                  key={`${hit.entry.h}-${i}`}
                  value={`${i}`}
                  onSelect={() => go(hit.entry.h)}
                  className="items-start gap-3 py-2.5"
                >
                  <Icon aria-hidden className="mt-0.5 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs text-muted-foreground">
                      {hit.entry.c} · {hit.entry.s}
                    </span>
                    <span className="mt-0.5 block text-sm leading-snug font-normal text-foreground">
                      <Snippet text={hit.entry.n ?? hit.entry.t} at={hit.at} terms={terms} />
                    </span>
                  </span>
                </CommandItem>
              );
            })
          )}
        </CommandList>
      </CommandPrimitive>
    </CommandDialog>
  );
}
