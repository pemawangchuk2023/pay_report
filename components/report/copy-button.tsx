"use client";

import * as React from "react";
import { CheckIcon, CopyIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Copies text exactly as it was extracted from the PDF, so what a reader pastes
 * elsewhere is character for character what the report says.
 */
export function CopyButton({
  text,
  label = "Copy",
  className,
  size = "xs",
  variant = "ghost",
}: {
  text: string;
  label?: string;
  className?: string;
  size?: "xs" | "sm" | "default";
  variant?: "ghost" | "outline" | "secondary";
}) {
  const [done, setDone] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard permission refused, or an insecure origin: fall back to a
      // hidden textarea so the button still works.
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      document.body.removeChild(area);
    }
    setDone(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(false), 1600);
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={copy}
      aria-label={done ? `${label}: copied` : label}
      className={cn("gap-1.5 print:hidden", className)}
    >
      {done ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
      <span>{done ? "Copied" : label}</span>
    </Button>
  );
}
