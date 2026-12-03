"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import ShareButton from "./ShareButton";

// A work page's bottom controls. Desktop: Prev / Next at the bottom right
// (Copy Link / Close are at the top right, in the nav). Mobile: Copy Link
// at the bottom left; Prev / Next / Close at the bottom right.
export default function WorkPrevNext({
  prev,
  next,
}: {
  prev: { slug: string; title: string } | null;
  next: { slug: string; title: string } | null;
}) {
  const router = useRouter();
  return (
    <>
      {/* Mobile: Copy Link, bottom left. */}
      <ShareButton className="lg:hidden fixed left-12 bottom-12 z-80" />
      <nav className="fixed right-12 bottom-12 z-80 flex items-baseline gap-x-6 font-gensco text-[18px] leading-tight text-neutral-800 cursor-default">
        {prev && (
          <Link href={`/${prev.slug}`} aria-label={`Previous: ${prev.title}`}>
            Prev
          </Link>
        )}
        {next && (
          <Link href={`/${next.slug}`} aria-label={`Next: ${next.title}`}>
            Next
          </Link>
        )}
        {/* Mobile: Close, after them (desktop: at the top right). */}
        <button
          type="button"
          onClick={() => router.push("/works")}
          className="lg:hidden cursor-pointer"
        >
          Close
        </button>
      </nav>
    </>
  );
}
