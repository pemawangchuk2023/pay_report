"use client";

import * as React from "react";
import { MoonIcon, SunIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

type Theme = "light" | "dark";

/**
 * Light and dark mode. The choice is kept in localStorage, which holds nothing
 * but the word "light" or "dark" - no cookies and no tracking of any kind.
 */
export function ThemeToggle() {
  const [theme, setTheme] = React.useState<Theme | null>(null);

  // The theme is applied by a script before the first paint, so which one is
  // in force can only be read from the document after hydration.
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a browser-only value, read once after hydration
    setTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");
  }, []);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      localStorage.setItem("pay-report-theme", next);
    } catch {
      // Storage blocked: the choice simply lasts for this page view.
    }
    setTheme(next);
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      onClick={toggle}
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      className="print:hidden"
    >
      <SunIcon aria-hidden className="dark:hidden" />
      <MoonIcon aria-hidden className="hidden dark:block" />
    </Button>
  );
}
