"use client";

import { useRef, type ReactNode } from "react";
import { useCssHeightVar } from "@/lib/useCssHeightVar";

// A box whose height is kept in a CSS variable on <html> (useCssHeightVar)
// — for server-rendered pages that size something around it.
export default function MeasureHeight({
  name,
  className = "",
  children,
}: {
  // The CSS variable, e.g. "--work-info-h".
  name: string;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useCssHeightVar(ref, name);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
