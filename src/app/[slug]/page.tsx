import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getAllExhibitions,
  getAllWorks,
  getWorkBySlug,
} from "../../../lib/sanity";
import Link from "next/link";
import BackdropClose from "@/components/BackdropClose";
import InfoBlock from "@/components/InfoBlock";
import WorkLightbox from "@/components/WorkLightbox";
import WorkPrevNext from "@/components/WorkPrevNext";
import MeasureHeight from "@/components/MeasureHeight";
import { ViewTransition } from "react";
import { vtName } from "@/lib/viewTransition";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const work = await getWorkBySlug((await params).slug);
  return {
    title: work ? `${work.title.rendered} — elinorsilow.com` : undefined,
  };
}

// A work's own page: its title, materials, "dimensions, year" and
// "Featured in : …" at the top left, the work below (mobile: the work on
// top, the text below) — always 96px apart; Copy Link / Close at the top
// right (mobile: bottom right). Clicking anywhere but the image goes back to the list.
export default async function WorkPage({ params }: Props) {
  const [work, exhibitions, all] = await Promise.all([
    getWorkBySlug((await params).slug),
    getAllExhibitions(),
    getAllWorks(),
  ]);
  if (!work) notFound();
  // Prev / Next: the works in the stage's order (as dragged in the Studio;
  // any not ranked yet after, newest first), wrapping around.
  const works = [...all].sort((a, b) => {
    if (a.orderRank && b.orderRank)
      return a.orderRank < b.orderRank ? -1 : a.orderRank > b.orderRank ? 1 : 0;
    if (a.orderRank) return -1;
    if (b.orderRank) return 1;
    return b.date.localeCompare(a.date);
  });
  const at = works.findIndex((w) => w.id === work.id);
  const step = (by: number) =>
    works.length > 1 && at !== -1
      ? works[(at + by + works.length) % works.length]
      : null;
  const prev = step(-1);
  const next = step(1);
  // "Featured in …": the exhibition named on the work (a title), linked to
  // its page when there is one with that title.
  const featuredIn = work.acf.exhibition?.trim();
  const norm = (t: string) => t.trim().toLowerCase();
  const featuredSlug = featuredIn
    ? exhibitions.find((e) => norm(e.title.rendered) === norm(featuredIn))?.slug
    : undefined;
  const lines = [
    work.acf.materials,
    [work.acf.dimensions, work.acf.year].filter(Boolean).join(", "),
  ];
  return (
    <BackdropClose
      fallback="/works"
      // A column, px-12: desktop the text block on top, then the work;
      // mobile the work on top, then the text — at least 96px (gap-24)
      // between them, the work filling (and shrinking to) what's left.
      className="relative h-dvh flex flex-col px-12 text-neutral-800 cursor-pointer"
    >
      {/* The work, in the flow: desktop centered in the space below the
          text (96px under it, 48px from the bottom); mobile at the top
          (p-12), the text below. Clicking it opens the lightbox. */}
      {work.image_url && (
        <div className="order-1 flex-1 min-h-0 flex items-start justify-start pt-12 mb-24 lg:absolute lg:inset-0 lg:m-0 lg:pt-0 lg:items-center lg:justify-center lg:pointer-events-none">
          {/* The same image as in the feed / grid (by name): it zooms in
              from there, and back out on the way back. */}
          <ViewTransition name={vtName(`/${work.slug}`)}>
            {/* Clicking it opens it full screen (WorkLightbox). */}
            <WorkLightbox
              src={`${work.image_url}?h=2000&auto=format`}
              alt={work.title.rendered}
              id="work-image"
              className="block max-lg:w-full w-auto h-auto max-w-full max-h-full lg:max-w-[calc(100vw-6rem)] lg:max-h-[calc(100dvh-var(--work-info-h,8rem)-9rem)] object-contain object-left-top lg:object-top lg:pointer-events-auto"
            />
          </ViewTransition>
        </div>
      )}
      {/* The text block (wrapping, at most max-w-md): the title, then
          (gap-6) materials and "dimensions, year", then (gap-6) "Featured
          in : …" when the work has an exhibition. Desktop at the top left;
          mobile at the bottom. */}
      {/* Its height kept as --work-info-h: the work (desktop) is as tall
          as the screen less the text, the 96px gap and the margins. */}
      <MeasureHeight
        name="--work-info-h"
        className="order-2 lg:order-1 shrink-0"
      >
        <InfoBlock
          heading
          title={work.title.rendered}
          lines={lines}
          top
          // Mobile: 144px (pb-36) clear of the bottom, above the controls
          // there — as on an exhibition's page.
          className="shrink-0 max-w-md pt-0! pb-36! lg:pt-12! lg:pb-0!"
        >
          {/* "Featured in : …" (when the work has an exhibition), after
              (gap-6) — wrapping within the block's width. */}
          {featuredIn && (
            <p className="flex flex-wrap items-baseline gap-x-3 ">
              <span>Featured in</span>
              <span>:</span>
              {featuredSlug ? (
                <Link
                  href={`/exhibitions/${featuredSlug}`}
                  className="pointer-events-auto underline underline-offset-4 decoration-1"
                >
                  {featuredIn}
                </Link>
              ) : (
                <span>{featuredIn}</span>
              )}
            </p>
          )}
        </InfoBlock>
      </MeasureHeight>
      {/* Prev / Next work, at the right — level with the work's bottom
          edge (desktop); mobile just above Copy Link / Close. */}
      <WorkPrevNext
        prev={prev && { slug: prev.slug, title: prev.title.rendered }}
        next={next && { slug: next.slug, title: next.title.rendered }}
      />
    </BackdropClose>
  );
}
