"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

// A page that closes like a modal: clicking anywhere but its image, a link
// or a button closes it — to `fallback` (the list), as Close does (not the
// browser history, which after Prev / Next would only step back a work).
export default function BackdropClose({
  fallback,
  className,
  children,
}: {
  fallback: string;
  className?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  return (
    <main
      className={className}
      onClick={(e) => {
        const target = e.target as HTMLElement;
        if (target.closest("img, a, button")) return;
        router.push(fallback);
      }}
    >
      {children}
    </main>
  );
}
