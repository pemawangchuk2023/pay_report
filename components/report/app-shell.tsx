"use client";

import * as React from "react";
import Link from "next/link";
import { FileTextIcon, MenuIcon, PanelLeftIcon, SearchIcon, XIcon } from "lucide-react";
import type { NavChapter } from "@/lib/report";
import { TocNav } from "@/components/report/toc-nav";
import { SearchDialog } from "@/components/report/search-dialog";
import { ThemeToggle } from "@/components/report/theme-toggle";
import { Button, buttonVariants } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { cn } from "@/lib/utils";

export function AppShell({
  nav,
  title,
  pdfFile,
  children,
}: {
  nav: NavChapter[];
  title: string;
  pdfFile: string;
  children: React.ReactNode;
}) {
  // Two separate things: the drawer on a narrow screen, and whether the
  // sidebar is shown at all on a wide one.
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [sidebarShown, setSidebarShown] = React.useState(true);
  const [searchOpen, setSearchOpen] = React.useState(false);
  // Remember whether the sidebar was left open, the same way the theme is kept.
  // The value lives in the browser, so it can only be read after the first
  // render; that read is the one thing this effect does.
  React.useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- a browser-only value, read once after hydration
      setSidebarShown(localStorage.getItem("pay-report-sidebar") !== "closed");
    } catch {
      // Storage blocked: the sidebar simply starts open.
    }
  }, []);

  function toggleSidebar() {
    setSidebarShown((shown) => {
      try {
        localStorage.setItem("pay-report-sidebar", shown ? "closed" : "open");
      } catch {
        // Storage blocked: the choice lasts for this page view.
      }
      return !shown;
    });
  }

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setSearchOpen((open) => !open);
      }
      if (event.key === "/" && !event.metaKey && !event.ctrlKey) {
        const target = event.target as HTMLElement | null;
        const tag = target?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || target?.isContentEditable) return;
        event.preventDefault();
        setSearchOpen(true);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="flex min-h-full flex-col">
      <a
        href="#report-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:ring-2 focus:ring-ring"
      >
        Skip to the report
      </a>

      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 print:hidden">
        <div className="mx-auto flex h-14 w-full max-w-[1480px] items-center gap-2 px-3 sm:px-4">
          <Button
            variant="ghost"
            size="icon-sm"
            className="lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="report-sidebar"
            aria-label={menuOpen ? "Close the contents" : "Open the contents"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <XIcon aria-hidden /> : <MenuIcon aria-hidden />}
          </Button>

          <Button
            variant="ghost"
            size="icon-sm"
            className="hidden lg:inline-flex"
            aria-expanded={sidebarShown}
            aria-controls="report-sidebar"
            aria-label={sidebarShown ? "Hide the contents sidebar" : "Show the contents sidebar"}
            title={sidebarShown ? "Hide the contents sidebar" : "Show the contents sidebar"}
            onClick={toggleSidebar}
          >
            <PanelLeftIcon aria-hidden />
          </Button>

          <Link href="/" className="min-w-0 rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            <span className="block truncate text-sm font-semibold tracking-tight">{title}</span>
            <span className="block truncate text-xs text-muted-foreground">
              Royal Government of Bhutan
            </span>
          </Link>

          <div className="ml-auto flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSearchOpen(true)}
              className="gap-2 text-muted-foreground"
            >
              <SearchIcon aria-hidden />
              <span className="hidden sm:inline">Search the report</span>
              <Kbd className="hidden sm:inline-flex">Ctrl K</Kbd>
            </Button>
            <a
              href={pdfFile}
              target="_blank"
              rel="noreferrer"
              className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "gap-1.5")}
            >
              <FileTextIcon aria-hidden />
              <span className="hidden md:inline">Original PDF</span>
            </a>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1480px] flex-1 items-start px-0 sm:px-4">
        {menuOpen ? (
          <button
            type="button"
            aria-hidden
            tabIndex={-1}
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 z-20 bg-black/40 lg:hidden"
          />
        ) : null}

        <aside
          id="report-sidebar"
          className={cn(
            "z-20 w-72 shrink-0 overflow-y-auto overscroll-contain border-r bg-background print:hidden",
            "fixed top-14 bottom-0 left-0 transition-transform lg:sticky lg:top-14 lg:h-[calc(100dvh-3.5rem)] lg:translate-x-0",
            menuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
            sidebarShown ? "lg:block" : "lg:hidden",
          )}
        >
          <TocNav nav={nav} onNavigate={() => setMenuOpen(false)} />
        </aside>

        <main
          id="report-content"
          tabIndex={-1}
          className="min-w-0 flex-1 px-4 pt-6 pb-16 sm:px-6 lg:px-10 print:px-0 print:pt-0"
        >
          {children}
        </main>
      </div>

      <footer className="border-t px-4 py-6 text-xs text-muted-foreground print:hidden">
        <div className="mx-auto max-w-[1480px] space-y-1">
          <p>
            Texts copied from the{" "}
            <a href={pdfFile} target="_blank" rel="noreferrer" className="underline">
              PDF report
            </a>
            , to have ease when reading. Originality remains with the PDF document.
          </p>
        </div>
      </footer>

      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}
