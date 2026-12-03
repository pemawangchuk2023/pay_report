"use client";

import * as React from "react";
import { ArrowUpIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function BackToTop() {
  const [shown, setShown] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setShown(window.scrollY > 600);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => {
        window.scrollTo({ top: 0, behavior: "smooth" });
        document.getElementById("report-content")?.focus();
      }}
      className={cn(
        "fixed right-4 bottom-4 z-30 gap-1.5 shadow-md transition-opacity print:hidden",
        shown ? "opacity-100" : "pointer-events-none opacity-0",
      )}
      aria-hidden={!shown}
      tabIndex={shown ? 0 : -1}
    >
      <ArrowUpIcon aria-hidden />
      Back to top
    </Button>
  );
}
