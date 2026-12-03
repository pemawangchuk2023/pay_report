"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRightIcon } from "lucide-react";
import type { NavChapter } from "@/lib/report";
import { cn } from "@/lib/utils";

/**
 * Tracks which section heading is currently in view, so the sidebar shows the
 * reader where they are in a long chapter.
 */
function useActiveSection(ids: string[]) {
  const [active, setActive] = React.useState<string | null>(null);
  const key = ids.join("|");

  React.useEffect(() => {
    const targets = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    /* eslint-disable react-hooks/set-state-in-effect --
       the headings are in the document, so which one is in view can only be
       worked out after the first render */
    if (targets.length === 0) {
      setActive(null);
      return;
    }
    setActive(ids[0]);
    /* eslint-enable react-hooks/set-state-in-effect */
    const seen = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          seen.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
        }
        const inView = ids.filter((id) => (seen.get(id) ?? 0) > 0);
        if (inView.length > 0) setActive(inView[0]);
      },
      { rootMargin: "-80px 0px -60% 0px", threshold: [0, 1] },
    );
    for (const target of targets) observer.observe(target);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return active;
}

export function TocNav({
  nav,
  onNavigate,
}: {
  nav: NavChapter[];
  onNavigate?: () => void;
}) {
  // trailingSlash is on, so a path arrives as "/r/slug/"; compare without it.
  const raw = usePathname();
  const pathname = raw.length > 1 ? raw.replace(/\/+$/, "") : raw;
  const currentSlug = pathname.startsWith("/r/") ? decodeURIComponent(pathname.slice(3)) : null;
  const current = nav.find((chapter) => chapter.slug === currentSlug);
  const active = useActiveSection(current ? current.sections.map((s) => s.id) : []);

  const [open, setOpen] = React.useState<ReadonlySet<string>>(() => new Set());

  function toggle(slug: string) {
    setOpen((set) => {
      const next = new Set(set);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  }

  const body = nav.filter((chapter) => !chapter.annexure);
  const annexures = nav.filter((chapter) => chapter.annexure);

  function renderChapter(chapter: NavChapter) {
    const isCurrent = chapter.slug === currentSlug;
    const expanded = isCurrent ? !open.has(chapter.slug) : open.has(chapter.slug);
    const hasSections = chapter.sections.length > 0;
    return (
      <li key={chapter.slug}>
        <div className="flex items-stretch gap-0.5">
          {hasSections ? (
            <button
              type="button"
              onClick={() => toggle(chapter.slug)}
              aria-expanded={expanded}
              aria-label={`${expanded ? "Collapse" : "Expand"} ${chapter.label}`}
              className="flex w-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <ChevronRightIcon
                aria-hidden
                className={cn("size-3.5 transition-transform", expanded && "rotate-90")}
              />
            </button>
          ) : (
            <span className="w-5 shrink-0" aria-hidden />
          )}
          <Link
            href={`/r/${chapter.slug}`}
            onClick={onNavigate}
            aria-current={isCurrent ? "page" : undefined}
            className={cn(
              "flex-1 rounded px-2 py-1.5 text-sm leading-snug transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              isCurrent ? "bg-muted font-semibold text-foreground" : "text-muted-foreground",
            )}
          >
            {chapter.label}
          </Link>
        </div>
        {hasSections && expanded ? (
          <ul className="mt-0.5 ml-5 space-y-px border-l pl-1">
            {chapter.sections.map((section) => {
              const isActive = isCurrent && section.id === active;
              return (
                <li key={section.id}>
                  <Link
                    href={`/r/${chapter.slug}#${section.id}`}
                    onClick={onNavigate}
                    aria-current={isActive ? "true" : undefined}
                    className={cn(
                      "-ml-[5px] block border-l-2 py-1 pl-3 text-xs leading-snug transition-colors hover:text-foreground",
                      isActive
                        ? "border-primary font-medium text-foreground"
                        : "border-transparent text-muted-foreground",
                    )}
                  >
                    {section.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : null}
      </li>
    );
  }

  return (
    <nav aria-label="Report contents" className="py-4 pr-2 pl-3">
      <ul className="space-y-0.5">
        <li>
          <Link
            href="/"
            onClick={onNavigate}
            aria-current={pathname === "/" ? "page" : undefined}
            className={cn(
              "ml-5 block rounded px-2 py-1.5 text-sm transition-colors hover:bg-muted",
              pathname === "/" ? "bg-muted font-semibold" : "text-muted-foreground",
            )}
          >
            Contents
          </Link>
        </li>
        {body.map(renderChapter)}
      </ul>
      {annexures.length > 0 ? (
        <>
          <h2 className="mt-5 mb-1 px-2 pl-7 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Annexures
          </h2>
          <ul className="space-y-0.5">{annexures.map(renderChapter)}</ul>
        </>
      ) : null}
      <h2 className="mt-5 mb-1 px-2 pl-7 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        About this site
      </h2>
      <ul className="space-y-0.5">
        <li>
          <Link
            href="/tables"
            onClick={onNavigate}
            aria-current={pathname === "/tables" ? "page" : undefined}
            className={cn(
              "ml-5 block rounded px-2 py-1.5 text-sm transition-colors hover:bg-muted",
              pathname === "/tables" ? "bg-muted font-semibold" : "text-muted-foreground",
            )}
          >
            List of tables
          </Link>
        </li>
        <li>
          <Link
            href="/accuracy"
            onClick={onNavigate}
            aria-current={pathname === "/accuracy" ? "page" : undefined}
            className={cn(
              "ml-5 block rounded px-2 py-1.5 text-sm transition-colors hover:bg-muted",
              pathname === "/accuracy" ? "bg-muted font-semibold" : "text-muted-foreground",
            )}
          >
            Accuracy and sources
          </Link>
        </li>
      </ul>
    </nav>
  );
}
