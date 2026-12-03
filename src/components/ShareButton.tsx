"use client";

import { useState } from "react";

// "Copy Link": copies the page's address to the clipboard, then says "Copied"
// for a moment. (Where the Clipboard API isn't available, it falls back to
// selecting the address in a hidden field.)
const COPIED_MS = 1500;

export default function ShareButton({
  className = "",
}: {
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const field = document.createElement("textarea");
      field.value = url;
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      document.execCommand("copy");
      field.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), COPIED_MS);
  };
  return (
    <button
      type="button"
      onClick={copy}
      aria-live="polite"
      className={`cursor-pointer font-gensco text-[18px] leading-tight text-neutral-800 ${className}`}
    >
      {copied ? "Copied" : "Copy Link"}
    </button>
  );
}
